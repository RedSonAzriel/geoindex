// Reads rock type from well logs with a Random Forest trained by tools/litho/train.py. Runs in the browser. No DOM.
// Training data: FORCE 2020 (Bormann and others), CC BY 4.0; logs NLOD 2.0. Method, score and limits: docs/rock-type.md.
export const ROCKS = [["Shale", "#6b7280"], ["Sandstone", "#facc15"], ["Shaly sandstone", "#a3a05a"], ["Limestone, chalk or dolomite", "#38bdf8"], ["Marl", "#0f766e"], ["Salt or anhydrite", "#f472b6"], ["Coal", "#e5e7eb"], ["Volcanic ash (tuff)", "#fb923c"]];
export const SURE = 0.5; // below this share of votes the answer is shown as "not sure"
const MISS = -99, OK = { GR: [0, 400], RHOB: [1, 3.3], NPHI: [-0.15, 0.9], DTC: [30, 220], RDEP: [0.02, 5000], PEF: [0.5, 15] };
export const CURVES = Object.keys(OK);
const NAMES = {
  GR: /^(gr|sgr|cgr|hgr|gam(ma)?(ray)?|grgc|ecgr|gr_.*)$/i, RHOB: /^(rhob|rhoz|den|dens|zden|rhom|hrhob|bdcm?|density)$/i, NPHI: /^(nphi|tnph|npor|neut?|cnc|cncf|hnphi|nphi_ls|nphils|neutron)$/i,
  DTC: /^(dtc|dt|dtco|ac|dt24|dt4p|dtcomp|sonic)$/i, RDEP: /^(rdep|rd|rt|lld|ild|at90|rldd?|hdrs|ao90|r90|rlla5|m2r9|reslld|resd|rdeep)$/i, PEF: /^(pef|pefz|pe|pdpe|photo)$/i
};
// Which curve in the log is which. Returns { GR: index, ... }.
export function matchCurves(curves) { const o = {}; CURVES.forEach((k) => { const i = curves.findIndex((c, j) => !Object.values(o).includes(j) && NAMES[k].test(c.name)); if (i >= 0) o[k] = i; }); return o; }
// Neutron in per cent, density in kg/m3 and sonic in us/m are common. Each is put into the units the forest learned.
export function toUnits(k, v, unit) {
  const u = String(unit || "").toLowerCase().replace(/\s/g, ""), good = v.filter((x) => x !== null && isFinite(x) && x > -900).sort((a, b) => a - b), mid = good[good.length >> 1];
  let f = 1; if (k === "NPHI" && (/%|pu|p\.u/.test(u) || mid > 1)) f = 0.01; if (k === "RHOB" && (/kg/.test(u) || mid > 100)) f = 0.001; if (k === "DTC" && (/\/m$|\/m\b/.test(u) || mid > 230)) f = 0.3048;
  return f === 1 ? v : v.map((x) => (x === null ? null : x * f));
}

