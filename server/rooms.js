'use strict';
// Private data rooms: sign-in by email link, rooms shared by invitation, files encrypted before they are stored.
// OFF unless ROOMS_ENABLED=1 and DATABASE_URL, APP_SECRET, RESEND_API_KEY, MAIL_FROM and ROOM_KEY (64 hex characters) are all set.
// Only addresses in ROOM_OWNERS (comma separated) can open rooms. See docs/data-rooms.md before switching it on.
var crypto = require('crypto'), express = require('express');
var db = require('./db'), mailer = require('./mailer'), tokens = require('./tokens'), web = require('./site');
var rateLimit = require('./security').rateLimit;
var api = express.Router(), pages = express.Router();

var MAX = { rooms: 5, members: 20, files: 30, file: 10 * 1024 * 1024, room: 50 * 1024 * 1024 };
var DAYS = 14, COOKIE = process.env.NODE_ENV === 'production' ? '__Host-gi' : 'gi';
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function key() { var k = process.env.ROOM_KEY || ''; return /^[0-9a-f]{64}$/i.test(k) ? Buffer.from(k, 'hex') : null; }
function on() { return process.env.ROOMS_ENABLED === '1' && db.enabled() && tokens.ready() && mailer.ready() && !!key(); }
function owners() { return (process.env.ROOM_OWNERS || '').split(',').map(function (s) { return mailer.address(s); }).filter(Boolean); }
function hash(s) { return crypto.createHash('sha256').update(s).digest('hex'); }
function text(v, max) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }

// The file and room ids are bound into the seal, so stored data cannot be moved from one room to another unnoticed.
function seal(buf, bind) { var iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv); c.setAAD(Buffer.from(bind)); var d = Buffer.concat([c.update(buf), c.final()]); return Buffer.concat([iv, c.getAuthTag(), d]); }
function open(b, bind) { var c = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); c.setAAD(Buffer.from(bind)); c.setAuthTag(b.subarray(12, 28)); return Buffer.concat([c.update(b.subarray(28)), c.final()]); }

function fail(code, message) { var e = new Error(message); e.code4 = code; return e; }
function wrap(fn) {
  return function (req, res) {
    fn(req, res).catch(function (e) {
      if (res.headersSent) return res.destroy();
      if (e.code4) return res.status(e.code4).json({ error: e.message });
      console.error('[rooms] ' + e.message); res.status(500).json({ error: 'Something went wrong. Please try again.' });
    });
  };
}
function cookie(req) { var m = new RegExp('(?:^|; )' + COOKIE + '=([A-Za-z0-9_-]{43})(?:;|$)').exec(req.headers.cookie || ''); return m ? m[1] : null; }
function setCookie(res, v, age) { res.append('Set-Cookie', COOKIE + '=' + v + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + (process.env.NODE_ENV === 'production' ? '; Secure' : '')); }

async function who(req) {
  var c = cookie(req); if (!c) return null;
  return (await db.query('SELECT u.id, u.email FROM room_sessions s JOIN room_users u ON u.id = s.user_id WHERE s.id = $1 AND s.expires_at > now()', [hash(c)])).rows[0] || null;
}
async function user(req) { var u = await who(req); if (!u) throw fail(401, 'Please sign in.'); return u; }
// Every room request goes through here. Someone who is not a member gets the same answer as for a room that does not exist.
async function room(req, u, ownerOnly) {
  if (!UUID.test(req.params.id)) throw fail(404, 'Not found.');
  var r = (await db.query('SELECT r.*, m.role FROM rooms r JOIN room_members m ON m.room_id = r.id AND m.email = $2 WHERE r.id = $1', [req.params.id, u.email])).rows[0];
  if (!r) throw fail(404, 'Not found.');
  if (ownerOnly && r.role !== 'owner') throw fail(403, 'Only the owner of the room can do that.');
  return r;
}
function note(c, r, u, what) { return c.query('INSERT INTO room_log (room_id, email, what) VALUES ($1, $2, $3)', [r, u.email, what]); }

