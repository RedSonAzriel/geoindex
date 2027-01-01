// Correlation and forecasting on the ontology. Inputs are read by walking links, so a new record or link type reaches every method.
// docs/ontology.md has the method, the test and its limits. tools/ontology/score.mjs runs it and writes src/data/ontologyScores.json.
import { radiusKm } from "./ontology.js";

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
export const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y), i = q * (s.length - 1), k = Math.floor(i); return s[k] + (s[Math.min(k + 1, s.length - 1)] - s[k]) * (i - k); };
const STAGES = ["Frontier", "Exploration", "Appraisal", "Development", "Production"];

// What is known about a basin. rock: its own facts. links: what the ontology joins to it.
export const INPUTS = {
  area: { set: "rock", label: "Area of the basin" }, depth: { set: "rock", label: "Average depth" }, stage: { set: "rock", label: "Stage, from frontier to producing" },
  margin: { set: "rock", label: "Is a passive margin" }, rift: { set: "rock", label: "Is a rift" }, craton: { set: "rock", label: "Sits inside a continent" },
  ports: { set: "links", label: "Ports nearby" }, pipelines: { set: "links", label: "Pipelines nearby" }, flares: { set: "links", label: "Gas flares inside it" }, work: { set: "links", label: "Projects and upcoming work" },
  rounds: { set: "links", label: "Licensing rounds" }, kin: { set: "links", label: "Producing basins that share a play" }
};
export function inputsOf(g, b) {
  const id = "basin:" + b.id, out = g.out.get(id) || [], back = g.back.get(id) || [], near = (layer) => out.filter((l) => l.rel === "near" && g.nodes.get(l.to).layer === layer).length, n = (rel) => back.filter((l) => l.rel === rel).length;
  const kin = new Set(); out.filter((l) => l.rel === "has_play").forEach((l) => g.back.get(l.to).forEach((o) => { const s = g.nodes.get(o.from); if (o.from !== id && s.facts[0][1] === "Production") kin.add(o.from); }));
  return { area: Math.log(b.area_km2), depth: (b.depth_m[0] + b.depth_m[1]) / 2000, stage: STAGES.indexOf(b.status), margin: +/Passive/.test(b.type), rift: +/Rift/.test(b.type), craton: +/Intra/.test(b.type),
    ports: Math.log1p(near("ports")), pipelines: Math.log1p(near("pipelines")), flares: Math.log1p(n("burns_in")), work: Math.log1p(n("project_in")), rounds: n("offers"), kin: Math.log1p(kin.size) };
}
// Oil and gas together, in million barrels of oil equivalent (6,000 cubic feet of gas to a barrel), middle case.
export const boe = (b) => b.estimated_oil_mmbo.p50 + b.estimated_gas_tcf.p50 * 1000 / 6;
export const assessed = (b) => b.est === "undiscovered" && b.estimated_oil_mmbo.p50 !== null && boe(b) > 0;
export function table(g, basins) { return basins.map((b) => ({ id: b.id, name: b.name, type: b.type, study: b.source, x: inputsOf(g, b), y: assessed(b) ? Math.log(boe(b)) : null })); }

