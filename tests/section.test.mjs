import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as S from "../src/forecast/section.js";
const d = JSON.parse(readFileSync(new URL("../public/midland-section.json", import.meta.url)));

test("section data is complete and in range", () => {
  assert.equal(d.wells.length / 8, 27436);
  for (const n of S.LAYERS) assert.equal(d.layers[n].length, d.nx * d.ny);
  for (let i = 0; i < d.wells.length; i += 8) assert.ok(d.wells[i + 4] >= 550 && d.wells[i + 4] <= 1250, "depth of well " + i / 8), assert.ok(String(d.wells[i + 7]).length <= 8);
});
test("layers sit in order down the hole", () => {
  for (const [lat, lon] of [[32.05, -101.95], [31.9, -102.1], [31.5, -101.6]]) for (const p of S.slice(d, { lat, lon }).line) {
    const t = S.LAYERS.map((n) => p.tops[n]).filter(Boolean);
    assert.deepEqual(t, [...t].sort((a, b) => a - b));
  }
});
test("a well is found where it was put, measured across the line", () => {
  const t = { ...d, wells: [] }, [x, y] = [100, 60];
  // three north-south wells 0.25 mile apart, and one that stops short of the line
  for (const k of [0, 1, 2]) t.wells.push((x + k * 0.25) * 100, (y - 1) * 100, (x + k * 0.25) * 100, (y + 1) * 100, 900, 100, 120, 32900001);
  t.wells.push(x * 100, (y + 1) * 100, x * 100, (y + 2) * 100, 900, 100, 0, 32900002);
  const c = Math.cos(32 * Math.PI / 180) * 69.17, r = S.slice(t, { lat: (y + d.origin[1]) / 69, lon: (x + d.origin[0]) / c, half: 1 });
  assert.equal(r.wells.length, 3);
  r.wells.forEach((w, i) => assert.ok(Math.abs(w.at - i * 1320) < 15, String(w.at)));
  assert.equal(r.wells[0].oil, 12);
  const n = S.neighbours(r.wells, 0, 9300);
  assert.ok(Math.abs(n[0].gap - 300) < 2 && n.length === 2);
});
test("zones, months and empty places", () => {
  assert.equal(S.zoneAt({ Dean: 8800, Wolfcamp: 9000 }, 9100), "Wolfcamp");
  assert.equal(S.zoneAt({ Dean: 8800, Wolfcamp: 9000 }, 5000), null);
  assert.equal(S.monthLabel(0), "2010-01"); assert.equal(S.monthLabel(-1), "2009-12"); assert.equal(S.monthLabel(-12), "2009-01");
  const r = S.slice(d, { lat: 0, lon: 0 }); assert.equal(r.wells.length, 0); assert.equal(r.line[0].tops.Wolfcamp, null);
});
test("well numbers keep their leading zeros in labels and log links", () => {
  assert.equal(S.apiLabel(348682), "42-003-48682"); assert.ok(S.logUrl(348682).endsWith("=00348682")); assert.ok(S.logUrl(31737349).endsWith("=31737349"));
});