// ---------- switched off, or a request another website made the browser send ----------
api.get('/rooms/status', wrap(async function (req, res) { var u = on() ? await who(req) : null; res.set('Cache-Control', 'no-store').json({ on: on(), user: u && u.email, canOpen: !!u && owners().indexOf(u.email) >= 0 }); }));
api.use(['/rooms', '/account'], rateLimit({ windowMs: 60000, max: 90 }), function (req, res, next) {
  if (!on()) return res.status(404).json({ error: 'Not found' });
  // Other sites cannot add this header without permission we never give.
  if (req.method !== 'GET' && req.get('X-GeoIndex') !== '1') return res.status(403).json({ error: 'Forbidden' });
  res.set('Cache-Control', 'no-store'); next();
});
var json = express.json({ limit: '10kb' });

// ---------- signing in ----------
var asked = new Map(); setInterval(function () { asked.clear(); }, 36e5).unref();
api.post('/account/link', rateLimit({ windowMs: 36e5, max: 10 }), json, wrap(async function (req, res) {
  var to = mailer.address(req.body && req.body.email); if (!to) throw fail(400, 'That email address does not look right.');
  var n = (asked.get(to) || 0) + 1; asked.set(to, n);
  // Only people who own or were invited to a room are emailed. The answer is the same for everyone, so it gives nothing away.
  var known = owners().indexOf(to) >= 0 || (await db.query('SELECT 1 FROM room_members WHERE email = $1 LIMIT 1', [to])).rows.length;
  if (known && n <= 5) {
    var url = web.site() + '/signin?t=' + tokens.sign('signin', { e: to, n: crypto.randomBytes(16).toString('hex') }, 0.25);
    mailer.send({ to: to, subject: 'Your GeoIndex sign-in link', text: 'Open this link to sign in:\n' + url + '\n\nIt works once, for 15 minutes. If you did not ask for it, ignore this email.\n',
      html: '<div style="font:14px/1.5 Arial,sans-serif;color:#1f2933"><p><a href="' + url + '">Sign in to GeoIndex</a></p><p style="font-size:12px;color:#52606d">The link works once, for 15 minutes. If you did not ask for it, ignore this email.</p></div>' }).catch(function (e) { console.error('[rooms] ' + e.message); });
  }
  res.json({ ok: true });
}));
var OLD = web.card('This link no longer works', '<p>It works once and lasts 15 minutes. <a href="/private">Ask for a new one</a>.</p>');
pages.get('/signin', function (req, res) {
  var d = on() && tokens.verify('signin', req.query.t);
  res.set('Cache-Control', 'no-store').set('Referrer-Policy', 'no-referrer');
  if (!d) return res.status(400).type('html').send(OLD);
  res.type('html').send(web.card('Sign in', '<p>You are signing in as <b>' + web.esc(d.e) + '</b>. If that is not you, close this page.</p><form method="post" action="/signin"><input type="hidden" name="t" value="' + web.esc(req.query.t) + '"><button>Sign in</button></form>'));
});
pages.post('/signin', rateLimit({ windowMs: 36e5, max: 30 }), express.urlencoded({ extended: false, limit: '10kb' }), wrap(async function (req, res) {
  var d = on() && tokens.verify('signin', req.body.t);
  if (!d) return res.status(400).type('html').send(OLD);
  var id = crypto.randomBytes(32).toString('base64url'), fresh = false;
  await db.transaction(async function (c) {
    await c.query('DELETE FROM room_used WHERE at < now() - interval \'1 day\''); await c.query('DELETE FROM room_sessions WHERE expires_at < now()');
    fresh = (await c.query('INSERT INTO room_used (nonce) VALUES ($1) ON CONFLICT DO NOTHING RETURNING nonce', [d.n])).rows.length === 1;
    if (!fresh) return;
    var u = (await c.query('INSERT INTO room_users (email) VALUES ($1) ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email RETURNING id', [d.e])).rows[0];
    await c.query("INSERT INTO room_sessions (id, user_id, expires_at) VALUES ($1, $2, now() + make_interval(days => $3))", [hash(id), u.id, DAYS]);
  });
  if (!fresh) return res.status(400).type('html').send(OLD);
  setCookie(res, id, DAYS * 86400); res.redirect(303, '/private');
}));
api.post('/account/out', wrap(async function (req, res) { var c = cookie(req); if (c) await db.query('DELETE FROM room_sessions WHERE id = $1', [hash(c)]); setCookie(res, '', 0); res.json({ ok: true }); }));
// Deletes the account, every room it owns with all files, and its place in other rooms.
api.delete('/account', wrap(async function (req, res) {
  var u = await user(req);
  await db.transaction(async function (c) { await c.query('DELETE FROM rooms WHERE owner_id = $1', [u.id]); await c.query('DELETE FROM room_members WHERE email = $1', [u.email]); await c.query('DELETE FROM room_users WHERE id = $1', [u.id]); });
  setCookie(res, '', 0); res.json({ ok: true });
}));

