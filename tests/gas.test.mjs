import test from "node:test";
import assert from "node:assert/strict";
import { zFactor, gasVolumeFactor, atDepth, bgTable, pseudoCritical } from "../src/forecast/gas.js";
import { simulate } from "../src/forecast/montecarlo.js";
import { defaultsFor, gasDepth } from "../src/forecast/assumptions.js";
import { BASINS } from "../src/data/basins.js";

test("z solves its own equation, is 1 at low pressure, and refuses what the equation does not cover", () => {
  assert.ok(Math.abs(zFactor(3, 1.5) - 0.7761) < 1e-3);
  assert.ok(Math.abs(zFactor(0.01, 2) - 1) < 1e-3);
  assert.equal(zFactor(31, 2), null); assert.equal(zFactor(2, 0.95), null);
  for (let t = 1.05; t <= 3; t += 0.15) for (let p = 0.2; p <= 30; p += 0.7) { const z = zFactor(p, t); assert.ok(z > 0.2 && z < 3.5, p + " " + t + " " + z); }
});
test("sour gas lowers the critical point, and hydrogen sulphide moves pressure less than temperature", () => {
  const a = pseudoCritical(0.8), b = pseudoCritical(0.8, 0.2, 0.05); assert.ok(b.t < a.t && b.p < a.p && b.p / a.p < b.t / a.t);
});
test("Bg falls with depth, and the quick table matches the full sum", () => {
  const v = [500, 1000, 2000, 4000, 7000].map((d) => atDepth(d).bg); assert.deepEqual(v, v.slice().sort((x, y) => y - x));
  const t = bgTable(500, 6000); for (const d of [500, 777, 2345, 5999]) assert.ok(Math.abs(t(d) / atDepth(d).bg - 1) < 0.01, d);
  assert.ok(Math.abs(gasVolumeFactor({ psia: 14.696, tempF: 60 }).bg - 1) < 0.01);
});
test("every basin's depth range gives a gas forecast, and deeper gas means more of it", () => {
  const run = (depth_m, area) => simulate({ fluid: "gas", basin_area_km2: area, trials: 1500, seed: 3, inputs: { ...defaultsFor("Rift"), recovery: defaultsFor("Rift").recovery_gas, depth_m, bgAt: bgTable(depth_m.min, depth_m.max) } });
  for (const b of BASINS) assert.ok(run(gasDepth(b), b.area_km2).p50 > 0, b.id);
  const at = (d) => run({ kind: "tri", min: d - 100, mode: d, max: d + 100 }, 1e4).p50; assert.ok(at(4000) > at(1500) && at(1500) > at(600));
});
