'use strict';
// The public address used in emails and feeds. Never taken from the request, because a visitor controls that.
exports.site = function () { return (process.env.SITE_URL || 'https://ulwazidata.com').replace(/\/+$/, ''); };
var CSS = 'body{margin:0;background:#080e1a;color:#cbd5e1;font:15px/1.6 Inter,system-ui,sans-serif}main{max-width:520px;margin:12vh auto;padding:28px;background:#0c1322;border:1px solid #1a2338;border-radius:12px}h1{font-size:20px;color:#f1f5f9;margin:0 0 10px}button,a.b{display:inline-block;background:#34d399;color:#06281d;border:0;border-radius:8px;padding:11px 18px;font:600 14px inherit;cursor:pointer;text-decoration:none}a{color:#60a5fa}';
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// A small page outside the app. body is trusted HTML written in our code; pass anything else through esc.
exports.esc = esc;
exports.card = function (title, body) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(title) + ' - GeoIndex</title><style>' + CSS + '</style></head><body><main><h1>' + esc(title) + '</h1>' + body + '</main></body></html>';
};
