# Contexte du projet : foot-monitoring

Appli web pour suivre les scores, les buteurs et le calendrier d'une équipe de foot à 7 (FC Bobotov, championnat FSGT Île-de-France). Les coéquipiers ouvrent un simple lien et peuvent tout voir et tout modifier.

**Contraintes à respecter :** coût 0 €, aucun compte ni installation pour les coéquipiers, aussi simple sur téléphone que sur PC, interface en français.

Site : https://quentinfons.github.io/foot-monitoring/

## Règles à ne pas enfreindre

- **Ce dépôt est public. Ne jamais y mettre le code secret de l'équipe**, ni le lien complet, ni `regles-firebase.json` (ignoré par Git, présent seulement sur le PC du propriétaire). Quiconque a le code peut tout lire et tout modifier.
- **Ne pas tester sur la vraie base** : l'équipe s'en sert. Tester en local (voir plus bas).
- **Pas de robot programmé sur le site FSGT** : son `robots.txt` interdit le parcours automatique. La page n'est lue que lorsqu'un membre ouvre l'appli (si la dernière lecture a plus de 12 h) ou touche « Actualiser », avec 6 h de cache dans le relais.
- **Pas de notion domicile / extérieur** : retirée à la demande de l'équipe.
- Les données déjà saisies doivent rester lisibles après chaque changement.

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Toute l'appli : HTML, CSS et JavaScript, sans dépendance ni étape de build |
| `config.js` | Adresse de la base (`DB_URL`) et du relais (`RELAIS_URL`) |
| `relais-fsgt.gs` | Copie du script Google Apps Script qui lit la page FSGT |
| `regles-firebase.json` | Règles de sécurité de la base. **Hors Git**, contient le code secret |

## Architecture

- **Hébergement :** GitHub Pages, branche `main`. Un push met le site à jour (le cache peut durer une dizaine de minutes).
- **Base :** Firebase Realtime Database, offre gratuite Spark, appelée en REST sans SDK. Lecture en direct par `EventSource`, écriture par `PUT` et `PATCH`.
- **Accès :** le code d'équipe est dans l'adresse, après le `#`. Il sert de clé sous `equipes/`, et les règles n'ouvrent que cette clé.
- **Lien d'un match :** `#<code>/<idMatch>` ouvre un encart avec le match et « Quel joueur es-tu ? » (réponse gardée sur l'appareil, `foot-moi` ; choisir son nom note présent, sauf réponse déjà donnée), puis la fiche, présences dépliées. L'adresse redevient ensuite `#<code>`. Il contient le code secret, comme le lien d'équipe.
- **Hors connexion :** chaque modification passe par une file d'attente en `localStorage`, renvoyée au retour du réseau. L'état affiché est celui du serveur plus la file (`appliquer`, `sauver`, `sauverTout`).
- **Mode essai :** si `DB_URL` est vide, tout reste dans le navigateur.
- **Relais FSGT :** nécessaire car un navigateur ne peut pas lire directement un autre site. S'il échoue, l'appli propose de copier-coller la page ; `lirePage` traite les deux cas.

### Déploiements manuels, à faire par le propriétaire

- `regles-firebase.json` modifié : le recoller dans la console Firebase (Realtime Database, Règles, Publier). Tout champ absent des règles est refusé, donc **tout nouveau champ impose une mise à jour des règles**.
- `relais-fsgt.gs` modifié : le recoller sur script.google.com et déployer une nouvelle version.

## Données (`equipes/<code>/`)

```
nom                       nom de l'équipe
joueurs/<id>              nom du joueur (commun à toutes les saisons)
saisons/<id>              nom, debut, close (date de clôture), joueurs/<id>: true
competitions/<id>         nom, type (championnat | coupe), saison
  championnat             equipes/<id> {nom, terrain, adresse}
                          fsgt {g, equipe}, maj, classement (JSON en texte)
  coupe                   brassage, prelim (nombres de tours), debut (64, 32… 1)
matchs/<id>               adv, date (vide si à fixer), heure, terrain, adresse,
                          contre, buts/<id>: idJoueur, comp, eq, tour, qualif, saison
  presents/<idJoueur>     true (présent), false (absent), absent de la base : sans réponse
  fs                      dernières valeurs lues sur FSGT : k, j, date, heure,
                          terrain, stade, p et c (score officiel)
```

