'use strict';
// Alerts for the places a visitor follows: a calendar and an RSS feed for anyone, and email when it is set up.
// Email needs DATABASE_URL, APP_SECRET, RESEND_API_KEY and MAIL_FROM. An address is stored only after its owner confirms.
var express = require('express');
var db = require('./db'), mailer = require('./mailer'), tokens = require('./tokens'), web = require('./site');
var rateLimit = require('./security').rateLimit;
var api = express.Router(), pages = express.Router();

var data = null;
function load() {
  if (!data) data = Promise.all([import('../src/data/alerts.js'), import('../src/data/basins.js'), import('../src/data/rounds.js')]).then(function (m) { return { a: m[0], basins: m[1].BASINS, r: m[2] }; });
  return data;
}
function emailOn() { return db.enabled() && tokens.ready() && mailer.ready(); }
function wrap(fn) { return function (req, res) { fn(req, res).catch(function (e) { console.error('[alerts] ' + e.message); if (!res.headersSent) res.status(500).type('html').send(web.card('Something went wrong', '<p>Please try again in a few minutes.</p>')); }); }; }

// ---------- feeds, no account ----------
pages.get('/alerts.xml', wrap(async function (req, res) {
  var m = await load();
  res.type('application/rss+xml').set('Cache-Control', 'public, max-age=1800').send(m.a.toRss(m.a.cleanFollow(req.query, m.basins), web.site()));
}));
pages.get('/calendar.ics', wrap(async function (req, res) {
  var m = await load();
  res.type('text/calendar').set('Cache-Control', 'public, max-age=1800').send(m.r.toIcs(m.a.roundsFor(m.a.cleanFollow(req.query, m.basins))));
}));

// ---------- email ----------
api.get('/alerts', function (req, res) { res.json({ email: emailOn() }); });

var perEmail = new Map(); // address -> times asked today, so nobody can be flooded with confirmation emails
setInterval(function () { perEmail.clear(); }, 864e5).unref();
api.post('/alerts', rateLimit({ windowMs: 36e5, max: 10 }), express.json({ limit: '10kb' }), function (req, res) {
  (async function () {
    if (!emailOn()) return res.status(503).json({ error: 'Email alerts are not switched on.' });
    var m = await load(), to = mailer.address(req.body && req.body.email), f = m.a.cleanFollow(req.body, m.basins);
    if (!to) return res.status(400).json({ error: 'That email address does not look right.' });
    if (!f.basins.length && !f.countries.length && !f.companies.length) return res.status(400).json({ error: 'Choose at least one country, basin or company.' });
    var n = (perEmail.get(to) || 0) + 1; perEmail.set(to, n);
    if (n <= 3) {
      var url = web.site() + '/alerts/confirm?t=' + tokens.sign('alert-on', { e: to, b: f.basins, c: f.countries, o: f.companies }, 48);
      await mailer.send({ to: to, subject: 'Confirm your GeoIndex alerts', text: 'Open this link to start your alerts:\n' + url + '\n\nIt works for 48 hours. If you did not ask for this, ignore it and nothing will be sent.\n',
        html: '<div style="font:14px/1.5 Arial,sans-serif;color:#1f2933"><p>Confirm that you want GeoIndex alerts for the places you chose.</p><p><a href="' + url + '">Start my alerts</a></p><p style="font-size:12px;color:#52606d">The link works for 48 hours. If you did not ask for this, ignore it and nothing will be sent.</p></div>' });
    }
    // The answer is the same whether or not the address is known here.
    res.json({ ok: true });
  })().catch(function (e) { console.error('[alerts] ' + e.message); if (!res.headersSent) res.status(502).json({ error: 'The email could not be sent. Please try again later.' }); });
});

// Email scanners open every link, so a link only shows a button. The button does the work.
function button(action, token, label) { return '<form method="post" action="' + action + '"><input type="hidden" name="t" value="' + web.esc(token) + '"><button>' + label + '</button></form>'; }
var form = express.urlencoded({ extended: false, limit: '12kb' });
var OLD = web.card('This link no longer works', '<p>It may have expired. <a href="/alerts">Choose your alerts again</a>.</p>');

