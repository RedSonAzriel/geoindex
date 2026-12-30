import test from "node:test";
import assert from "node:assert/strict";
import { CHECKED, freshness } from "../src/data/fresh.js";
import { START } from "../src/data/start.js";
import { PATHS } from "../src/route.js";
import { nearestHydro } from "../src/data/flares.js";
const T = Date.parse("2027-01-10T12:00:00Z");
test("old information warns, fresh does not", () => {
  assert.deepEqual(freshness("leads", T, "2027-01-10"), { days: 0, old: false, text: "Checked today." }); assert.equal(freshness("leads", T, "2027-01-09").text, "Checked yesterday."); assert.match(freshness("leads", T, "2026-11-01").text, /70|months ago. This may be out of date/); assert.equal(freshness("terms", T, "2026-11-01").old, false);
  for (const [k, c] of Object.entries(CHECKED)) if (c.date) assert.ok(/^\d{4}-\d\d-\d\d$/.test(c.date) && c.days > 0, k);
});
test("every start-here link is a real page", () => { for (const g of START) for (const [id] of g.steps) assert.ok(PATHS[id], id); });
test("the nearest hydropower plant is the nearest one that is big enough", () => {
  const h = nearestHydro([{ id: "a", lat: 0, lng: 0 }], [{ n: "small", c: "X", mw: 5, lat: 0, lng: 0.1 }, { n: "near", c: "X", mw: 50, lat: 0, lng: 1 }, { n: "far", c: "X", mw: 900, lat: 3, lng: 3 }]); assert.deepEqual(h.a, { n: "near", c: "X", mw: 50, km: 111 });
});
