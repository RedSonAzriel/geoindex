import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as W from "../src/forecast/wellplan.js";
import { makeRng } from "../src/forecast/montecarlo.js";

const m = JSON.parse(readFileSync(new URL("../public/midland.json", import.meta.url)));
const near = (a, b, pct) => assert.ok(Math.abs(a / b - 1) < pct / 100, a + " vs " + b);

test("oil in place matches a published DOE worked example", () => {
  near(W.oilInPlace({ acres: 180, net_ft: 290, phi: 0.047, sw: 0.43, bo: 1.42 }), 7.63e6, 0.5);
});

test("brine resistivity matches the value used in a published Spraberry study", () => {
  near(W.waterResistivity(143780, 140), 0.0323, 6);
});

test("porosity falls with depth, and saltier water reads as more oil on the same log", () => {
  assert.ok(W.compactionPorosity(1, 1000) > W.compactionPorosity(1, 3000));
  assert.ok(W.archieSw(30, 0.09, W.waterResistivity(170000, 150)) < W.archieSw(30, 0.09, W.waterResistivity(50000, 150)));
});

test("the browser forecast equals the fitted model", () => {
  for (const c of m.check) {
    const f = W.forecast(m, { lat: c.lat, lon: c.lon, tvd_ft: c.tvd, length_ft: c.len, sand: c.sand, water: c.water, parents: c.parents, codev: c.codev }, 0);
    assert.ok(Math.abs(f.ln - c.ln) < 0.01, f.ln + " vs " + c.ln);
  }
});

test("no forecast away from the Midland wells", () => {
  assert.equal(W.forecast(m, { lat: 2.25, lon: 35.76, tvd_ft: 8800, length_ft: 10000, sand: 2000, water: 45 }), null);
});

test("sample size: fewer wells for a looser target, impossible when errors are shared", () => {
  assert.ok(W.wellsNeeded(0.347, 0.05) > 130 && W.wellsNeeded(0.347, 0.05) < 145);
  assert.ok(W.wellsNeeded(0.347, 0.1) < 40);
  assert.equal(W.wellsNeeded(0.347, 0.05, 1.6449, 0.01), Infinity);
});

test("a small porosity error already breaks 5% on volume in place", () => {
  const v = { acres: 640, net_ft: 290, phi: 0.047, sw: 0.43, bo: 1.42 };
  const r = W.oilInPlaceRange(v, { acres: 0, net_ft: 0, phi: 0.01, sw: 0, bo: 0 }, makeRng(1));
  assert.ok(r.high / r.mid > 1.1 && r.low / r.mid < 0.9);
});

test("tree class steps up to the next rating", () => {
  assert.equal(W.treeClass(8800, 0.6).production, 5000);
  assert.equal(W.treeClass(9000, 0.7).production, 10000);
});