// ---------- rooms ----------
api.get('/rooms', wrap(async function (req, res) {
  var u = await user(req);
  res.json({ rooms: (await db.query('SELECT r.id, r.name, r.basin, m.role, (SELECT count(*)::int FROM room_files f WHERE f.room_id = r.id) AS files FROM rooms r JOIN room_members m ON m.room_id = r.id WHERE m.email = $1 ORDER BY r.created_at DESC', [u.email])).rows });
}));
api.post('/rooms', json, wrap(async function (req, res) {
  var u = await user(req); if (owners().indexOf(u.email) < 0) throw fail(403, 'This account cannot open rooms.');
  var name = text(req.body.name, 80), basin = text(req.body.basin, 40), all = (await import('../src/data/basins.js')).BASINS;
  if (!name) throw fail(400, 'Give the room a name.');
  if (basin && !all.some(function (b) { return b.id === basin; })) throw fail(400, 'Unknown basin.');
  var id;
  await db.transaction(async function (c) {
    await c.query('SELECT id FROM room_users WHERE id = $1 FOR UPDATE', [u.id]); // counts and adds without a race
    if ((await c.query('SELECT count(*)::int AS n FROM rooms WHERE owner_id = $1', [u.id])).rows[0].n >= MAX.rooms) throw fail(409, 'You can have ' + MAX.rooms + ' rooms.');
    id = (await c.query('INSERT INTO rooms (name, basin, owner_id) VALUES ($1, $2, $3) RETURNING id', [name, basin || null, u.id])).rows[0].id;
    await c.query("INSERT INTO room_members (room_id, email, role) VALUES ($1, $2, 'owner')", [id, u.email]); await note(c, id, u, 'opened the room');
  });
  res.status(201).json({ id: id });
}));
api.get('/rooms/:id', wrap(async function (req, res) {
  var u = await user(req), r = await room(req, u);
  var q = await Promise.all([db.query('SELECT id, name, size, added_by, created_at FROM room_files WHERE room_id = $1 ORDER BY created_at DESC', [r.id]), db.query('SELECT email, role FROM room_members WHERE room_id = $1 ORDER BY role DESC, email', [r.id]), db.query('SELECT email, what, at FROM room_log WHERE room_id = $1 ORDER BY at DESC, id DESC LIMIT 50', [r.id])]);
  res.json({ id: r.id, name: r.name, basin: r.basin, role: r.role, files: q[0].rows, members: q[1].rows, log: r.role === 'owner' ? q[2].rows : [], limits: MAX });
}));
api.delete('/rooms/:id', wrap(async function (req, res) { var u = await user(req), r = await room(req, u, true); await db.query('DELETE FROM rooms WHERE id = $1', [r.id]); res.json({ ok: true }); }));

