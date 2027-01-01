// Tests every forecasting method on the ontology and writes src/data/ontologyScores.json. Run after any data change:
//   node tools/ontology/score.mjs
// A method replaces the simple rule only if its hidden-study error is lower in at least 9 of 10 resamples of the basins.
import { readFileSync, writeFileSync } from "node:fs";
import { BASINS } from "../../src/data/basins.js";
import { build, counts } from "../../src/model/ontology.js";
import * as L from "../../src/model/learn.js";
import { makeRng } from "../../src/forecast/montecarlo.js";

export const NEED = 0.9;
export function score() {
  const flares = JSON.parse(readFileSync(new URL("../../public/flares.json", import.meta.url))).sites, g = build({ flares }), all = L.table(g, BASINS), rows = all.filter((r) => r.y !== null), rand = makeRng(2027), r2 = (x) => Math.round(x * 1000) / 1000;
  const errors = Object.fromEntries(Object.entries(L.METHODS).map(([k, m]) => [k, L.hidden(rows, m.learn)]));
  const wins = (a, b) => { let w = 0; for (let k = 0; k < 4000; k++) { let s = 0; for (let i = 0; i < rows.length; i++) { const j = Math.floor(rand() * rows.length); s += a[j] ** 2 - b[j] ** 2; } if (s < 0) w++; } return w / 4000; };
  const methods = Object.keys(L.METHODS).map((k) => ({ id: k, label: L.METHODS[k].label, error: r2(L.rmse(errors[k])), factor: r2(L.factor(errors[k])), beatsRule: k === "type" ? null : r2(wins(errors[k], errors.type)) }));
  const ready = methods.filter((m) => m.beatsRule !== null && m.beatsRule >= NEED).sort((a, b) => a.error - b.error), use = ready.length ? ready[0].id : "type";
  const linksHelp = r2(wins(errors.linked, errors.rock));
  // Do the links carry information, or would any links do? Give each basin another basin's links and score again.
  const links = Object.keys(L.INPUTS).filter((k) => L.INPUTS[k].set === "links"), RUNS = 200; let asGood = 0;
  for (let k = 0; k < RUNS; k++) { const ord = L.shuffle(rows.map((_, i) => i), rand), mixed = rows.map((r, i) => ({ ...r, x: { ...r.x, ...Object.fromEntries(links.map((q) => [q, rows[ord[i]].x[q]])) } })); if (L.rmse(L.hidden(mixed, L.METHODS.linked.learn)) <= L.rmse(errors.linked)) asGood++; }
  const keys = Object.keys(L.INPUTS), correlations = keys.map((k) => { const c = L.correlation(rows.map((r) => r.x[k]), rows.map((r) => r.y), rand); return { id: k, label: L.INPUTS[k].label, set: L.INPUTS[k].set, r: r2(c.r), p: r2(c.p), holds: c.p * keys.length < 0.05 }; }).sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
  // The range: how far the chosen method missed on hidden studies, 1 in 10 each way. cover: how often that range, built without a study, held it.
  const e = errors[use], lo = -L.quantile(e, 0.9), hi = -L.quantile(e, 0.1); let inside = 0;
  rows.forEach((r, i) => { const rest = e.filter((_, j) => rows[j].study !== r.study); if (e[i] <= L.quantile(rest, 0.9) && e[i] >= L.quantile(rest, 0.1)) inside++; });
  const f = L.METHODS[use].learn(rows), sig = (x) => +x.toPrecision(2);
  const forecasts = all.filter((r) => r.y === null && BASINS.find((b) => b.id === r.id).est === "none").map((r) => { const m = f(r); return { id: r.id, low: sig(Math.exp(m + lo)), mid: sig(Math.exp(m)), high: sig(Math.exp(m + hi)), alike: L.alike(rows, r).map((o) => o.row.id) }; });
  return { basins: rows.length, studies: new Set(rows.map((r) => r.study)).size, objects: g.nodes.size, links: g.links.length, counts: counts(g), need: NEED, use, methods, linksHelp, shuffled: { asGood, runs: RUNS }, cover: r2(inside / rows.length), correlations, forecasts };
}
if (process.argv[1] && import.meta.url.endsWith("score.mjs") && process.argv[1].endsWith("score.mjs")) {
  const s = score(); writeFileSync(new URL("../../src/data/ontologyScores.json", import.meta.url), JSON.stringify({ made: new Date().toISOString().slice(0, 10), ...s }, null, 1) + "\n");
  console.log(s.basins, "basins,", s.studies, "studies. Using:", s.use, "cover", s.cover, "links beat rock", s.linksHelp, "shuffled", s.shuffled); console.table(s.methods); console.table(s.correlations); console.log(s.forecasts.slice(0, 4), s.forecasts.length);
}
