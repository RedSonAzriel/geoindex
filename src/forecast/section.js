// Slices one area's data along a line: rock layers from formation tops, and every horizontal well that crosses it.
// Data: public/midland-section.json (tools/midland/section.py) and public/section-*.json (tools/us/). No DOM, no dependencies.
import { toMiles, toLatLon } from "./wellplan.js";

// d.cx is miles per degree of longitude at the area's own latitude. The Midland file leaves it out and uses 32 degrees.
const miles = (d, lat, lon) => (d.cx ? [lon * d.cx, lat * 69] : toMiles(lat, lon));
const latLon = (d, x, y) => (d.cx ? [y / 69, x / d.cx] : toLatLon(x, y));

// places: name, latitude, longitude. top: the layer the planned well starts in. range: depths the slider covers.
export const AREAS = [
  { id: "midland", name: "Midland Basin", file: "midland-section", st: "TX", top: "Wolfcamp", range: [5000, 12000], places: [["Midland County, north", 32.05, -101.95], ["Midland County, south", 31.9, -102.1], ["Upton and Reagan", 31.5, -101.6]] },
  { id: "delaware", name: "Delaware Basin", file: "section-delaware", st: "TX", top: "Wolfcamp", range: [3000, 14000], places: [["Loving County", 31.85, -103.55], ["Reeves County", 31.3, -103.6], ["Ward County", 31.5, -103.2]] },
  { id: "platform", name: "Rest of the Permian", file: "section-platform", st: "TX", top: "San Andres", range: [1500, 13000], places: [["Andrews County", 32.18, -102.53], ["Yoakum County", 33.15, -102.85], ["Crockett and Irion", 31.1, -101.1]] },
  { id: "southtexas", name: "South Texas and Austin Chalk", file: "section-southtexas", st: "TX", top: "Eagle Ford", range: [1500, 16000], places: [["Karnes County", 28.9, -97.95], ["La Salle County", 28.35, -99.1], ["Burleson County", 30.45, -96.6]] },
  { id: "fortworth", name: "Fort Worth Basin", file: "section-fortworth", st: "TX", top: "Barnett", range: [1500, 10000], places: [["Tarrant County", 32.75, -97.4], ["Johnson County", 32.35, -97.4], ["Wise County", 33.15, -97.55]] },
  { id: "easttexas", name: "East Texas", file: "section-easttexas", st: "TX", top: "Cotton Valley", range: [1500, 18000], places: [["Panola County", 32.21, -94.16], ["Harrison County", 32.42, -94.22], ["San Augustine County", 31.5, -94.15]] },
  { id: "panhandle", name: "Texas Panhandle", file: "section-panhandle", st: "TX", top: "Cleveland", range: [1500, 16000], places: [["Wheeler County", 35.55, -100.2], ["Ochiltree County", 36.11, -100.73], ["Hemphill County", 35.9, -100.2]] },
  { id: "marcellus", name: "Marcellus, West Virginia", file: "section-marcellus", st: "WV", top: "Marcellus", range: [1500, 12000], places: [["Doddridge County", 39.3, -80.75], ["Marshall County", 39.85, -80.7], ["Harrison County", 39.19, -80.5]] },
];

// Midland's layers, top to bottom. Other files list their own in d.order.
export const LAYERS = ["Upper Spraberry", "Lower Spraberry", "Dean", "Wolfcamp", "Strawn"];
export const layersOf = (d) => d.order || LAYERS;

// Depth of a layer's top at x, y (miles from the data origin), or null where no well is close enough.
export function layerDepth(d, name, x, y) {
  const g = d.layers[name], fx = (x - d.x0) / d.step, fy = (y - d.y0) / d.step, i = Math.floor(fx), j = Math.floor(fy);
  if (i < 0 || j < 0 || i >= d.nx - 1 || j >= d.ny - 1) return null;
  const a = fx - i, b = fy - j, v = [g[j * d.nx + i], g[j * d.nx + i + 1], g[(j + 1) * d.nx + i], g[(j + 1) * d.nx + i + 1]];
  return v.some((q) => !q) ? null : 5 * ((v[0] * (1 - a) + v[1] * a) * (1 - b) + (v[2] * (1 - a) + v[3] * a) * b);
}

// Which layer a depth falls in, from the layer tops at that spot.
export function zoneAt(tops, depth, order = LAYERS) {
  let z = null;
  order.forEach((n) => { if (tops[n] && depth >= tops[n]) z = n; });
  return z;
}

// The same in words, honest about the map: every layer the depth could be in once the map's miss is allowed for (the 9 in 10 miss in
// West Virginia, where the Marcellus is thinner than the typical miss),
// and "or deeper" where the next layer down is not mapped at this spot.
export function zoneText(tops, depth, d) {
  const order = layersOf(d), miss = (n) => (d.miss ? d.miss[n][d.sea ? 1 : 0] : 50), known = order.filter((n) => tops[n]);
  if (!known.length) return "No layer map here";
  const can = [];
  if (depth < tops[known[0]] + miss(known[0])) can.push("above the " + known[0]);
  known.forEach((n, i) => {
    const next = known[i + 1], from = tops[n] - miss(n), to = next ? tops[next] + miss(next) : Infinity;
    if (depth < from || depth >= to) return;
    const gap = order.indexOf(n) + 1 < order.length && order[order.indexOf(n) + 1] !== next && !(next && depth >= tops[next] - miss(next));
    can.push(n + (gap ? " or a layer under it" : ""));
  });
  const t = can.length > 1 ? can.slice(0, -1).join(", ") + " or " + can[can.length - 1] : can[0];
  return t[0].toUpperCase() + t.slice(1) + (can.length > 1 ? " (within map error)" : "");
}

