import test from "node:test";
import assert from "node:assert/strict";
import { checkSensor, health, readGauges, exampleGauges } from "../src/lib/gauges.js";
import { parseTable } from "../src/lib/decline.js";
const N = 200, wave = Array.from({ length: N }, (_, k) => 250 - k * 0.1 + Math.sin(k * 1.7)), on = Array(N).fill(true);

test("a healthy sensor raises nothing, even with a real step and a shut-in", () => {
  assert.deepEqual(checkSensor(wave, on), []); assert.deepEqual(checkSensor(wave.map((v, k) => k > 100 ? v - 60 : v), on), []);
  const off = on.map((_, k) => k < 80 || k > 90); assert.deepEqual(checkSensor(wave.map((v, k) => off[k] ? v : 0), off), []);
});
test("dead, stuck, missing, impossible and jumping readings are found where they are", () => {
  const f = (g) => checkSensor(wave.map(g), on).map((e) => [e.kind, e.from, e.to]);
  assert.deepEqual(f((v, k) => k >= 150 ? 0 : v), [["dead", 150, 199]]); assert.deepEqual(f((v, k) => k >= 60 && k < 70 ? 241.5 : v), [["stuck", 60, 69]]);
  assert.deepEqual(f((v, k) => k >= 60 && k < 70 ? null : v), [["gone", 60, 69]]); assert.deepEqual(f((v, k) => k === 50 ? -4 : v), [["impossible", 50, 50]]); assert.deepEqual(f((v, k) => k === 50 ? 400 : v), [["jump", 50, 50]]);
});
test("a failure is dated from its start, across days the well was off", () => {
  const run = on.map((_, k) => !(k >= 170 && k < 180)), v = wave.map((x, k) => k >= 150 ? 0 : x), f = checkSensor(v, run); assert.deepEqual([health(v, f, run).state, health(v, f, run).since], ["failed", 150]);
  assert.equal(health(wave, [], on).state, "ok");
});
test("produced volumes may be zero and may swing", () => { assert.deepEqual(checkSensor(wave.map((v, k) => k % 30 === 7 ? 0 : k % 41 === 0 ? 900 : v), on, { volume: true }), []); });
test("without running hours, zeros are not called faults", () => { assert.deepEqual(checkSensor(wave.map((v, k) => k > 150 ? 0 : v)).map((e) => e.kind).filter((k) => k === "dead"), []); });
test("the example file and a file of several wells", () => {
  const g = readGauges(parseTable(exampleGauges())); assert.equal(g.wells.length, 1); const [a, b, c] = g.wells[0].sensors; assert.equal(a.health.state, "failed"); assert.equal(g.wells[0].dates[a.health.since], "2025-11-27"); assert.deepEqual(b.found.map((f) => f.kind), ["stuck"]); assert.deepEqual(c.found.map((f) => f.kind), ["jump"]);
  const rows = ["date,well,hrs,press"]; for (const w of ["A", "B"]) for (let k = 0; k < 60; k++) rows.push("2025-01-01," + w + ",24," + (w === "B" && k > 40 ? 0 : (100 + Math.sin(k)).toFixed(3))); const h = readGauges(parseTable(rows.join("\n"))); assert.deepEqual(h.wells.map((w) => w.sensors[0].health.state), ["ok", "failed"]);
});
