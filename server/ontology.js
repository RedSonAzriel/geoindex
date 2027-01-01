'use strict';
// The ontology, built once on the server from the site's own records (src/model/ontology.js). Read only.
//   GET /api/ontology                     types, link meanings, certainty levels and counts
//   GET /api/ontology/find?q=&type=       objects by name
//   GET /api/ontology/object/:id          one object and everything joined to it, e.g. company:eni
//   GET /api/ontology/path?from=&to=      the shortest chain between two objects
//   GET /api/ontology/all                 the whole model
var express = require('express'), fs = require('fs'), path = require('path');
var router = express.Router(), built = null;

function flares() {
  var dirs = ['dist', 'public'];
  for (var i = 0; i < dirs.length; i++) { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', dirs[i], 'flares.json'), 'utf8')).sites; } catch (e) { /* try the next */ } }
  return null;
}
function load() {
  if (!built) built = import('../src/model/ontology.js').then(function (O) { return { O: O, g: O.build({ flares: flares() }), at: new Date().toISOString().slice(0, 10) }; }).catch(function (e) { built = null; throw e; });
  return built;
}
function small(n) { return { id: n.id, type: n.type, name: n.name }; }
function link(l) { return { how: l.how, note: l.note || null, share: l.share || null, sources: l.src || [], asOf: l.as || null }; }
function wrap(fn) {
  return function (req, res) { load().then(function (m) { res.set('Cache-Control', 'public, max-age=300'); fn(m, req, res); }).catch(function (e) { console.error('[ontology] ' + e.message); if (!res.headersSent) res.status(500).json({ error: 'Something went wrong' }); }); };
}
function text(v) { return typeof v === 'string' ? v.slice(0, 120) : ''; }

router.get('/ontology', wrap(function (m, req, res) {
  var rels = {}; Object.keys(m.O.RELS).forEach(function (k) { var r = m.O.RELS[k]; rels[k] = { from: r[0], to: r[1], means: r[2], back: r[3] }; });
  res.json({ built: m.at, objects: m.g.nodes.size, links: m.g.links.length, counts: m.O.counts(m.g), types: m.O.TYPES, relations: rels, certainty: m.O.HOW });
}));
router.get('/ontology/find', wrap(function (m, req, res) {
  var type = text(req.query.type), rows = m.O.find(m.g, text(req.query.q), 200).filter(function (n) { return !type || n.type === type; }).slice(0, 25);
  res.json({ count: rows.length, objects: rows.map(small) });
}));
router.get('/ontology/object/:id', wrap(function (m, req, res) {
  var n = m.g.nodes.get(req.params.id);
  if (!n) return res.status(404).json({ error: 'No object with that id' });
  res.json({ object: n, links: (m.g.out.get(n.id) || []).map(function (l) { return Object.assign({ relation: l.rel, means: m.O.RELS[l.rel][2], to: small(m.g.nodes.get(l.to)) }, link(l)); })
    .concat((m.g.back.get(n.id) || []).map(function (l) { return Object.assign({ relation: l.rel, means: m.O.RELS[l.rel][3], from: small(m.g.nodes.get(l.from)) }, link(l)); })) });
}));
router.get('/ontology/path', wrap(function (m, req, res) {
  var a = text(req.query.from), b = text(req.query.to);
  if (!m.g.nodes.has(a) || !m.g.nodes.has(b)) return res.status(404).json({ error: 'No object with that id' });
  var p = m.O.path(m.g, a, b);
  res.json({ steps: p && p.map(function (s) { return Object.assign({ object: small(s.node) }, s.via ? Object.assign({ by: m.O.RELS[s.via.rel][s.way === 'out' ? 2 : 3] }, link(s.via)) : {}); }) });
}));
// What GeoIndex held, and when.
//   GET /api/history?id=project:venus     changes to one record, newest first
//   GET /api/history/projects?day=2026-12-30   the records of one set as they stood at the end of that day
var past = null;
function history() { if (!past) past = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'data', 'history.json'), 'utf8')); return past; }
router.get('/history', function (req, res) {
  import('../src/model/history.js').then(function (H) {
    var h = history(), m = /^([a-z]+):(.+)$/.exec(text(req.query.id)), set = m && Object.keys(H.TYPE_OF).find(function (k) { return H.TYPE_OF[k] === m[1]; });
    return import('../src/model/ontology.js').then(function (O) {
      var rows = !m ? h.changes.slice(-100) : !set ? [] : h.changes.filter(function (c) { return c.set === set && (c.id === m[2] || O.slugOf(c.id) === m[2]); });
      res.set('Cache-Control', 'public, max-age=300').json({ since: set ? h.first[set] : h.first, changes: rows.reverse().map(function (c) { return { day: c.d, record: c.name, field: c.f, text: H.inWords(c), before: c.a === undefined ? null : c.a, after: c.b === undefined ? null : c.b }; }) });
    });
  }).catch(function (e) { console.error('[history] ' + e.message); res.status(500).json({ error: 'Something went wrong' }); });
});
router.get('/history/:set', function (req, res) {
  var day = text(req.query.day);
  import('../src/model/history.js').then(function (H) {
    var s = Object.prototype.hasOwnProperty.call(H.SETS, req.params.set) ? H.SETS[req.params.set] : null, h = history();
    if (!s) return res.status(404).json({ error: 'No set with that name' });
    if (!/^\d{4}-\d\d-\d\d$/.test(day) || day < h.first[req.params.set]) return res.status(400).json({ error: 'Give a day as YYYY-MM-DD, from ' + h.first[req.params.set] });
    return import('../src/data/' + s[0]).then(function (d) { res.set('Cache-Control', 'public, max-age=300').json({ set: req.params.set, day: day, records: H.asOf(req.params.set, d[s[1]], h.changes, day) }); });
  }).catch(function (e) { console.error('[history] ' + e.message); if (!res.headersSent) res.status(500).json({ error: 'Something went wrong' }); });
});
router.get('/ontology/all', wrap(function (m, req, res) { res.json(m.O.toJson(m.g, m.at)); }));

module.exports = { router: router, load: load };
