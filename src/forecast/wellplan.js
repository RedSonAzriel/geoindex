// Well planning maths: volume in place, output forecast on a rock-quality mesh, site needs and sample size.
// docs/well-algorithm.md explains every equation, its source and the test results. No DOM, no dependencies.
//
// The forecast was fitted to 4,113 Midland Basin horizontals and is only valid there (public/midland.json).

// ---------- volume in place ----------
// Porosity left after burial: phi = phi0 * exp(-c * z), z in km. It describes normal burial of clean sand or mud
// only. Midland rock is far tighter than this predicts, so measured porosity always wins when there is any.
export const COMPACTION = { sand: { phi0: 0.49, c: 0.27 }, shale: { phi0: 0.63, c: 0.57 } };
export function compactionPorosity(sandShare, depth_m) {
  const z = depth_m / 1000, p = (r) => r.phi0 * Math.exp(-r.c * z);
  return sandShare * p(COMPACTION.sand) + (1 - sandShare) * p(COMPACTION.shale);
}

// Resistivity of salty water, ohm-m, from dissolved salt (ppm, treated as NaCl) and temperature (deg F).
export function waterResistivity(ppm, tempF) {
  const at75 = 0.0123 + 3647.5 / Math.pow(ppm, 0.955);
  return at75 * (75 + 6.77) / (tempF + 6.77);
}

// Archie water saturation from a deep resistivity log. Reads too wet in shaly rock.
export function archieSw(rt, phi, rw, a = 1, m = 2, n = 2) {
  return Math.min(1, Math.pow(a * rw / (Math.pow(phi, m) * rt), 1 / n));
}

// Oil in place, stock-tank barrels. 7,758 is barrels per acre-foot.
export function oilInPlace({ acres, net_ft, phi, sw, bo }) { return 7758 * acres * net_ft * phi * (1 - sw) / bo; }

// Gas in place, standard cubic feet. bg in reservoir ft3 per standard ft3.
export function gasInPlace({ acres, net_ft, phi, sw, bg }) { return 43560 * acres * net_ft * phi * (1 - sw) / bg; }

// Range for oil in place when each input is known only to plus or minus err (fractions of the value; phi and sw in
// porosity and saturation units). Errors are treated as independent and triangular.
export function oilInPlaceRange(v, err, rng, trials = 4000) {
  const tri = () => rng() + rng() - 1, out = [];
  const lim = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  for (let i = 0; i < trials; i++) {
    out.push(oilInPlace({
      acres: v.acres * (1 + tri() * err.acres), net_ft: v.net_ft * (1 + tri() * err.net_ft),
      phi: lim(v.phi + tri() * err.phi, 0.005, 0.45), sw: lim(v.sw + tri() * err.sw, 0.02, 0.98), bo: v.bo * (1 + tri() * err.bo)
    }));
  }
  out.sort((a, b) => a - b);
  const q = (p) => out[Math.round(p * (trials - 1))];
  return { low: q(0.1), mid: q(0.5), high: q(0.9) };
}

// ---------- the mesh and forecast ----------
const COS = Math.cos(32 * Math.PI / 180);
export const toMiles = (lat, lon) => [lon * COS * 69.17, lat * 69.0];
export const toLatLon = (x, y) => [y / 69.0, x / (COS * 69.17)];

// Solves K s = c for a symmetric positive matrix (Cholesky).
function solve(K, c) {
  const n = c.length, L = K.map((r) => r.slice()), s = c.slice();
  for (let j = 0; j < n; j++) {
    for (let k = 0; k < j; k++) L[j][j] -= L[j][k] * L[j][k];
    L[j][j] = Math.sqrt(L[j][j]);
    for (let i = j + 1; i < n; i++) {
      for (let k = 0; k < j; k++) L[i][j] -= L[i][k] * L[j][k];
      L[i][j] /= L[j][j];
    }
  }
  for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) s[i] -= L[i][k] * s[k]; s[i] /= L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) s[i] -= L[k][i] * s[k]; s[i] /= L[i][i]; }
  return s;
}

