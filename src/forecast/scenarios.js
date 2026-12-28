// The two worked examples of the scenario planner.
import { wellCurve, schedule, simulate, declineExisting, wellRoom, paceToSchedule } from "./devplan.js";
import { forecast, toMiles, toLatLon } from "./wellplan.js";
import { LOKICHAR as L } from "../data/lokicharPlan.js";

const DAYS = 365.25 / 12;

// size: 0 low, 1 middle, 2 high recoverable oil. pace: share of the plan's phase 2 wells per year. slip: years phase 2
// starts late. cap2: phase 2 plant limit, barrels a day.
export function lokichar({ size = 1, pace = 1, slip = 0, cap2 = L.capPhase2 }) {
  const n = (L.endOfLicence - L.firstYear + 1) * 12, k = L.tuned, wellsByYear = {};
  const cohorts = L.fields.flatMap((f) => {
    const drilled = f.wells.reduce((t, w) => t + w[1], 0) + f.reused, per = {};
    // Slower drilling stretches phase 2: each planned year's wells take 1/pace years.
    f.wells.forEach(([y, w]) => {
      if (y < L.phase2) { per[y] = (per[y] || 0) + w; return; }
      const a = L.phase2 + slip + (y - L.phase2) / pace, z = a + 1 / pace;
      for (let q = Math.floor(a); q < z - 1e-9; q++) per[q] = (per[q] || 0) + w * (Math.min(z, q + 1) - Math.max(a, q)) * pace;
    });
    Object.entries(per).forEach(([y, w]) => { wellsByYear[y] = (wellsByYear[y] || 0) + w; });
    if (f.reused) per[2026] += f.reused;
    const cum = wellCurve({ volume: f.oil[size] * 1e6 / (drilled * L.producerShare), life: k.life, b: k.b, di: k.di });
    return schedule({ perYear: Object.entries(per).map(([y, w]) => [+y, w]), firstYear: L.firstYear, delay: k.delay, producerShare: L.producerShare, group: f.id, quality: k.quality })
      // First oil is planned for December 2026.
      .map((c) => ({ ...c, start: Math.max(c.start, 11), cum }));
  });
  const main = (L.phase2 + slip + 1 - L.firstYear) * 12;
  return { ...simulate({ cohorts, months: n, cap: (t) => (t < main ? L.capPhase1 : Math.max(cap2, L.capPhase1)) * DAYS }), wellsByYear };
}

// Unpacks one area of public/midland-wells.json.
export function midlandArea(d, { lat, lon, radius, tvd_ft }) {
  const [x, y] = toMiles(lat, lon), [ox, oy] = d.origin, near = (a, b) => Math.hypot(a + ox - x, b + oy - y) <= radius;
  const last = (d.through[0] - 2015) * 12 + d.through[1] - 1, wells = [];
  d.wells.forEach((w) => { if (near(w[0], w[1])) wells.push({ tvd: w[2] * 50, t0: w[3], rate: w[4], length: w[5] * 50, age: last - w[3] + 1, quarters: w[6].split(" ").map((s) => parseInt(s, 36) * 100) }); });
  let count = 0, layer = 0, drilled_ft = 0; const layerXY = [];
  for (let i = 0; i < d.drilled.length; i += 4) {
    const a = d.drilled[i] / 10, b = d.drilled[i + 1] / 10, same = Math.abs(d.drilled[i + 2] * 50 - tvd_ft) < 400;
    if (same) layerXY.push([a + ox, b + oy]);
    if (near(a, b)) { count++; if (same) { layer++; drilled_ft += d.drilled[i + 3] * 50; } }
  }
  // Yearly history in barrels, 2015 on. The final year stops at the last reported month.
  const history = {};
  wells.forEach((w) => w.quarters.forEach((q, i) => { const yr = 2015 + Math.floor((Math.floor(w.t0 / 3) + i) / 4); history[yr] = (history[yr] || 0) + q; }));
  return { wells, count, layer, drilled_ft, layerXY, history, x, y };
}

// p: lat, lon, radius (miles), tvd_ft, length_ft, sand, water, codev, spacing_ft, perYear, firstYear, maxWells
export function midland(model, d, p, endYear) {
  const a = midlandArea(d, p), curve = { b: d.b, di: d.di };
  // Average the well forecast over seven points so one good spot does not stand for the whole area.
  const spots = [[0, 0]].concat([0, 1, 2, 3, 4, 5].map((i) => [0.7 * p.radius * Math.cos(i * Math.PI / 3), 0.7 * p.radius * Math.sin(i * Math.PI / 3)]));
  const f = spots.map(([dx, dy]) => {
    const [lat, lon] = toLatLon(a.x + dx, a.y + dy), parents = a.layerXY.reduce((t, q) => t + (Math.hypot(q[0] - a.x - dx, q[1] - a.y - dy) <= 1 ? 1 : 0), 0);
    return forecast(model, { ...p, lat, lon, parents });
  }).filter(Boolean);
  const room = wellRoom({ acres: Math.PI * p.radius * p.radius * 640, spacing_ft: p.spacing_ft, length_ft: p.length_ft, drilled_ft: a.drilled_ft });
  if (!f.length) return { area: a, room, first12: null };
  const first12 = f.reduce((t, v) => t + v.expected, 0) / f.length, total = Math.min(room.left, p.maxWells);
  const cum = wellCurve({ volume: first12, life: 12, ...curve }), perYear = paceToSchedule(p.firstYear, p.perYear, total);
  const y0 = d.through[0], months = (endYear - y0 + 1) * 12, skip = d.through[1];
  // Wells under six months old have too little history, so they follow the average new well.
  const seasoned = declineExisting(a.wells.filter((w) => w.age >= 6 && w.rate > 0), curve, months - skip);
  const young = a.wells.filter((w) => w.age < 6);
  const existing = new Array(skip).fill(0).concat(seasoned.map((v, m) => v + young.reduce((t, w) => t + (cum(w.age + m + 1) - cum(w.age + m)) * w.length / p.length_ft, 0)));
  const sim = simulate({ cohorts: schedule({ perYear, firstYear: y0 }).map((c) => ({ ...c, cum })), months, base: existing });
  return { area: a, room, first12, spots: f.length, perYear, wells: perYear.reduce((t, r) => t + r[1], 0), existing, planned: sim.byGroup.new || new Array(months).fill(0), y0 };
}
