import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../src/forecast/plant.js";

test("pump, compressor and tank sizes match hand sums", () => {
  assert.ok(Math.abs(P.pumpKw(20000, 70) - 20000 * 0.158987 / 86400 * 7e6 / 0.7 / 1000) < 0.01);
  const c = P.compressorKw(10); assert.equal(c.stages, 3); assert.ok(Math.abs(c.ratio ** 3 - 20) < 1e-9); assert.ok(Math.abs(c.kW - 22 * c.ratio * 3 * 10 * 1.1 * 0.7457) < 0.01);
  for (const [q, d] of [[5000, 3], [20000, 3], [100000, 10]]) { const t = P.tanks(q, d); assert.ok(t.n >= 2 && t.n * Math.PI / 4 * t.d ** 2 * 14.6 * 0.85 >= q * d * P.M3); }
});
test("every plant the sliders allow is complete, joined up and clear of itself", () => {
  for (const oil of [1000, 20000, 60000, 100000]) for (const water of [0, 1000, 40000, 100000]) for (const gas of [0, 10, 100]) for (const days of [1, 10]) {
    const p = P.plant({ oil, water, gas, days }), at = JSON.stringify({ oil, water, gas, days }); assert.ok(!p.bad, at + " " + p.bad);
    const ids = p.items.map((i) => i.id); assert.equal(new Set(ids).size, ids.length); p.pipes.forEach((q) => assert.ok(ids.includes(q.from) && ids.includes(q.to)));
    p.items.filter((i) => i.id !== "wells" && i.id !== "control").forEach((i) => assert.ok(p.pipes.some((q) => q.to === i.id), at + " nothing feeds " + i.id));
    const half = (i) => (i.shape === "tank" ? [i.d * 0.5, i.d * 0.5] : i.shape === "pump" ? [i.l / 2, 3] : [(i.l || i.d) / 2, i.d / 2]);
    for (let a = 0; a < p.items.length; a++) for (let b = a + 1; b < p.items.length; b++) { const i = p.items[a], j = p.items[b], h = half(i), k = half(j); assert.ok(Math.abs(i.x - j.x) >= h[0] + k[0] || Math.abs(i.z - j.z) >= h[1] + k[1], at + ": " + i.id + " overlaps " + j.id); }
  }
});
test("no oil means no plant, said plainly", () => { assert.match(P.plant({ oil: 0, water: 0, gas: 0, days: 3 }).bad, /above zero/); });