export function parseForest(buf) {
  const d = new DataView(buf), b = new Uint8Array(buf); if (String.fromCharCode(b[0], b[1], b[2]) !== "RF1") throw new Error("The rock-type model did not load."); let p = 10; const trees = [], nt = d.getUint16(4, true), nc = d.getUint16(8, true);
  const take = (n, size, get) => { const a = Array.from({ length: n }, (_, i) => d[get](p + i * size, true)); p += n * size; return a; };
  for (let t = 0; t < nt; t++) { const n = d.getUint16(p, true), l = d.getUint16(p + 2, true); p += 4; const f = b.slice(p, p + n); p += n; const h = Float32Array.from(take(n, 4, "getFloat32")), a = Uint16Array.from(take(n, 2, "getUint16")), c = Uint16Array.from(take(n, 2, "getUint16")), v = b.slice(p, p + l * nc); p += l * nc; trees.push({ f, h, a, c, v }); }
  return { trees, nc };
}
// depth in metres, ascending. x: { GR: [...], ... } in the forest's units, null for a gap. Rows of 12 numbers, as in train.py.
export function features(depth, x) {
  const n = depth.length, C = {}; CURVES.forEach((k) => { const [lo, hi] = OK[k]; C[k] = Float64Array.from({ length: n }, (_, i) => { const v = x[k] ? x[k][i] : null; return v !== null && v >= lo && v <= hi ? (k === "RDEP" ? Math.log10(v) : v) : NaN; }); });
  const a = new Int32Array(n), b = new Int32Array(n); for (let i = 0, l = 0, r = 0; i < n; i++) { while (depth[l] < depth[i] - 1) l++; while (r < n && depth[r] <= depth[i] + 1) r++; a[i] = l; b[i] = r; }
  const mean = (v) => { const s = new Float64Array(n + 1), c = new Int32Array(n + 1); for (let i = 0; i < n; i++) { const g = isFinite(v[i]); s[i + 1] = s[i] + (g ? v[i] : 0); c[i + 1] = c[i] + (g ? 1 : 0); } return Float64Array.from({ length: n }, (_, i) => { const k = c[b[i]] - c[a[i]]; return k ? (s[b[i]] - s[a[i]]) / k : NaN; }); };
  const gr = [...C.GR].filter(isFinite).sort((p, q) => p - q), at = (q) => (gr.length ? gr[Math.floor(q * (gr.length - 1))] : NaN), lo = at(0.05), hi = at(0.95), m = mean(C.GR), sq = mean(C.GR.map((v) => v * v)), R = mean(C.RHOB), N = mean(C.NPHI), D = mean(C.DTC), out = new Float32Array(n * 12), put = (i, j, v) => { out[i * 12 + j] = isFinite(v) ? v : MISS; };
  for (let i = 0; i < n; i++) { CURVES.forEach((k, j) => put(i, j, C[k][i])); put(i, 6, m[i]); put(i, 7, R[i]); put(i, 8, N[i]); put(i, 9, D[i]); put(i, 10, (C.GR[i] - lo) / Math.max(hi - lo, 1)); put(i, 11, Math.sqrt(Math.max(sq[i] - m[i] * m[i], 0))); }
  return out;
}
// Returns { rock: class or -1 where nothing was logged, sure: share of votes } for each row.
export function classify(forest, X) {
  const n = X.length / 12, rock = new Int8Array(n), sure = new Float32Array(n), s = new Float64Array(forest.nc);
  for (let i = 0; i < n; i++) {
    const o = i * 12; if (X[o] === MISS || (X[o + 1] === MISS && X[o + 2] === MISS && X[o + 3] === MISS)) { rock[i] = -1; continue; } // needs gamma ray and one of density, neutron, sonic
    s.fill(0); for (const t of forest.trees) { let k = 0; while (t.f[k] !== 255) k = X[o + t.f[k]] <= t.h[k] ? t.a[k] : t.c[k]; const q = t.a[k] * forest.nc; for (let c = 0; c < forest.nc; c++) s[c] += t.v[q + c]; }
    let best = 0, sum = 0; for (let c = 0; c < forest.nc; c++) { sum += s[c]; if (s[c] > s[best]) best = c; } rock[i] = best; sure[i] = s[best] / sum;
  }
  return { rock, sure };
}
// Joins rows into beds and drops beds thinner than `least` metres into the bed above, so the drawing is readable.
export function beds(depth, r, least = 0.5) {
  const out = []; for (let i = 0; i < depth.length; i++) { const c = r.rock[i] < 0 ? -1 : r.sure[i] < SURE ? -2 : r.rock[i], z1 = i + 1 < depth.length ? depth[i + 1] : depth[i], l = out[out.length - 1]; if (l && l.c === c) l.to = z1; else out.push({ c, from: depth[i], to: z1 }); }
  const keep = []; out.forEach((b) => { const l = keep[keep.length - 1]; if (l && (b.to - b.from < least || l.c === b.c)) l.to = b.to; else keep.push({ ...b }); }); return keep;
}
