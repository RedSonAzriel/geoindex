'use strict';
// Signed links. The secret is APP_SECRET; with none set, everything that needs a link stays switched off.
var crypto = require('crypto');

function secret() { var s = process.env.APP_SECRET || ''; return s.length >= 32 ? s : null; }
function mac(kind, body) { return crypto.createHmac('sha256', secret()).update(kind + '.' + body).digest('base64url'); }

// kind keeps a link made for one job from working for another. hours: how long it lasts, or 0 for no limit.
function sign(kind, data, hours) {
  var body = Buffer.from(JSON.stringify({ d: data, x: hours ? Date.now() + hours * 36e5 : 0 })).toString('base64url');
  return body + '.' + mac(kind, body);
}
function verify(kind, token) {
  if (!secret() || typeof token !== 'string' || token.length > 8000) return null;
  var at = token.lastIndexOf('.'), body = token.slice(0, at), a = Buffer.from(token.slice(at + 1)), b = Buffer.from(at > 0 ? mac(kind, body) : '');
  if (at < 1 || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try { var o = JSON.parse(Buffer.from(body, 'base64url').toString()); return o.x && o.x < Date.now() ? null : o.d; } catch (e) { return null; }
}
module.exports = { ready: function () { return !!secret(); }, sign: sign, verify: verify };