const wellAt = (d, i) => { const w = d.wells; return { x1: w[i] / 100, y1: w[i + 1] / 100, x2: w[i + 2] / 100, y2: w[i + 3] / 100, tvd: w[i + 4] * 10, month: w[i + 5], oil: w[i + 6] / 10, api: w[i + 7], gas: d.per > 8 ? w[i + 8] / 10 : 0 }; };
const per = (d) => d.per || 8;

// Most common direction of wells near a point, degrees from north. The slice is drawn across it.
export function wellDirection(d, x, y, reach = 4) {
  let s = 0, c = 0;
  for (let i = 0; i < d.wells.length; i += per(d)) {
    const w = wellAt(d, i);
    if (Math.hypot((w.x1 + w.x2) / 2 - x, (w.y1 + w.y2) / 2 - y) > reach) continue;
    const a = 2 * Math.atan2(w.x2 - w.x1, w.y2 - w.y1); s += Math.sin(a); c += Math.cos(a);
  }
  return s === 0 && c === 0 ? 160 : ((Math.atan2(s, c) * 90 / Math.PI) + 180) % 180;
}

// p: lat, lon, half (miles either side). Returns distances in feet from the middle, west to east.
export function slice(d, { lat, lon, half = 1.5 }) {
  const [mx, my] = miles(d, lat, lon), x = mx - d.origin[0], y = my - d.origin[1], dir = wellDirection(d, x, y);
  let a = (dir + 90) * Math.PI / 180, ux = Math.sin(a), uy = Math.cos(a);
  if (ux < 0) { ux = -ux; uy = -uy; }
  const wells = [];
  for (let i = 0; i < d.wells.length; i += per(d)) {
    const w = wellAt(d, i), s1 = (w.x1 - x) * ux + (w.y1 - y) * uy, s2 = (w.x2 - x) * ux + (w.y2 - y) * uy, n1 = -(w.x1 - x) * uy + (w.y1 - y) * ux, n2 = -(w.x2 - x) * uy + (w.y2 - y) * ux;
    if (n1 * n2 > 0) continue; // the well does not cross the line
    const s = s1 + (s2 - s1) * (n1 / (n1 - n2 || 1e-9));
    if (Math.abs(s) <= half) wells.push({ at: s * 5280, tvd: w.tvd, month: w.month, oil: w.oil, api: w.api, gas: w.gas });
  }
  const line = [];
  for (let k = 0; k <= 24; k++) { const s = -half + 2 * half * k / 24, t = {}; layersOf(d).forEach((n) => { t[n] = layerDepth(d, n, x + s * ux, y + s * uy); }); line.push({ at: s * 5280, tops: t }); }
  const end = (s) => latLon(d, x + s * ux + d.origin[0], y + s * uy + d.origin[1]);
  return { wells: wells.sort((p, q) => p.at - q.at), line, direction: dir, ends: [end(-half), end(half)] };
}

// Straight-line distances from a planned well to the wells around it, in feet.
export function neighbours(wells, at, tvd, reach = 1500) {
  return wells.map((w) => ({ ...w, gap: Math.hypot(w.at - at, w.tvd - tvd) })).filter((w) => w.gap <= reach).sort((a, b) => a.gap - b.gap);
}
export const monthLabel = (m) => String(2010 + Math.floor(m / 12)) + "-" + String((m % 12 + 12) % 12 + 1).padStart(2, "0");
// The state's well number, and the address of that well's scanned logs. Leading zeros matter: Andrews County is 003.
const api8 = (n) => String(n).padStart(8, "0");
export const apiLabel = (n, st = "TX") => (st === "WV" ? "47-" : "42-") + api8(n).slice(0, 3) + "-" + api8(n).slice(3);
export const logUrl = (n, st = "TX") => (st === "WV" ? "https://www.wvgs.wvnet.edu/pipeline/?txtsearchapi=47" : "https://rrcsearch3.neubus.com/search-profile?profileId=15&search_fields-api_ft=") + api8(n);

// Wells with scanned logs around a point, nearest first. g: public/logs-*.json, three numbers per well (x, y, number).
export function logsNear(g, lat, lon, reach = 3) {
  const [mx, my] = miles(g, lat, lon), x = mx - g.origin[0], y = my - g.origin[1], out = [];
  for (let i = 0; i < g.wells.length; i += 3) { const m = Math.hypot(g.wells[i] / 100 - x, g.wells[i + 1] / 100 - y); if (m <= reach) out.push({ api: g.wells[i + 2], miles: m }); }
  return out.sort((a, b) => a.miles - b.miles);
}