- **Buts :** un identifiant par but, pour que deux ajouts simultanés soient conservés. Buteurs spéciaux : `inconnu` et `csc`.
- **Score :** le nombre de buts notés, sauf si un score officiel FSGT existe (`fs.p`, `fs.c`), qui est alors prioritaire.
- **Saison :** un élément sans champ `saison` appartient à la première, appelée `base`. Une seule saison en cours à la fois. Une saison clôturée est en lecture seule ; ce blocage est fait par l'appli, pas par les règles de la base.
- **Tours de coupe :** `b1`… (brassage, non éliminatoire), `p1`… (préliminaires), puis `64`, `32`, `16`, `8`, `4`, `2`, `1` (finale). `qualif` indique qui passe aux tirs au but.
- **Import FSGT :** `importer` ne modifie que ce qui a changé côté FSGT, pour garder les corrections manuelles et les buteurs. Le site remplace le stade par le score une fois le match joué : on garde alors le stade connu.
- **Cotes :** calculées à l'affichage (`forces`, `cotes`), jamais enregistrées, et seulement pour les matchs à venir. Source : résultats de tout le groupe FSGT (`h` dans `classement`, voir `classementTexte`) et nos autres matchs. L'attaque et la défense de chaque équipe tiennent compte de la force des adversaires, et les matchs récents pèsent plus. Écart limité à 6 buts par match, forfaits exclus. Cotes sans marge : 1 / probabilité.
- **Barème FSGT :** victoire 3, nul 2, défaite 1, forfait 0.

## Fonctions de l'appli

- Bilan de la saison ; chaque chiffre et chaque buteur ouvre la liste des matchs concernés
- Matchs à venir (du plus proche au plus lointain) et matchs joués (tri au choix)
- Cotes victoire / nul / défaite et forme des deux équipes pour chaque match à venir
- Saisie du score et des buteurs à partir du jour du match
- Présences : qui vient ou non à chaque match à venir, avec un lien à partager par match
- Calendrier, avec ajout d'un match en touchant un jour
- Championnats, à la main ou importés de la FSGT avec classement ; coupes avec brassage et tableau de notre parcours
- Buteurs, avec détail championnat / coupe / amical
- Saisons : clôture, archive, reprise des joueurs dans la suivante
- Export vers l'agenda (fichier `.ics` et liens Google Agenda), liens Maps

## Conventions

- Code et commentaires en français, JavaScript simple, pas de bibliothèque.
- Les textes venant de la base ou de la FSGT s'affichent avec `textContent` (fonction `el`), jamais en HTML.
- `dessiner()` réaffiche tout à chaque changement. Les champs de formulaire sont dans le HTML fixe, pour ne pas perdre une saisie en cours.
- Fenêtres : les ouvrir avec `montrer()`, qui gère le bouton « retour » du téléphone.

## Tester

- **Rapide :** ouvrir l'appli avec `DB_URL` vide (mode essai), sans envoyer ce changement sur Git.
- **Partage et hors connexion :** un petit serveur local qui imite Firebase (GET en flux, PUT, PATCH), avec deux navigateurs ouverts. Il n'est pas dans le dépôt.
- Vérifier à chaque fois un écran de 360 px et un écran de PC.

## Limites connues et pistes

- L'ajout à l'agenda n'a pas été vérifié par le développeur sur de vrais téléphones.
- L'agenda ne suit pas les reports tout seul : il faut refaire l'export. Piste : un abonnement servi par le relais.
- Coupe : un seul match par tour, pas d'aller-retour.
- Pas de sauvegarde automatique : une suppression par un membre est définitive.
