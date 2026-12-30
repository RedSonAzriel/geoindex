'use strict';
// Written answers for the Ask page. Off until an AI provider is set, because every question costs money.
//   ANTHROPIC_API_KEY   use Anthropic. ASK_MODEL picks the model (default claude-sonnet-5-6).
//   ASK_URL             or use any server that speaks the OpenAI chat format, such as your own: https://host/v1/chat/completions. Needs ASK_MODEL. ASK_KEY if it wants one.
//   ASK_DAILY           most answers a day for the whole site (default 100). ASK_HOURLY most an hour for one visitor (default 10).
// Only the question and this site's public facts are sent. Files on the Private Data page never leave the browser. Questions are not stored.
var express = require('express');
var fs = require('fs');
var path = require('path');
var rateLimit = require('./security').rateLimit;
var api = express.Router();
var day = '', used = 0, data = null;

function provider() {
  if (process.env.ASK_URL && process.env.ASK_MODEL) return 'open';
  return process.env.ANTHROPIC_API_KEY ? 'anthropic' : null;
}
function limit() { return Math.max(0, parseInt(process.env.ASK_DAILY || '100', 10) || 0); }
function left() { var d = new Date().toISOString().slice(0, 10); if (d !== day) { day = d; used = 0; } return Math.max(0, limit() - used); }
function site(name) { // built copy first, then the source
  var dirs = ['dist', 'public']; for (var i = 0; i < dirs.length; i++) { try { return JSON.parse(fs.readFileSync(path.join(__dirname, '..', dirs[i], name), 'utf8')).sites; } catch (e) { /* try the next */ } } return null;
}
function load() {
  if (!data) data = Promise.all([import('../src/data/specialists.js'), import('../src/data/basins.js')]).then(function (m) { return { s: m[0], basins: m[1].BASINS, extra: { flares: site('flares.json'), dams: site('dams.json') } }; }).catch(function (e) { data = null; throw e; });
  return data;
}
async function complete(p) {
  var open = provider() === 'open', url = open ? process.env.ASK_URL : 'https://api.anthropic.com/v1/messages', headers = { 'content-type': 'application/json' }, body;
  if (open) { if (process.env.ASK_KEY) headers.authorization = 'Bearer ' + process.env.ASK_KEY; body = { model: process.env.ASK_MODEL, max_tokens: 900, messages: [{ role: 'system', content: p.system }, { role: 'user', content: p.user }] }; }
  else { headers['x-api-key'] = process.env.ANTHROPIC_API_KEY; headers['anthropic-version'] = '2023-06-01'; body = { model: process.env.ASK_MODEL || 'claude-sonnet-5-6', max_tokens: 900, system: p.system, messages: [{ role: 'user', content: p.user }] }; }
  var r = await fetch(url, { method: 'POST', headers: headers, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
  if (!r.ok) throw new Error('provider answered ' + r.status);
  var j = await r.json(), text = open ? j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content : (j.content || []).filter(function (c) { return c.type === 'text'; }).map(function (c) { return c.text; }).join('\n');
  if (!text) throw new Error('empty answer'); return String(text);
}

api.get('/ask', function (req, res) { res.json({ on: !!provider(), left: provider() ? left() : 0 }); });
api.post('/ask', function (req, res, next) { return provider() ? next() : res.status(503).json({ error: 'Written answers are switched off.' }); },
  rateLimit({ windowMs: 36e5, max: Math.max(1, parseInt(process.env.ASK_HOURLY || '10', 10) || 10) }), express.json({ limit: '4kb' }), async function (req, res) {
    var q = typeof (req.body && req.body.question) === 'string' ? req.body.question.replace(/\s+/g, ' ').trim() : '', agent = String((req.body && req.body.agent) || '');
    if (q.length < 5 || q.length > 500) return res.status(400).json({ error: 'Write a question of 5 to 500 characters.' });
    if (!left()) return res.status(429).json({ error: 'The site has used its answers for today. The facts below still work.' });
    used++;
    try {
      var d = await load(); if (!d.s.AGENTS.some(function (a) { return a.id === agent; })) return res.status(400).json({ error: 'Choose a specialist.' });
      var f = d.s.factsFor(q, agent, d.basins, d.extra), a = d.s.readAnswer(await complete(d.s.prompt(q, agent, f.facts)), f.facts);
      res.set('Cache-Control', 'no-store').json({ main: a.main, general: a.general, cited: a.cited, facts: f.facts });
    } catch (e) { console.error('ask:', e.message); res.status(502).json({ error: 'The answer did not come back. Try again in a minute.' }); }
  });
module.exports = { api: api, reset: function () { used = 0; day = ''; } };
