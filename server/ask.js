'use strict';
// Written answers for the Ask page, written only by the owner's own model on the owner's own machine.
// This file never calls out to anyone. The machine calls in: tools/agent/answer.py asks for the next question, runs a model there and sends the answer back.
// So the machine needs no open port, and no AI company can be reached from here, whatever is set.
//   ASK_WORKER_KEY      a long secret shared with the machine (32 characters or more). Without it the feature is off.
//   ASK_DAILY           most answers a day for the whole site (default 300). ASK_HOURLY most an hour for one visitor (default 20).
// Questions and answers are held in memory only, for ten minutes at most, and are never written to a log or a database.
var express = require('express');
var fs = require('fs');
var path = require('path');
var crypto = require('crypto');
var rateLimit = require('./security').rateLimit;
var KEEP = 6e5, WAIT = 3 * 60e3, HOLD = 20e3, QUEUE = 20, SEEN = 75e3;
var api = express.Router(), jobs = new Map(), waiting = [], lastSeen = 0, day = '', used = 0, data = null;

function key() { var k = process.env.ASK_WORKER_KEY || ''; return k.length >= 32 ? k : null; }
function limit() { var n = parseInt(process.env.ASK_DAILY || '300', 10); return n >= 0 ? n : 0; }
function left() { var d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; } return Math.max(0, limit() - used); }
function online() { return !!key() && (waiting.length > 0 || Date.now() - lastSeen < SEEN); }
function site(name) { // built copy first, then the source
  var dirs = ['dist', 'public']; for (var i = 0; i < dirs.length; i++) { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', dirs[i], name), 'utf8')).sites; } catch (e) { /* try the next */ } } return null;
}
function load() {
  if (!data) data = Promise.all([import('../src/data/specialists.js'), import('../src/data/basins.js')]).then(function (m) { return { s: m[0], basins: m[1].BASINS, extra: { flares: site('flares.json'), dams: site('dams.json') } }; }).catch(function (e) { data = null; throw e; });
  return data;
}
function sweep() { var now = Date.now(); jobs.forEach(function (j, id) { if (now - j.at > KEEP) jobs.delete(id); else if (j.state !== 'done' && j.state !== 'failed' && now - j.at > WAIT) { j.state = 'failed'; j.prompt = null; } }); }
setInterval(sweep, 15e3).unref();
function next() { var f = null; jobs.forEach(function (j) { if (!f && j.state === 'new') f = j; }); return f; }
function give(res, j) { j.state = 'working'; res.set('Cache-Control', 'no-store').json({ id: j.id, system: j.prompt.system, user: j.prompt.user }); }
function hand() { var j; while (waiting.length && (j = next())) { var w = waiting.shift(); clearTimeout(w.timer); give(w.res, j); } }
function same(a, b) { var h = function (s) { return crypto.createHash('sha256').update(String(s)).digest(); }; return crypto.timingSafeEqual(h(a), h(b)); }

// ---- The owner's machine ----
function worker(req, res, go) {
  var k = key(), m = /^Bearer (.+)$/.exec(req.get('authorization') || ''); if (!k) return res.status(404).json({ error: 'Not found' });
  if (!m || !same(m[1], k)) return res.status(401).json({ error: 'Wrong key' }); lastSeen = Date.now(); go();
}
api.post('/ask/work', rateLimit({ windowMs: 60e3, max: 60 }), worker, function (req, res) {
  sweep(); var j = next(); if (j) return give(res, j);
  if (waiting.length >= 4) { var old = waiting.shift(); clearTimeout(old.timer); old.res.status(204).end(); }
  var w = { res: res }; w.timer = setTimeout(function () { waiting = waiting.filter(function (x) { return x !== w; }); lastSeen = Date.now(); res.status(204).end(); }, module.exports.hold);
  waiting.push(w); res.on('close', function () { if (!res.writableEnded) { clearTimeout(w.timer); waiting = waiting.filter(function (x) { return x !== w; }); } });
});
api.post('/ask/work/:id', rateLimit({ windowMs: 60e3, max: 60 }), worker, express.json({ limit: '64kb' }), async function (req, res) {
  var j = jobs.get(req.params.id); if (!j || j.state !== 'working') return res.status(410).json({ error: 'No longer wanted' });
  var text = req.body && typeof req.body.text === 'string' ? req.body.text.trim().slice(0, 12000) : ''; j.prompt = null;
  try { if (!text) throw new Error('empty'); var d = await load(); j.answer = d.s.readAnswer(text, j.facts); j.state = 'done'; } catch (e) { j.state = 'failed'; }
  res.json({ ok: true });
});

// ---- Visitors ----
api.get('/ask', function (req, res) { res.set('Cache-Control', 'no-store').json({ on: online() && left() > 0 }); });
api.post('/ask', function (req, res, go) { return online() ? go() : res.status(503).json({ error: 'Written answers are switched off right now.' }); },
  rateLimit({ windowMs: 36e5, max: Math.max(1, parseInt(process.env.ASK_HOURLY || '20', 10) || 20) }), express.json({ limit: '4kb' }), async function (req, res) {
    var q = typeof (req.body && req.body.question) === 'string' ? req.body.question.replace(/\s+/g, ' ').trim() : '', agent = String((req.body && req.body.agent) || '');
    if (q.length < 5 || q.length > 500) return res.status(400).json({ error: 'Write a question of 5 to 500 characters.' });
    try {
      var d = await load(); if (!d.s.AGENTS.some(function (a) { return a.id === agent; })) return res.status(400).json({ error: 'Choose a specialist.' });
      if (!left()) return res.status(429).json({ error: 'The site has used its answers for today. The facts below still work.' });
      sweep(); var busy = 0; jobs.forEach(function (j) { if (j.state === 'new' || j.state === 'working') busy++; }); if (busy >= QUEUE) return res.status(429).json({ error: 'Many people are asking right now. Try again in a few minutes.' });
      used++; var f = d.s.factsFor(q, agent, d.basins, d.extra).facts, j = { id: crypto.randomBytes(18).toString('hex'), at: Date.now(), state: 'new', prompt: d.s.prompt(q, agent, f), facts: f, answer: null };
      jobs.set(j.id, j); hand(); res.set('Cache-Control', 'no-store').status(202).json({ id: j.id });
    } catch (e) { console.error('ask: could not prepare a question'); res.status(500).json({ error: 'Something went wrong. Try again in a minute.' }); }
  });
api.get('/ask/:id', function (req, res) {
  sweep(); var j = jobs.get(req.params.id); res.set('Cache-Control', 'no-store'); if (!j) return res.status(404).json({ error: 'That answer has expired. Ask again.' });
  if (j.state === 'failed') { jobs.delete(j.id); return res.status(502).json({ error: 'The answer did not come back. Try again in a minute.' }); }
  if (j.state !== 'done') return res.json({ state: j.state }); jobs.delete(j.id); // handed over once, then forgotten
  res.json({ state: 'done', main: j.answer.main, general: j.answer.general, cited: j.answer.cited, facts: j.facts });
});
module.exports = { api: api, hold: HOLD, reset: function () { used = 0; day = ''; jobs.clear(); lastSeen = 0; }, peek: function () { return jobs.size; } };
