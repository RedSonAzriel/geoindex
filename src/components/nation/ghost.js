// Pictures made of drifting light. Each one is drawn as pale moving figures; on a change it comes apart into dots that rise, swirl and gather as the next. No library.
var W = 640, H = 360, ease = function (u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
var sheet = function (w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

export function ghost(canvas, opt) {
  var c = canvas.getContext("2d"), still = opt && opt.still, count = canvas.clientWidth < 500 ? 1500 : 2800, art = sheet(W * 2, H * 2), a = art.getContext("2d"), glow = sheet(W / 4, H / 4), g = glow.getContext("2d"), probe = sheet(W / 2, H / 2), pr = probe.getContext("2d", { willReadFrequently: true });
  var now = null, dots = [], born = 0, raf = 0, paused = false, dead = false, held = 0, GATHER = 1.7;
  a.scale(2, 2); pr.scale(0.5, 0.5);
  // Places and colours of lit points in a picture.
  var points = function (f, t, n) {
    pr.clearRect(0, 0, W, H); f(pr, t); var d = pr.getImageData(0, 0, W / 2, H / 2).data, lit = [], out = [];
    for (var i = 3; i < d.length; i += 4) if (d[i] > 50) lit.push(i);
    for (var j = 0; j < n && lit.length; j++) { var q = lit[Math.floor(Math.random() * lit.length)], k = (q - 3) / 4, al = d[q] / 255; out.push([(k % (W / 2)) * 2 + Math.random() * 2, Math.floor(k / (W / 2)) * 2 + Math.random() * 2, (d[q - 3] >> 5 << 5) + 16 + "," + ((d[q - 2] >> 5 << 5) + 16) + "," + ((d[q - 1] >> 5 << 5) + 16), al]); }
    return out;
  };
  var fit = function () { var r = Math.min(2, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientWidth * H / W * r); if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; } };
  var figure = function (t, alpha, wave) {
    a.clearRect(0, 0, W, H); now.f(a, t); g.clearRect(0, 0, W / 4, H / 4); g.drawImage(art, 0, 0, W / 4, H / 4);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = alpha * 0.4; c.drawImage(glow, -4, -4, W + 8, H + 8); c.globalCompositeOperation = "source-over"; c.globalAlpha = alpha * 0.88;
    if (!wave) c.drawImage(art, 0, 0, W, H); else for (var y = 0; y < H; y += 6) c.drawImage(art, 0, y * 2, W * 2, 12, Math.sin(y / 23 + t * 2.1) * wave, y, W, 6.3);
    c.globalAlpha = 1;
  };
  var paint = function (s) {
    fit(); c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0); c.clearRect(0, 0, W, H); if (!now) return;
    if (still) return figure(2.6, 1, 0);
    var live = Math.max(0, s - GATHER * 0.72), shown = Math.min(1, live / 0.8); if (shown > 0) figure(live, shown, 1.1 + (1 - shown) * 9);
    c.globalCompositeOperation = "lighter"; var col = "", fade = 1 - shown * 0.72;
    for (var i = 0; i < dots.length; i++) {
      var p = dots[i], u = Math.max(0, Math.min(1, (s / GATHER - p.d) / (1 - p.d))), e = ease(u), lift = Math.sin(u * Math.PI), x = p.x0 + (p.x1 - p.x0) * e + Math.sin(u * 5 + p.w) * p.r * lift, y = p.y0 + (p.y1 - p.y0) * e - p.r * 0.9 * lift + Math.cos(u * 4 + p.w) * 12 * lift;
      if (u === 1) { x += Math.sin(s * 1.3 + p.w) * 2.4; y += Math.cos(s * 1.1 + p.w * 2) * 2.4 - (p.up ? (s * 9 + p.w * 20) % 46 : 0); }
      var z = p.a * fade * (0.65 + 0.35 * Math.sin(s * 4 + p.w * 3)); if (z < 0.02) continue; if (p.c !== col) { col = p.c; c.fillStyle = "rgb(" + col + ")"; } c.globalAlpha = z; c.fillRect(x, y, p.z, p.z);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  };
  var tick = function (ms) { raf = 0; if (dead) return; var s = (ms - born) / 1000; held = s; paint(s); if (!still && !(paused && s > GATHER * 2)) raf = requestAnimationFrame(tick); };
  var wake = function () { if (!raf && !dead) raf = requestAnimationFrame(tick); };
  return {
    // f(ctx, seconds) draws on 640 by 360.
    show: function (f) {
      var t = performance.now(), from = now && !still ? points(now.f, Math.max(0, held - GATHER * 0.72), count) : [], to = still ? [] : points(f, 0, count);
      dots = to.map(function (q, i) { var o = from.length ? from[i % from.length] : [W / 2 + (Math.random() - 0.5) * 900, H + Math.random() * 120, q[2], 0.6], far = Math.random(); return { x0: o[0], y0: o[1], x1: q[0], y1: q[1], c: q[2], a: 0.35 + q[3] * 0.65, d: far * 0.38, r: 20 + Math.random() * 62, w: Math.random() * 6.28, z: 1.1 + Math.random() * 1.5, up: Math.random() < 0.06 }; }).sort(function (x, y) { return x.c < y.c ? -1 : x.c > y.c ? 1 : 0; });
      now = { f: f }; born = t; held = 0; wake();
    },
    pause: function (v) { if (paused === v) return; if (!v && !raf) born = performance.now() - held * 1000; paused = v; if (!v) wake(); },
    redraw: function () { if (!raf) paint(held); },
    stop: function () { dead = true; cancelAnimationFrame(raf); }
  };
}
// Rings of [lng, lat] as rings on the 640 by 360 stage, filling a box of this height.
export function onStage(shape, size) {
  var P = shape.flat(), xs = P.map(function (p) { return p[0]; }), ys = P.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), k = Math.cos((y0 + y1) / 2 * Math.PI / 180), s = Math.min(size / (y1 - y0), size * 1.5 / ((x1 - x0) * k));
  return shape.map(function (r) { return r.map(function (p) { return [W / 2 + (p[0] - (x0 + x1) / 2) * k * s, H / 2 - (p[1] - (y0 + y1) / 2) * s]; }); });
}
export var calm = function () { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); };
