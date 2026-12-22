// Relais gratuit (Google Apps Script) : lit UNE page de calendrier FSGT quand un
// membre de l'équipe ouvre l'appli, et la garde 6 h en cache pour ménager le site.
function doGet(e) {
  var g = String((e && e.parameter && e.parameter.g) || '');
  if (!/^\d{1,7}$/.test(g)) return repondre({ erreur: 'groupe' });
  var cache = CacheService.getScriptCache(), garde = cache.get('g' + g);
  if (garde) return repondre({ html: garde });
  try {
    var r = UrlFetchApp.fetch('https://www.footfsgtidf.org/calendriers.php?g=' + g, { muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) return repondre({ erreur: 'site ' + r.getResponseCode() });
    var html = nettoyer(r.getContentText('windows-1252'));
    try { cache.put('g' + g, html, 21600); } catch (x) {}
    return repondre({ html: html });
  } catch (x) { return repondre({ erreur: 'indisponible' }); }
}
function repondre(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
// Enlève le menu et la mise en forme : il ne reste que le titre, les matchs et le classement.
function nettoyer(h) {
  var i = h.indexOf('version imprimable');
  if (i > 0) h = h.slice(Math.max(0, i - 1500));
  return h.replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<\/?(font|center|strong|b|br|p|u|img)\b[^>]*>/gi, ' ')
    .replace(/ (width|height|align|style|border|cellspacing|cellpadding|bordercolor|id)="[^"]*"/gi, '')
    .replace(/\s+/g, ' ');
}
