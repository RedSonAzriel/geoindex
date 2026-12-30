'use strict';
// Sends email through Resend (resend.com). Needs RESEND_API_KEY and MAIL_FROM, an address on a domain verified there.
function ready() { return !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM); }

async function send(m) {
  var r = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: m.headers })
  });
  if (!r.ok) throw new Error('mail service answered ' + r.status);
}
// Same shape for addresses everywhere: one @, no spaces or control characters, a dot in the domain.
function address(v) {
  var s = String(v || '').trim().toLowerCase();
  return s.length <= 254 && /^[^\s@<>"',;:\\()[\]]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(s) ? s : null;
}
module.exports = { ready: ready, send: send, address: address };