// Rock quality at a point: kriging of what the completion terms leave unexplained at the k nearest wells.
export function rockAt(m, lat, lon, tvd_ft, k = 60) {
  const [x, y] = toMiles(lat, lon), z = tvd_ft / m.zs;
  const near = m.wells.map((w) => [Math.hypot(w[0] - x, w[1] - y, w[2] / m.zs - z), w]).sort((a, b) => a[0] - b[0]).slice(0, k);
  const cov = (d) => m.sill * Math.exp(-d / m.ell);
  const K = near.map((a, i) => near.map((b, j) => cov(Math.hypot(a[1][0] - b[1][0], a[1][1] - b[1][1], (a[1][2] - b[1][2]) / m.zs)) + (i === j ? m.nug : 0)));
  const c = near.map((a) => cov(a[0])), s = solve(K, c);
  return {
    value: s.reduce((t, v, i) => t + v * near[i][1][3], 0),
    variance: m.sill + m.nug - s.reduce((t, v, i) => t + v * c[i], 0),
    wellsWithin3mi: m.wells.reduce((t, w) => t + (Math.hypot(w[0] - x, w[1] - y) <= 3 && Math.abs(w[2] - tvd_ft) <= 1000 ? 1 : 0), 0)
  };
}

// First-12-month oil for one planned well. sand in lb/ft and water in bbl/ft of lateral.
// low and high hold 80% of tested wells. Returns null where there are too few wells to say anything.
export function forecast(m, p, minWells = 8) {
  const rock = rockAt(m, p.lat, p.lon, p.tvd_ft);
  if (rock.wellsWithin3mi < minWells) return null;
  const d = (p.tvd_ft - 8800) / 1000;
  const X = [Math.log(p.length_ft / 10000), Math.log(p.sand / 1800), Math.log(p.water / 42), d, d * d, Math.log1p(p.parents || 0), Math.log1p(p.codev || 0), 0];
  const ln = m.b0 + X.reduce((t, v, i) => t + (v - m.mu[i]) / m.sd[i] * m.b[i], 0) + rock.value;
  const sd = Math.sqrt(rock.variance) * m.inflate, base = Math.exp(ln) * p.length_ft;
  return { ln, expected: base * m.k200, low: base * Math.exp(-1.2816 * sd), high: base * Math.exp(1.2816 * sd), rock: rock.value, wells: rock.wellsWithin3mi };
}

// Cumulative oil after 24, 36 and 60 months as a multiple of the first 12, from Midland wells.
export const LATER = [
  { months: 24, mid: 1.386, low: 1.25, high: 1.54 }, { months: 36, mid: 1.626, low: 1.40, high: 1.88 }, { months: 60, mid: 1.922, low: 1.56, high: 2.32 }
];

// Arps hyperbolic decline: monthly rate and total after t months.
export const arpsRate = (qi, b, di, t) => qi / Math.pow(1 + b * di * t, 1 / b);
export const arpsCum = (qi, b, di, t) => qi / (di * (1 - b)) * (1 - Math.pow(1 + b * di * t, 1 - 1 / b));

// ---------- how many wells ----------
// Wells needed for a group average to land within `target`, when single-well errors have log spread `sigma` and any
// two wells share a fraction `rho` of their error. Returns Infinity when shared error alone is already too big.
export function wellsNeeded(sigma, target, z = 1.6449, rho = 0) {
  const cv2 = Math.exp(sigma * sigma) - 1, room = Math.pow(target / z, 2) - rho * cv2;
  return room <= 0 ? Infinity : Math.ceil(cv2 * (1 - rho) / room);
}

// ---------- site needs ----------
export const API6A = [2000, 3000, 5000, 10000, 15000, 20000]; // psi working pressure classes
// Highest pressure the closed-in tree could see if the well filled with gas (0.1 psi/ft), and the next class up.
// Screening only: the fracturing tree is a separate item, sized by the planned pumping pressure.
export function treeClass(tvd_ft, gradient_psi_ft, pumping_psi) {
  const pick = (p) => API6A.find((r) => r >= p) || null;
  const surface = Math.max(0, gradient_psi_ft - 0.1) * tvd_ft;
  return { surface_psi: surface, production: pick(surface), fracturing: pumping_psi ? pick(pumping_psi) : null };
}

// Sand and water from recent practice: q is [P10, P25, P50, P75, P90] of wells since 2023.
export function siteNeeds(needs, length_ft) {
  const r = (q, f) => ({ low: q[0] * length_ft * f, mid: q[2] * length_ft * f, high: q[4] * length_ft * f });
  return { sand_tons: r(needs.sand, 1 / 2000), water_bbl: r(needs.water, 1) };
}