// Straight-line fit with a pull towards zero, on inputs put on one scale. Returns a function that predicts a row.
function ridge(rows, keys, pull) {
  const mu = keys.map((k) => mean(rows.map((r) => r.x[k]))), sd = keys.map((k, i) => Math.sqrt(mean(rows.map((r) => (r.x[k] - mu[i]) ** 2))) || 1), z = (r) => keys.map((k, i) => (r.x[k] - mu[i]) / sd[i]), my = mean(rows.map((r) => r.y));
  const X = rows.map(z), p = keys.length, A = keys.map((_, i) => keys.map((_, j) => X.reduce((s, r) => s + r[i] * r[j], 0) + (i === j ? pull : 0))), v = keys.map((_, i) => X.reduce((s, r, k) => s + r[i] * (rows[k].y - my), 0));
  for (let i = 0; i < p; i++) for (let k = i + 1; k < p; k++) { const f = A[k][i] / A[i][i]; for (let j = i; j < p; j++) A[k][j] -= f * A[i][j]; v[k] -= f * v[i]; }
  const w = new Array(p).fill(0); for (let i = p - 1; i >= 0; i--) { let s = v[i]; for (let j = i + 1; j < p; j++) s -= A[i][j] * w[j]; w[i] = s / A[i][i]; }
  return (r) => my + z(r).reduce((s, q, i) => s + q * w[i], 0);
}
const PULLS = [1, 3, 10, 30, 100], studies = (rows) => [...new Set(rows.map((r) => r.study))];
function tuned(rows, keys) {
  let best = null;
  for (const pull of PULLS) { let e = 0; for (const s of studies(rows)) { const f = ridge(rows.filter((r) => r.study !== s), keys, pull); rows.filter((r) => r.study === s).forEach((r) => { e += (f(r) - r.y) ** 2; }); } if (!best || e < best[0]) best = [e, pull]; }
  return ridge(rows, keys, best[1]);
}
const keysOf = (...sets) => Object.keys(INPUTS).filter((k) => sets.includes(INPUTS[k].set));
// How alike two basins are: distance over every input, each on one scale.
export function alike(rows, r, k = 5) {
  const keys = Object.keys(INPUTS), all = rows.concat(r), sd = keys.map((q) => { const m = mean(all.map((a) => a.x[q])); return Math.sqrt(mean(all.map((a) => (a.x[q] - m) ** 2))) || 1; });
  return rows.filter((o) => o.id !== r.id).map((o) => ({ row: o, far: Math.sqrt(keys.reduce((s, q, i) => s + ((o.x[q] - r.x[q]) / sd[i]) ** 2, 0)) })).sort((a, b) => a.far - b.far).slice(0, k);
}
// Each method learns from rows and returns a predictor. "type" is the simple rule every other method has to beat.
export const METHODS = {
  type: { label: "Typical for its basin type", learn: (rows) => (r) => { const s = rows.filter((o) => o.type === r.type); return quantile((s.length > 2 ? s : rows).map((o) => o.y), 0.5); } },
  rock: { label: "Facts about the basin alone", learn: (rows) => tuned(rows, keysOf("rock")) },
  linked: { label: "Facts and linked records", learn: (rows) => tuned(rows, keysOf("rock", "links")) },
  similar: { label: "Average of the five most alike", learn: (rows) => (r) => mean(alike(rows, r).map((o) => o.row.y)) }
};
// Hides one whole study at a time, so a basin is never predicted from others in the same USGS report.
export function hidden(rows, learn) { const out = new Map(); for (const s of studies(rows)) { const f = learn(rows.filter((r) => r.study !== s)); rows.filter((r) => r.study === s).forEach((r) => out.set(r.id, f(r) - r.y)); } return rows.map((r) => out.get(r.id)); }
export const rmse = (e) => Math.sqrt(mean(e.map((x) => x * x)));
export const factor = (e) => Math.exp(quantile(e.map(Math.abs), 0.5)); // half the basins land within this many times the published figure

// Rank correlation, and the chance of one at least as strong when the volumes are shuffled.
const ranks = (a) => { const s = [...a].sort((x, y) => x - y); return a.map((v) => (s.indexOf(v) + s.lastIndexOf(v)) / 2); };
function pearson(x, y) { const mx = mean(x), my = mean(y), a = x.reduce((s, q) => s + (q - mx) ** 2, 0) * y.reduce((s, q) => s + (q - my) ** 2, 0); return a ? x.reduce((s, q, i) => s + (q - mx) * (y[i] - my), 0) / Math.sqrt(a) : 0; }
export function correlation(a, b, rand, runs = 5000) { const x = ranks(a), y = ranks(b), r = pearson(x, y); let n = 0; for (let k = 0; k < runs; k++) { const z = shuffle(y, rand); if (Math.abs(pearson(x, z)) >= Math.abs(r) - 1e-12) n++; } return { r, p: (n + 1) / (runs + 1) }; }
export function shuffle(a, rand) { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; }
