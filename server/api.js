'use strict';
// Read-only REST API.
//   GET /api/basins?country=&status=&est=    GET /api/basins/:id    GET /api/wells?country=&dataset=
//   GET /api/rounds?country=&status=
// Answers come from Postgres when it is configured and reachable, otherwise from the data bundled with the app.
// "store" in every response says which one was used.
var express = require('express');
var db = require('./db');
var router = express.Router();

var bundled = null;
function files() {
  if (!bundled) {
    bundled = Promise.all([import('../src/data/basins.js'), import('../db/wells.mjs')]).then(function (m) {
      return { basins: m[0].BASINS, wells: m[1].wellRecords() };
    });
  }
  return bundled;
}

async function read(fromDb, fromFiles) {
  if (db.enabled()) {
    try {
      var rows = await fromDb();
      if (rows.length) return { store: 'postgres', rows: rows };
    } catch (e) { console.warn('[api] database read failed, using bundled data: ' + e.message); }
  }
  return { store: 'bundled', rows: fromFiles(await files()) };
}

function allBasins() { return read(db.basins, function (f) { return f.basins; }); }

function same(a, b) { return String(a).toLowerCase() === String(b).toLowerCase(); }

function route(fn) {
  return function (req, res) {
    fn(req, res).catch(function (e) {
      console.error('[api] ' + e.message);
      res.status(500).json({ error: 'Something went wrong' });
    });
  };
}

router.get('/basins', route(async function (req, res) {
  var r = await allBasins();
  var q = req.query;
  var rows = r.rows.filter(function (b) {
    return (!q.country || [b.country].concat(b.also || []).some(function (c) { return same(c, q.country); })) &&
      (!q.status || same(b.status, q.status)) && (!q.est || same(b.est, q.est));
  });
  res.set('Cache-Control', 'public, max-age=300');
  res.json({ store: r.store, count: rows.length, basins: rows });
}));

router.get('/basins/:id', route(async function (req, res) {
  var r = await allBasins();
  var b = r.rows.filter(function (x) { return x.id === req.params.id; })[0];
  if (!b) return res.status(404).json({ error: 'No basin with that id' });
  res.json({ store: r.store, basin: b });
}));

router.get('/wells', route(async function (req, res) {
  var r = await read(
    async function () { return (await db.query('SELECT dataset, name, country, data FROM well_records ORDER BY dataset, name')).rows; },
    function (f) { return f.wells; });
  var q = req.query;
  var rows = r.rows.filter(function (w) { return (!q.country || same(w.country, q.country)) && (!q.dataset || same(w.dataset, q.dataset)); });
  res.json({ store: r.store, count: rows.length, wells: rows });
}));

// Rounds live only in src/data/rounds.js. Status is worked out for today on every request.
router.get('/rounds', route(async function (req, res) {
  var m = await import('../src/data/rounds.js');
  var q = req.query;
  var rows = m.sortedRounds().filter(function (r) {
    return (!q.country || r.countries.some(function (c) { return same(c, q.country); })) && (!q.status || same(r.status, q.status));
  });
  res.json({ store: 'bundled', count: rows.length, rounds: rows });
}));

module.exports = router;
