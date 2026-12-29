// Look-back test of the gas forecasts: stand at January of a year, use only wells with a full year on record by then,
// and forecast the wells that started afterwards. Run: node tools/us/lookback.mjs
import { readFileSync } from "node:fs";
import * as M from "../../src/forecast/marcellus.js";
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
// [January of, years of new wells]. Ohio's quarterly file starts in 2020, so the Utica test starts later.
const TESTS = { marcellus: [[2019, 2], [2021, 2], [2023, 2]], utica: [[2022, 1], [2023, 1], [2024, 2]] };
for (const play of Object.keys(TESTS)) {
  const wells = M.read(JSON.parse(readFileSync(new URL("../../public/" + play + ".json", import.meta.url)))), all = { foot: [], well: [] };
  for (const [year, span] of TESTS[play]) {
    const asOf = (year - 2010) * 12, old = wells.filter((w) => w.first !== null && w.first + 12 <= asOf), r = { foot: [], well: [] }; let none = 0;
    for (const w of wells) {
      if (!(w.gas > 0) || w.first < asOf || w.first >= asOf + 12 * span) continue;
      const f = M.forecast(old, w.x, w.y, { length: w.len, asOf, play });
      if (!f) { none++; continue; }
      if (f.way === "foot" && w.len < 2000) continue; // no public length to forecast with
      r[f.way].push([f.gas, w.gas]);
    }
    for (const k of ["foot", "well"]) report(play + " " + year + " per " + k, r[k]), all[k].push(...r[k]);
    console.log("  no forecast, too few wells near: " + none);
  }
  for (const k of ["foot", "well"]) report("ALL " + play + " per " + k, all[k]);
}
function report(name, a) {
  if (!a.length) return;
  const e = a.map(([p, o]) => Math.abs(p / o - 1)), s = a.map(([p, o]) => o / p), P = a.reduce((t, v) => t + v[0], 0), O = a.reduce((t, v) => t + v[1], 0);
  console.log(name + ": " + a.length + " wells, typical miss " + Math.round(q(e, 0.5) * 100) + "%, total " + (P / O).toFixed(2) + ", actual/forecast 10% " + q(s, 0.1).toFixed(2) + ", middle " + q(s, 0.5).toFixed(2) + ", 90% " + q(s, 0.9).toFixed(2));
}
