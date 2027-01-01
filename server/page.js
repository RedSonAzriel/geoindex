'use strict';
// Sends index.html for every app address. Links to a basin get their own title and description, because chat
// apps and email read those from the HTML and do not run the page's JavaScript.
var fs = require('fs');
var path = require('path');

var site = require('./site').site;
var FILE = path.join(__dirname, '..', 'dist', 'index.html');
var html = null;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// title and text must already be escaped. Replacement functions, so a "$" in the text is never read as a pattern.
function head(title, text, more) {
  return html
    .replace(/<title>[\s\S]*?<\/title>/, function () { return '<title>' + title + '</title>\n  <meta property="og:type" content="website" />\n  <meta property="og:title" content="' + title + '" />\n  <meta property="og:description" content="' + text + '" />' + (more || ''); })
    .replace(/(<meta name="description" content=")[^"]*/, function (m, start) { return start + text; });
}

// Search engines that do not run JavaScript get the main facts and links from the noscript block.
async function country(id, res) {
  var C = await import('../src/data/countries.js'), all = (await import('../src/data/basins.js')).BASINS;
  var name = C.fromSlug(id, all);
  res.set('Cache-Control', 'no-cache');
  if (!name) return res.status(404).type('html').send(html);
  var p = C.countryPage(name, all) || { points: [], basins: [] }, N = Object.values((await import('../src/data/nations.js')).NATIONS).filter(function (n) { return n.name === name; })[0];
  var body = '<noscript><h1>' + esc(name) + '</h1><p>' + esc(N.story) + '</p><p>Resources: ' + esc(N.has) + '.</p>' + p.points.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('')
    + '<ul>' + p.basins.map(function (b) { return '<li><a href="/brief/' + encodeURIComponent(b.id) + '">' + esc(b.name) + '</a></li>'; }).join('') + '</ul></noscript>';
  var text = name + ': history, economy, farming, mining, trade, tourism and people' + (p.basins.length ? ', with oil and gas basins, licensing rounds and projects.' : ', with sources.');
  res.type('html').send(head(esc(name + ' | GeoIndex'), esc(text), '\n  <link rel="canonical" href="' + site() + C.countryPath(name) + '" />').replace('<div id="root">', function () { return body + '\n  <div id="root">'; }));
}

module.exports = async function (req, res, next) {
  try {
    if (html === null) html = fs.readFileSync(FILE, 'utf8');
    var land = /^\/country(?:\/([^/]*))?\/?$/.exec(req.path);
    if (land) return await country(land[1] || '', res);
    var brief = /^\/brief(?:\/([^/]*))?\/?$/.exec(req.path);
    var id = brief ? brief[1] : req.query.basin;
    var b = null;
    if (id) b = (await import('../src/data/basins.js')).BASINS.filter(function (x) { return x.id === id; })[0];
    res.set('Cache-Control', 'no-cache');
    if (brief && !b) res.status(404);
    if (!b) return res.type('html').send(html);
    var title = esc(b.name + (brief ? ': basin brief' : '') + ' | GeoIndex');
    var text = esc([b.country].concat(b.also || []).join(', ') + '. ' + b.status + '-stage ' + b.type.toLowerCase() + ' basin. Resources, licensing, infrastructure and news.');
    res.type('html').send(head(title, text));
  } catch (e) { next(e); }
};

// Every address worth finding from a search engine.
module.exports.sitemap = async function (req, res, next) {
  try {
    var C = await import('../src/data/countries.js'), all = (await import('../src/data/basins.js')).BASINS, P = (await import('../src/route.js')).PATHS;
    var skip = ['alerts', 'private', 'notes'];
    var urls = Object.keys(P).filter(function (k) { return skip.indexOf(k) < 0; }).map(function (k) { return P[k]; })
      .concat(C.countryIndex(all).map(function (c) { return C.countryPath(c.name); }), all.map(function (b) { return '/brief/' + encodeURIComponent(b.id); }));
    res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls.map(function (u) { return '<url><loc>' + esc(site() + u) + '</loc></url>'; }).join('\n') + '\n</urlset>\n');
  } catch (e) { next(e); }
};
module.exports.robots = function (req, res) { res.type('text').send('User-agent: *\nDisallow: /api/\nSitemap: ' + site() + '/sitemap.xml\n'); };
