import test from "node:test";
import assert from "node:assert/strict";
import { dropSpeed, sizeSeparator, chord, check, liquidSpeed, EXAMPLE } from "../src/lib/separator.js";
const near = (a, b, t) => assert.ok(Math.abs(a / b - 1) < t, a + " vs " + b);
const three = { ...EXAMPLE, gas: 5, oil: 5000, water: 3000, psia: 100, tempF: 90, api: 30, sg: 0.6, oilCp: 10, tOil: 10, tWater: 10, micronGas: 100 };

test("the textbook vertical example: about a 22 inch minimum for gas, and the shortcut formula agrees", () => {
  const r = sizeSeparator(EXAMPLE, "vertical"); near(r.minD, 21.8, 0.02); near(r.z, 0.84, 0.02); near(r.rhoG, 3.71, 0.02);
  const T = 519.67, d = Math.sqrt(5040 * T * r.z * 10 / 1000 * Math.sqrt(r.rhoG / (r.rhoO - r.rhoG) * r.drop.cd / 140)); near(r.minD, d, 0.005);
  assert.ok(r.pick && r.pick.d >= 24 && r.pick.slim >= 3 && r.pick.slim <= 4);
});
test("the drop falls at the speed where its drag equation balances", () => {
  const p = { rhoL: 51.5, rhoG: 3.71, micron: 140, cp: 0.013 }, { v, cd } = dropSpeed(p), re = 0.0049 * p.rhoG * p.micron * v / p.cp; near(cd, 24 / re + 3 / Math.sqrt(re) + 0.34, 1e-6); near(cd, 0.851, 0.01);
});
test("three phases: the usual settling shortcuts, and a cap on the diameter lying down", () => {
  const r = sizeSeparator(three, "vertical"), dSG = 1.07 - 141.5 / 161.5; near(r.need[1][1], Math.sqrt(6690 * 5000 * 10 / (dSG * 500 ** 2)), 0.01); near(r.need[2][1], Math.sqrt(6690 * 3000 / (dSG * 200 ** 2)), 0.01);
  const h = sizeSeparator(three, "horizontal"); assert.ok(h.maxD < Infinity && h.pick && h.pick.d <= h.maxD); assert.ok(h.rows.filter((x) => x.d > h.maxD).every((x) => !x.good));
  near(h.rows.find((x) => x.d === 84).L, 4 / 3 * 1.4298 * 80000 / 84 ** 2, 0.002);
});
test("circle geometry", () => { near(chord(0.5), 0.5, 1e-9); const h = chord(0.2), a = Math.acos(1 - 2 * h); near((a - Math.sin(2 * a) / 2) / Math.PI, 0.2, 1e-9); });
test("more gas needs a wider upright vessel, and gas alone can set the length lying down", () => {
  const a = sizeSeparator(EXAMPLE, "vertical").minD, b = sizeSeparator({ ...EXAMPLE, gas: 40 }, "vertical").minD; near(b / a, 2, 1e-6);
  assert.ok(sizeSeparator({ ...EXAMPLE, gas: 150 }, "horizontal").rows.find((x) => x.d === 24).by === "gas");
});
test("nonsense is refused", () => {
  assert.ok(check({ ...EXAMPLE, oil: -1 }).length && check({ ...EXAMPLE, psia: 0 }).length); assert.match(check({ ...three, api: 5, waterSG: 1.02 }).join(), /heavy/); assert.match(check({ ...EXAMPLE, tempF: -200 }).join(), /gas equation/); near(liquidSpeed(0.2, 500, 10), 8.9e-3, 1e-6);
});
