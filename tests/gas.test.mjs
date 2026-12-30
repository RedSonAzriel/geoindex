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

// Reduced pressure, reduced temperature and z from GasCompressibility-py (Eric Kim, MIT), a separate implementation of the same equation.
const OTHER = [[0.738703, 1.588798, 0.941131], [2.954812, 1.730739, 0.87609], [5.909624, 1.929456, 0.969976], [10.341842, 2.15656, 1.166963], [14.77406, 2.440442, 1.346749], [1.507643, 1.535184, 0.870606], [4.522929, 1.694086, 0.870538], [7.538215, 1.879472, 1.021674], [12.061144, 2.14431, 1.241415], [15.07643, 1.879472, 1.408729], [0.77786, 1.355757, 0.891857], [3.111439, 1.476878, 0.760154], [6.222877, 1.646448, 0.914578], [10.890035, 1.840241, 1.182731], [15.557193, 2.082483, 1.408256], [1.521953, 1.619151, 0.893523], [4.56586, 1.786745, 0.900773], [7.609766, 1.982271, 1.039516], [12.175626, 2.261593, 1.245798], [15.219532, 1.982271, 1.402816], [0.801768, 1.570729, 0.933687], [3.207071, 1.711056, 0.867068], [6.414142, 1.907513, 0.982484], [11.224749, 2.132035, 1.204261], [16.035356, 2.412688, 1.399605], [1.640299, 1.588813, 0.878117], [4.920898, 1.753266, 0.898849], [8.201497, 1.945128, 1.059182], [13.122394, 2.219218, 1.286995], [16.402993, 1.945128, 1.469932], [0.848068, 1.513764, 0.920212], [3.392274, 1.649001, 0.843065], [6.784547, 1.838333, 0.983167], [11.872957, 2.054713, 1.23313], [16.961368, 2.325187, 1.446418], [1.620252, 1.647645, 0.89516], [4.860755, 1.818188, 0.915717], [8.101259, 2.017155, 1.063483], [12.962014, 2.301394, 1.278098], [16.202517, 2.017155, 1.448382]];
test("z matches a separate implementation at 40 points", () => { for (const [p, t, z] of OTHER) assert.ok(Math.abs(zFactor(p, t) - z) < 2e-5, p + " " + t); });
