import test from "node:test";
import assert from "node:assert/strict";
import { holeVolume, BBL, FT3, lengthUnit, sizeUnit, calipers } from "../src/lib/holevolume.js";
const near = (a, b, t = 1e-4) => assert.ok(Math.abs(a / b - 1) < t, a + " vs " + b);
const flat = (d, len, n = 101) => ({ depth: Array.from({ length: n }, (_, i) => i * len / (n - 1)), cal: Array(n).fill(d) });

test("hole, annulus and washout match the hand-worked cylinders", () => {
  const a = holeVolume({ ...flat(12.25, 1000), depthM: 0.3048, calM: 0.0254, bit: 12.25, casing: 9.625 });
  near(a.hole, 23.1763); near(a.hole * FT3, 818.464); near(a.hole * BBL, 145.775); near(a.annulus * BBL, 55.781); assert.ok(Math.abs(a.extra) < 1e-9);
  const w = holeVolume({ ...flat(254, 100), depthM: 1, calM: 0.001, bit: 8.5 }); near(w.extra, 1.4061); near(w.volumePct, 0.3841, 1e-3); near(w.meanDiameter, 10); assert.equal(w.washedShare, 1);
});
test("gaps are left out and reported, and a reading narrower than the casing never subtracts", () => {
  const f = flat(10, 100, 11); f.cal[5] = NaN; const r = holeVolume({ ...f, depthM: 1, calM: 0.0254, bit: 8.5, casing: 7 }); near(r.missing, 20); near(r.length, 80);
  const t = holeVolume({ ...flat(8, 10), depthM: 1, calM: 0.0254, bit: 8.5, casing: 9.625 }); assert.equal(t.annulus, 0); near(t.tight, 10);
  assert.equal(holeVolume({ depth: [1, 2], cal: [null, null], depthM: 1, calM: 1, bit: 8 }), null);
});
test("a chosen range uses part steps, works on a log that runs upwards, and splits add up", () => {
  const depth = [0, 7, 11, 20], cal = [8, 9, 12, 10], o = { depthM: 1, calM: 0.0254, bit: 8 }, all = holeVolume({ depth, cal, ...o }).hole;
  near(holeVolume({ depth: depth.slice().reverse(), cal: cal.slice().reverse(), ...o }).hole, all, 1e-12);
  near(holeVolume({ depth, cal, ...o, to: 9.3 }).hole + holeVolume({ depth, cal, ...o, from: 9.3 }).hole, all, 1e-12);
});
test("units and curve names", () => {
  assert.equal(lengthUnit("FT"), 0.3048); assert.equal(lengthUnit("M"), 1); assert.equal(lengthUnit(""), null); assert.equal(sizeUnit("IN"), 0.0254); assert.equal(sizeUnit("MM"), 0.001); assert.equal(sizeUnit("api"), null);
  assert.deepEqual(calipers([{ name: "GR" }, { name: "CALI" }, { name: "HCAL" }, { name: "DCAL" }]).map((c) => c.name), ["CALI", "HCAL"]);
});