pages.get('/alerts/confirm', function (req, res) {
  if (!emailOn() || !tokens.verify('alert-on', req.query.t)) return res.status(400).type('html').send(OLD);
  res.type('html').send(web.card('Start your alerts', '<p>We will email you when a followed deadline is near or something changes, at most once a day.</p>' + button('/alerts/confirm', req.query.t, 'Start my alerts')));
});
pages.post('/alerts/confirm', form, wrap(async function (req, res) {
  var d = emailOn() && tokens.verify('alert-on', req.body.t);
  if (!d) return res.status(400).type('html').send(OLD);
  var m = await load(), f = m.a.cleanFollow({ basins: d.b, countries: d.c, companies: d.o }, m.basins);
  await db.transaction(async function (c) {
    var id = (await c.query('INSERT INTO alert_subs (email, basins, countries, companies) VALUES ($1, $2, $3, $4) ON CONFLICT (email) DO UPDATE SET basins = EXCLUDED.basins, countries = EXCLUDED.countries, companies = EXCLUDED.companies RETURNING id', [d.e, f.basins, f.countries, f.companies])).rows[0].id;
    // Past changes count as seen, so the first email is about what happens next. Deadlines already near are still sent.
    var seen = m.a.alertItems(f).filter(function (x) { return !x.due; }).map(function (x) { return x.key; });
    await c.query('INSERT INTO alert_sent (sub_id, key) SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING', [id, seen]);
  });
  res.type('html').send(web.card('Your alerts are on', '<p>Every email has a link to stop them.</p><p><a href="/">Back to GeoIndex</a></p>'));
}));

pages.get('/alerts/stop', function (req, res) {
  if (!tokens.verify('alert-off', req.query.t)) return res.status(400).type('html').send(OLD);
  res.type('html').send(web.card('Stop these emails', '<p>We will delete your address and what you follow.</p>' + button('/alerts/stop', req.query.t, 'Stop my alerts')));
});
// Mail apps with their own unsubscribe button post here with the token in the address.
pages.post('/alerts/stop', form, wrap(async function (req, res) {
  var d = db.enabled() && tokens.verify('alert-off', req.body.t || req.query.t);
  if (!d) return res.status(400).type('html').send(OLD);
  await db.query('DELETE FROM alert_subs WHERE id = $1', [d.id]);
  res.type('html').send(web.card('Your alerts are off', '<p>Your address has been deleted.</p>'));
}));

// ---------- sending ----------
// One email a day at most per person. Only one process sends at a time, however many servers are running.
async function run(now, send) {
  if (!emailOn() && !send) return { off: true };
  var m = await load(), out = { sent: 0, failed: 0 };
  await db.transaction(async function (lock) {
    if (!(await lock.query('SELECT pg_try_advisory_xact_lock(727401) AS ok')).rows[0].ok) { out.busy = true; return; }
    var subs = (await db.query("SELECT * FROM alert_subs WHERE last_sent IS NULL OR last_sent < $1::date ORDER BY created_at", [(now || new Date()).toISOString().slice(0, 10)])).rows;
    for (var i = 0; i < subs.length; i++) {
      var s = subs[i];
      try {
        var had = new Set((await db.query('SELECT key FROM alert_sent WHERE sub_id = $1', [s.id])).rows.map(function (r) { return r.key; }));
        var items = m.a.alertItems({ basins: s.basins, countries: s.countries, companies: s.companies || [] }, now).filter(function (x) { return !had.has(x.key); });
        if (!items.length) continue;
        var stop = web.site() + '/alerts/stop?t=' + tokens.sign('alert-off', { id: s.id }, 0), mail = m.a.toEmail(items, web.site(), stop);
        await (send || mailer.send)({ to: s.email, subject: mail.subject, html: mail.html, text: mail.text, headers: { 'List-Unsubscribe': '<' + stop + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } });
        await db.query('WITH x AS (UPDATE alert_subs SET last_sent = $3::date WHERE id = $1) INSERT INTO alert_sent (sub_id, key) SELECT $1, unnest($2::text[]) ON CONFLICT DO NOTHING', [s.id, items.map(function (x) { return x.key; }), (now || new Date()).toISOString().slice(0, 10)]);
        out.sent++;
      } catch (e) { out.failed++; console.error('[alerts] one email failed: ' + e.message); }
    }
    await db.query("DELETE FROM alert_sent WHERE sent_at < now() - interval '120 days'");
  });
  return out;
}
function start() {
  if (!emailOn()) return;
  var tick = function () { if (new Date().getUTCHours() >= 6) run().then(function (r) { if (r.sent || r.failed) console.log('[alerts] sent ' + r.sent + ', failed ' + r.failed); }).catch(function (e) { console.error('[alerts] ' + e.message); }); };
  setTimeout(tick, 30000).unref(); setInterval(tick, 36e5).unref();
}
module.exports = { api: api, pages: pages, run: run, start: start, emailOn: emailOn };
