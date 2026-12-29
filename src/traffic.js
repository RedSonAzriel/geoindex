// The maths behind the moving cars: which road pieces to use and where a car is on one. No map or browser needed.
const M = 111320;
// Road pieces as [[x, y, metres so far]...] in degrees, long enough to drive along.
export function roadPaths(features, lat) {
  const k = Math.cos(lat * Math.PI / 180), out = [];
  for (const f of features) {
    const g = f.geometry, lines = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
    for (const l of lines) {
      let d = 0; const p = l.map((q, i) => { if (i) d += Math.hypot((q[0] - l[i - 1][0]) * k, q[1] - l[i - 1][1]) * M; return [q[0], q[1], d]; });
      if (d > 60) out.push({ p, len: d, k, main: ["motorway", "trunk", "primary", "secondary"].includes(f.properties.class) });
    }
  }
  return out;
}

// Where a car is after s metres, on the left of the road or the right.
export function along(path, s, back, left = true) {
  const at = back ? path.len - s : s, p = path.p;
  let i = 1; while (i < p.length - 1 && p[i][2] < at) i++;
  const a = p[i - 1], b = p[i], t = (at - a[2]) / (b[2] - a[2] || 1), dx = (b[0] - a[0]) * path.k, dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, off = (path.main ? 3.2 : 1.6) / M * (back ? -1 : 1) * (left ? 1 : -1);
  return [a[0] + (b[0] - a[0]) * t - dy / n * off / path.k, a[1] + (b[1] - a[1]) * t + dx / n * off];
}
