// Geometry for the 3D Midland scene: well paths, rock columns and the sun. No DOM, no three.js, so it can be tested.
// Data: public/midland-section.json (wells, layer tops) and public/midland-ground.bin (USGS 3DEP ground height).
import { LAYERS, layerDepth } from "./section.js";

const COS32 = Math.cos(32 * Math.PI / 180) * 69.17; // miles per degree of longitude in the Midland file
// Ground heights: 600 by 533 cells, tenths of a metre, rows from north to south, over this box.
export const GROUND = { w: 600, h: 533, west: -103.0694, south: 31.087, east: -101.151, north: 32.5435 };
export const toXY = (d, lat, lon) => [lon * COS32 - d.origin[0], lat * 69 - d.origin[1]];
export const toLatLon = (d, x, y) => [(y + d.origin[1]) / 69, (x + d.origin[0]) / COS32];

// Every well, oldest first, so a year slider only has to change how many are drawn.
export function wellList(d) {
  const out = [], w = d.wells;
  for (let i = 0; i < w.length; i += 8) out.push({ x1: w[i] / 100, y1: w[i + 1] / 100, x2: w[i + 2] / 100, y2: w[i + 3] / 100, tvd: w[i + 4] * 10, month: w[i + 5], oil: w[i + 6] / 10, api: w[i + 7] });
  return out.sort((a, b) => a.month - b.month);
}

// The path of a horizontal well as [x miles, y miles, depth ft]: straight down, a smooth turn, then level to the end.
// The state gives only the two ends and the depth; the shape of the turn is drawn, not measured.
export function wellPath(w, turn = 8, level = 6) {
  const len = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1e-6, ux = (w.x2 - w.x1) / len, uy = (w.y2 - w.y1) / len, r = Math.min(600, w.tvd * 0.5), h = Math.min(r / 5280, len * 0.5), p = [[w.x1, w.y1, 0]];
  for (let i = 0; i <= turn; i++) { const a = i / turn * Math.PI / 2, s = h * (1 - Math.cos(a)); p.push([w.x1 + ux * s, w.y1 + uy * s, w.tvd - r + r * Math.sin(a)]); }
  for (let i = 1; i <= level; i++) { const s = h + (len - h) * i / level; p.push([w.x1 + ux * s, w.y1 + uy * s, w.tvd]); }
  return p;
}

// The longest run of a path inside a square block, or null. The points are not cut exactly at the wall.
export function inside(path, cx, cy, half) {
  let best = null, run = [];
  for (const p of path) {
    if (Math.abs(p[0] - cx) <= half && Math.abs(p[1] - cy) <= half) { run.push(p); if (!best || run.length > best.length) best = run; } else run = [];
  }
  return best && best.length > 1 ? best : null;
}

// Rock from the surface down at one point: [name or null, top ft, bottom ft]. Null means no layer is mapped there, and a
// layer with an unmapped one beneath it keeps its name only as "known top": `open` marks that its base is not known.
export function column(d, x, y, floor) {
  const t = LAYERS.map((n) => layerDepth(d, n, x, y)), out = []; let top = 0, name = null, open = false;
  LAYERS.forEach((n, i) => {
    if (t[i] === null || t[i] <= top) return;
    out.push([name, top, t[i], open]); name = n; top = t[i]; open = i + 1 === LAYERS.length || t[i + 1] === null; // nothing is mapped below the last layer
  });
  out.push([name, top, floor, open]); return out;
}

// Address of the aerial photo for a block. The picture must have the shape of the box in degrees: the map server widens
// the box to fit a different shape, and the photo would no longer line up with the wells.
export function photoUrl(d, cx, cy, half, px) {
  const [s, w] = toLatLon(d, cx - half, cy - half), [n, e] = toLatLon(d, cx + half, cy + half);
  return "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export?bbox=" + [w, s, e, n].map((v) => v.toFixed(6)).join(",") + "&bboxSR=4326&imageSR=4326&size=" + px + "," + Math.round(px * (n - s) / (e - w)) + "&format=jpg&f=image";
}

// Ground height in feet from the packed file, or null outside it.
export function groundAt(g, lat, lon) {
  const c = (lon - GROUND.west) / (GROUND.east - GROUND.west) * GROUND.w - 0.5, r = (GROUND.north - lat) / (GROUND.north - GROUND.south) * GROUND.h - 0.5;
  if (c < -0.5 || r < -0.5 || c > GROUND.w - 0.5 || r > GROUND.h - 0.5) return null;
  const i = Math.max(0, Math.min(GROUND.w - 2, Math.floor(c))), j = Math.max(0, Math.min(GROUND.h - 2, Math.floor(r))), a = Math.max(0, Math.min(1, c - i)), b = Math.max(0, Math.min(1, r - j)), v = (m, n) => g[n * GROUND.w + m];
  return ((v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b) * 0.328084;
}

// Height of the sun above the horizon and its direction from north, in degrees. Good to about a degree.
export function sun(date, lat, lon) {
  const R = Math.PI / 180, n = date.getTime() / 86400000 + 2440587.5 - 2451545, g = (357.529 + 0.98560028 * n) * R, L = 280.459 + 0.98564736 * n, l = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(e) * Math.sin(l)), H = ((280.46061837 + 360.98564736629 * n + lon) * R - ra), p = lat * R;
  const up = Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(p) - Math.sin(p) * Math.cos(H));
  return { up: up / R, az: (az / R + 360) % 360 };
}
