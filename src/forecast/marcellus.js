// Marcellus and Utica gas wells in Pennsylvania, West Virginia and Ohio: finds the wells around a point and forecasts first-year gas from them.
// Data: public/marcellus.json and public/utica.json, built by tools/us/playout.py from Pennsylvania, West Virginia and Ohio state records.
// The method and its settings are tested by tools/us/lookback.mjs. No DOM, no dependencies.
export const STATES = { 37: "PA", 47: "WV", 34: "OH" };
export const NOW = 204; // January 2027, counted in months from January 2010
const K = 20, REACH = 15, OLD = 7;
// Yearly gain given to older neighbours. Ohio Utica wells have not improved per foot since 2020, so theirs is zero.
export const TREND = { marcellus: { foot: 0.05, well: 0.08 }, utica: { foot: 0, well: 0.08 } };
// How far actual first-year gas fell from the forecast in the look-back test: one well in ten came in below the
// first number times the forecast, one in ten above the second.
export const SPREAD = { marcellus: { foot: [0.75, 1.55], well: [0.55, 2.1] }, utica: { foot: [0.6, 1.45], well: [0.65, 1.6] } };

export function read(d) {
  const w = [];
  for (let i = 0; i < d.wells.length; i += d.per) {
    const [x, y, st, api, f, gas, len, dep, thk, op] = d.wells.slice(i, i + d.per);
    w.push({ x: x / 100, y: y / 100, st: STATES[st], api, first: f ? f - 1000 : null, gas, len: len * 10, depth: dep * 10, thick: thk * 5, op: d.ops[op] });
  }
  return w;
}
export const toXY = (d, lat, lon) => [lon * d.cx - d.origin[0], lat * 69 - d.origin[1]];
export const toLL = (d, x, y) => [(y + d.origin[1]) / 69, (x + d.origin[0]) / d.cx];

export function nearest(wells, x, y, k, keep = () => true) {
  return wells.filter(keep).map((w) => ({ ...w, miles: Math.hypot(w.x - x, w.y - y) })).sort((a, b) => a.miles - b.miles).slice(0, k);
}

// First-year gas in million cubic feet. Uses gas per foot where lateral lengths are public (West Virginia, Ohio), and gas
// per well where they are not (Pennsylvania). asOf limits the wells to those with a full year on record by then.
export function forecast(wells, x, y, { length = 10000, asOf = NOW, play = "marcellus" } = {}) {
  const ok = (w) => w.gas > 0 && w.first !== null && w.first + 12 <= asOf;
  const all = nearest(wells, x, y, K, ok);
  if (all.length < K || all[4].miles > REACH) return null;
  const way = all.filter((w) => w.len >= 2000).length >= 15 ? "foot" : "well";
  const near = way === "foot" ? nearest(wells, x, y, K, (w) => ok(w) && w.len >= 2000) : all;
  let a = 0, b = 0;
  near.forEach((w) => { const v = Math.log(way === "foot" ? w.gas / w.len : w.gas) + TREND[play][way] * Math.min(OLD, (asOf - w.first) / 12), q = 1 / (w.miles + 1); a += q * v; b += q; });
  const gas = Math.exp(a / b) * (way === "foot" ? length : 1);
  return { way, gas, low: gas * SPREAD[play][way][0], high: gas * SPREAD[play][way][1], near };
}

// Distance-weighted average of a field from the nearest wells that have it, or null when none is close.
export function local(wells, x, y, field, reach = 10) {
  const n = nearest(wells, x, y, 8, (w) => w[field] > 0).filter((w) => w.miles <= reach);
  if (n.length < 3) return null;
  let a = 0, b = 0; n.forEach((w) => { const q = 1 / (w.miles + 0.5) ** 2; a += q * w[field]; b += q; });
  return { value: a / b, states: [...new Set(n.map((w) => w.st))] };
}
export const apiLabel = (w) => { const c = { PA: "37", WV: "47", OH: "34" }[w.st], a = String(w.api).padStart(8, "0"); return c + "-" + a.slice(0, 3) + "-" + a.slice(3); };
// West Virginia is the only one of the three states with a direct page for each well, including its scanned logs.
export const wellUrl = (w) => w.st === "WV" ? "https://www.wvgs.wvnet.edu/pipeline/?txtsearchapi=47" + String(w.api).padStart(8, "0") : null;
