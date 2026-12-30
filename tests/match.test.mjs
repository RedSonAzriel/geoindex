import test from "node:test";
import assert from "node:assert/strict";
import { forecastBasin, matchRule } from "../src/forecast/match.js";
import { defaultsFor, chanceFor } from "../src/forecast/assumptions.js";
import { BASINS } from "../src/data/basins.js";

const run = (b, fluid, want) => {
  const d = defaultsFor(b.type), gas = fluid === "gas";
  return forecastBasin({ fluid, basin_area_km2: b.area_km2, chance: chanceFor(b.status), trials: 4000, seed: 12345,
    inputs: { ...d, recovery: gas ? d.recovery_gas : d.recovery_oil, fvf: gas ? d.bg : d.bo } }, b.est, gas ? b.estimated_gas_tcf : b.estimated_oil_mmbo, want);
};
const by = (id) => BASINS.find((b) => b.id === id);

test("every basin with a published recoverable figure opens on it, with risk applied once", () => {
  let n = 0;
  for (const b of BASINS) for (const [fluid, v] of [["oil", b.estimated_oil_mmbo], ["gas", b.estimated_gas_tcf]]) {
    if (!["undiscovered", "contingent"].includes(b.est) || !(v && v.p50 > 0)) continue;
    const r = run(b, fluid, null); n++;
    assert.ok(r.backed && r.matched && Math.abs(r.p50 / v.p50 - 1) < 1e-6, b.id + " " + fluid);
    assert.equal(r.cos, 1); assert.equal(r.risked_mean, r.mean);
  }
  assert.ok(n > 60, String(n));
});
test("gas in place and unsourced ranges are never matched, and never count as backed", () => {
  assert.equal(matchRule("in_place", { p50: 5 }), null);
  assert.equal(matchRule("none", { p50: null }), null);
  for (const b of BASINS) if (["in_place", "screening", "none"].includes(b.est)) { const r = run(b, "gas", null); assert.equal(r.matched, false); assert.ok(r.cos < 1); assert.equal(r.ratio, null); assert.equal(r.backed, false); assert.equal(run(b, "gas", true).matched, false); }
});
test("a bad mismatch is flagged whether or not the forecast is matched", () => {
  const on = run(by("lamu"), "oil", null), off = run(by("lamu"), "oil", false);
  assert.ok(on.far && off.far && on.ratio > 20 && Math.abs(on.ratio / off.ratio - 1) < 1e-6);
  assert.ok(off.cos < 1);
  assert.equal(run(by("sirte"), "oil", null).far, false);
});
