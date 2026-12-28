'use strict';
// Sends index.html for every app address. Links to a basin get their own title and description, because chat
// apps and email read those from the HTML and do not run the page's JavaScript.
var fs = require('fs');
var path = require('path');

var FILE = path.join(__dirname, '..', 'dist', 'index.html');
var html = null;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

module.exports = async function (req, res, next) {
  try {
    if (html === null) html = fs.readFileSync(FILE, 'utf8');
    var brief = /^\/brief(?:\/([^/]*))?\/?$/.exec(req.path);
    var id = brief ? brief[1] : req.query.basin;
    var b = null;
    if (id) b = (await import('../src/data/basins.js')).BASINS.filter(function (x) { return x.id === id; })[0];
    res.set('Cache-Control', 'no-cache');
    if (brief && !b) res.status(404);
    if (!b) return res.type('html').send(html);
    var title = esc(b.name + (brief ? ': basin brief' : '') + ' | GeoIndex');
    var text = esc([b.country].concat(b.also || []).join(', ') + '. ' + b.status + '-stage ' + b.type.toLowerCase() + ' basin. Resources, licensing, infrastructure and news.');
    // Replacement functions, so a "$" in the text is never read as a pattern.
    res.type('html').send(html
      .replace(/<title>[\s\S]*?<\/title>/, function () { return '<title>' + title + '</title>\n  <meta property="og:type" content="website" />\n  <meta property="og:title" content="' + title + '" />\n  <meta property="og:description" content="' + text + '" />'; })
      .replace(/(<meta name="description" content=")[^"]*/, function (m, start) { return start + text; }));
  } catch (e) { next(e); }
};
