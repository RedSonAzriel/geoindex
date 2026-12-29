// Slices the Midland data along a line: rock layers from formation tops, and every horizontal well that crosses it.
// Data: public/midland-section.json, built by tools/midland/section.py. No DOM, no dependencies.
import { toMiles, toLatLon } from "./wellplan.js";

export const LAYERS = ["Upper Spraberry", "Lower Spraberry", "Dean", "Wolfcamp", "Strawn"];

// Depth of a layer's top at x, y (miles from the data origin), or null where no well is close enough.
export function layerDepth(d, name, x, y) {
  const g = d.layers[name], fx = (x - d.x0) / d.step, fy = (y - d.y0) / d.step, i = Math.floor(fx), j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= d.nx - 1 || j >= d.ny - 1) return null;
  const a = fx - i, b = fy - j, v = [g[j * d.nx + i], g[j * d.nx + i + 1], g[(j + 1) * d.nx + i], g[(j + 1) * d.nx + i + 1]];
  return v.some((q) => !q) ? null : 5 * ((v[0] * (1 - a) + v[1] * a) * (1 - b) + (v[2] * (1 - a) + v[3] * a) * b);
}

// Which layer a depth falls in, from the layer tops at that spot.
export function zoneAt(tops, depth) {
  let z = null;
  LAYERS.forEach((n) => { if (tops[n] && depth >= tops[n]) z = n; });
  return z;
}

const wellAt = (d, i) => { const w = d.wells; return { x1: w[i] / 100, y1: w[i + 1] / 100, x2: w[i + 2] / 100, y2: w[i + 3] / 100, tvd: w[i + 4] * 10, month: w[i + 5], oil: w[i + 6] / 10, api: w[i + 7] }; };

// Most common direction of wells near a point, degrees from north. The slice is drawn across it.
export function wellDirection(d, x, y, reach = 4) {
  let s = 0, c = 0;
  for (let i = 0; i < d.wells.length; i += 8) {
    const w = wellAt(d, i);
    if (Math.hypot((w.x1 + w.x2) / 2 - x, (w.y1 + w.y2) / 2 - y) > reach) continue;
    const a = 2 * Math.atan2(w.x2 - w.x1, w.y2 - w.y1); s += Math.sin(a); c += Math.cos(a);
  }
  return s === 0 && c === 0 ? 160 : ((Math.atan2(s, c) * 90 / Math.PI) + 180) % 180;
}

// p: lat, lon, half (miles either side). Returns distances in feet from the middle, west to east.
export function slice(d, { lat, lon, half = 1.5 }) {
  const [mx, my] = toMiles(lat, lon), x = mx - d.origin[0], y = my - d.origin[1], dir = wellDirection(d, x, y);
  let a = (dir + 90) * Math.PI / 180, ux = Math.sin(a), uy = Math.cos(a);
  if (ux < 0) { ux = -ux; uy = -uy; }
  const wells = [];
  for (let i = 0; i < d.wells.length; i += 8) {
    const w = wellAt(d, i), s1 = (w.x1 - x) * ux + (w.y1 - y) * uy, s2 = (w.x2 - x) * ux + (w.y2 - y) * uy, n1 = -(w.x1 - x) * uy + (w.y1 - y) * ux, n2 = -(w.x2 - x) * uy + (w.y2 - y) * ux;
    if (n1 * n2 > 0) continue; // the well does not cross the line
    const s = s1 + (s2 - s1) * (n1 / (n1 - n2 || 1e-9));
    if (Math.abs(s) <= half) wells.push({ at: s * 5280, tvd: w.tvd, month: w.month, oil: w.oil, api: w.api });
  }
  const line = [];
  for (let k = 0; k <= 24; k++) { const s = -half + 2 * half * k / 24, t = {}; LAYERS.forEach((n) => { t[n] = layerDepth(d, n, x + s * ux, y + s * uy); }); line.push({ at: s * 5280, tops: t }); }
  const end = (s) => toLatLon(x + s * ux + d.origin[0], y + s * uy + d.origin[1]);
  return { wells: wells.sort((p, q) => p.at - q.at), line, direction: dir, ends: [end(-half), end(half)] };
}

// Straight-line distances from a planned well to the wells around it, in feet.
export function neighbours(wells, at, tvd, reach = 1500) {
  return wells.map((w) => ({ ...w, gap: Math.hypot(w.at - at, w.tvd - tvd) })).filter((w) => w.gap <= reach).sort((a, b) => a.gap - b.gap);
}
export const monthLabel = (m) => String(2010 + Math.floor(m / 12)) + "-" + String((m % 12 + 12) % 12 + 1).padStart(2, "0");
// The state's well number, and the address of that well's scanned logs. Leading zeros matter: Andrews County is 003.
const api8 = (n) => String(n).padStart(8, "0");
export const apiLabel = (n) => "42-" + api8(n).slice(0, 3) + "-" + api8(n).slice(3);
export const logUrl = (n) => "https://rrcsearch3.neubus.com/search-profile?profileId=15&search_fields-api_ft=" + api8(n);