api.post('/rooms/:id/members', rateLimit({ windowMs: 36e5, max: 40 }), json, wrap(async function (req, res) {
  var u = await user(req), r = await room(req, u, true), to = mailer.address(req.body && req.body.email); if (!to) throw fail(400, 'That email address does not look right.');
  var added = false;
  await db.transaction(async function (c) {
    await c.query('SELECT id FROM rooms WHERE id = $1 FOR UPDATE', [r.id]);
    if ((await c.query('SELECT count(*)::int AS n FROM room_members WHERE room_id = $1', [r.id])).rows[0].n >= MAX.members) throw fail(409, 'A room can have ' + MAX.members + ' people.');
    added = (await c.query("INSERT INTO room_members (room_id, email, role) VALUES ($1, $2, 'member') ON CONFLICT DO NOTHING RETURNING email", [r.id, to])).rows.length === 1;
    if (added) await note(c, r.id, u, 'invited ' + to);
  });
  // The room's name is left out of the email, so an invitation cannot be used to send someone else's words.
  if (added) mailer.send({ to: to, subject: 'You were invited to a GeoIndex data room', text: u.email + ' invited you to a private data room. Sign in with this address to open it:\n' + web.site() + '/private\n', html: '<p style="font:14px Arial,sans-serif">' + web.esc(u.email) + ' invited you to a private data room. <a href="' + web.site() + '/private">Sign in with this address</a> to open it.</p>' }).catch(function (e) { console.error('[rooms] ' + e.message); });
  res.json({ ok: true });
}));
api.delete('/rooms/:id/members/:email', wrap(async function (req, res) {
  var u = await user(req), to = mailer.address(req.params.email), r = await room(req, u, to !== u.email);
  if (to === u.email && r.role === 'owner') throw fail(409, 'The owner cannot leave. Delete the room instead.');
  await db.transaction(async function (c) { await c.query("DELETE FROM room_members WHERE room_id = $1 AND email = $2 AND role <> 'owner'", [r.id, to]); await note(c, r.id, u, to === u.email ? 'left' : 'removed ' + to); });
  res.json({ ok: true });
}));

// ---------- files ----------
api.post('/rooms/:id/files', wrap(async function (req, res) {
  var u = await user(req), r = await room(req, u); // checked before the body is read, so strangers cannot make us hold large uploads
  await new Promise(function (ok, no) { express.raw({ type: 'application/octet-stream', limit: MAX.file })(req, res, function (e) { return e ? no(fail(e.status === 413 ? 413 : 400, e.status === 413 ? 'Files can be up to 10 MB.' : 'The upload was cut short.')) : ok(); }); });
  var name = text(req.query.name, 120).replace(/[\\/:*?"<>|]/g, '_'), b = req.body; if (!name || !Buffer.isBuffer(b) || !b.length) throw fail(400, 'Choose a file that is not empty.');
  var id = crypto.randomUUID(), sealed = seal(b, r.id + id);
  await db.transaction(async function (c) {
    await c.query('SELECT id FROM rooms WHERE id = $1 FOR UPDATE', [r.id]);
    var t = (await c.query('SELECT count(*)::int AS n, coalesce(sum(size), 0)::bigint AS s FROM room_files WHERE room_id = $1', [r.id])).rows[0];
    if (t.n >= MAX.files || Number(t.s) + b.length > MAX.room) throw fail(409, 'This room is full. It holds ' + MAX.files + ' files and 50 MB.');
    await c.query('INSERT INTO room_files (id, room_id, name, size, data, added_by) VALUES ($1, $2, $3, $4, $5, $6)', [id, r.id, name, b.length, sealed, u.email]); await note(c, r.id, u, 'added ' + name);
  });
  res.status(201).json({ id: id });
}));
async function file(req, r) { var f = UUID.test(req.params.file) && (await db.query('SELECT * FROM room_files WHERE id = $1 AND room_id = $2', [req.params.file, r.id])).rows[0]; if (!f) throw fail(404, 'Not found.'); return f; }
api.get('/rooms/:id/files/:file', wrap(async function (req, res) {
  var u = await user(req), r = await room(req, u), f = await file(req, r), b = open(f.data, r.id + f.id);
  await note(db, r.id, u, 'opened ' + f.name);
  // Always a download and never a page, whatever the file claims to be.
  res.set({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(f.name).replace(/['()*]/g, function (c) { return '%' + c.charCodeAt(0).toString(16); }), 'Content-Security-Policy': "default-src 'none'; sandbox" }).send(b);
}));
api.delete('/rooms/:id/files/:file', wrap(async function (req, res) {
  var u = await user(req), r = await room(req, u), f = await file(req, r);
  if (r.role !== 'owner' && f.added_by !== u.email) throw fail(403, 'Only the owner, or the person who added a file, can delete it.');
  await db.transaction(async function (c) { await c.query('DELETE FROM room_files WHERE id = $1', [f.id]); await note(c, r.id, u, 'deleted ' + f.name); });
  res.json({ ok: true });
}));
module.exports = { api: api, pages: pages, on: on };
