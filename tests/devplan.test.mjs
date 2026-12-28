import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as D from "../src/forecast/devplan.js";
import { lokichar, midland } from "../src/forecast/scenarios.js";
import { LOKICHAR as L } from "../src/data/lokicharPlan.js";

const read = (f) => JSON.parse(readFileSync(new URL("../public/" + f, import.meta.url)));
const sum = (a) => a.reduce((x, y) => x + y, 0);
const near = (a, b, pct) => assert.ok(Math.abs(a / b - 1) < pct / 100, a + " vs " + b);
const area = { lat: 32.05, lon: -101.95, radius: 5, tvd_ft: 8800, length_ft: 10000, sand: 2000, water: 46, codev: 4, spacing_ft: 880, perYear: 12, firstYear: 2027, maxWells: 60 };

test("a well curve reaches its volume, for every kind of decline", () => {
  for (const b of [0, 0.5, 1, 1.3]) near(D.wellCurve({ volume: 500, life: 360, b, di: 0.05 })(360), 500, 0.001);
});

test("groups add up to the same oil as the wells drilled one by one", () => {
  const cum = D.wellCurve({ volume: 100, life: 12, b: 0.845, di: 0.206 });
  const c = D.schedule({ perYear: [[2027, 12], [2028, 6]], firstYear: 2027 }).map((x) => ({ ...x, cum }));
  near(sum(c.map((x) => x.wells)), 18, 0.001);
  near(sum(D.simulate({ cohorts: c, months: 60 }).total), sum(c.map((x) => x.wells * cum(60 - x.start))), 0.001);
});

test("a plant limit holds and delays oil without losing it", () => {
  const cum = D.wellCurve({ volume: 100, life: 60, b: 0, di: 0.1 }), c = [{ group: "a", start: 0, wells: 10, factor: 1, cum }];
  const free = D.simulate({ cohorts: c, months: 600 }).total, held = D.simulate({ cohorts: c, months: 600, cap: () => 40 }).total;
  assert.ok(Math.max(...held) <= 40.001 && Math.max(...free) > 80);
  near(sum(held), sum(free), 0.1);
});

test("drilling the best spots first leaves the average well unchanged", () => {
  const c = D.schedule({ perYear: [[2027, 30], [2028, 10]], firstYear: 2027, quality: 0.6 });
  near(sum(c.map((x) => x.wells * x.factor)), 40, 0.001);
  assert.ok(c[0].factor > c.at(-1).factor);
});

test("room for wells counts what is already drilled", () => {
  const r = D.wellRoom({ acres: 640, spacing_ft: 880, length_ft: 5280, drilled_ft: 10560 });
  assert.deepEqual([r.fits, r.left], [6, 4]);
  assert.equal(D.wellRoom({ acres: 640, spacing_ft: 880, length_ft: 5280, drilled_ft: 1e6 }).left, 0);
  assert.deepEqual(D.paceToSchedule(2027, 12, 30), [[2027, 12], [2028, 12], [2029, 6]]);
});

test("Lokichar well counts match the plan: 905 new wells, 910 with the reused ones, 395.9 million barrels", () => {
  near(sum(L.fields.flatMap((f) => f.wells.map((w) => w[1]))), 905, 0.001);
  near(sum(L.fields.map((f) => f.reused)), 5, 0.001);
  near(sum(L.fields.map((f) => f.oil[1])), 395.9, 0.05);
  near(sum(Object.values(lokichar({}).wellsByYear)), 905, 0.001);
});

test("unchanged, the planner follows the field plan's own output", () => {
  const y = D.yearly(lokichar({}).total).map((v) => v / 1e6);
  for (let t = 2027; t <= 2040; t++) near(y[t - 2026], L.planOutput[t], 14);
  near(sum(y.slice(0, 15)), sum(Object.values(L.planOutput)), 2);
  near(sum(y), L.planToLicenceEnd, 5);
});

test("a late, slow or small Lokichar phase 2 gives less oil by the end of the licence", () => {
  const t = (o) => sum(lokichar(o).total), plan = t({});
  assert.ok(t({ slip: 3 }) < plan && t({ pace: 0.5 }) < plan && t({ size: 0 }) < plan && t({ cap2: 30000 }) < plan && t({ size: 2 }) > plan);
});

test("Midland: drilling adds oil, room limits wells, and thin data gives no forecast", () => {
  const m = read("midland.json"), d = read("midland-wells.json"), r = midland(m, d, area, 2036);
  assert.equal(r.wells, 60);
  assert.ok(r.first12 > 60000 && r.first12 < 300000);
  assert.ok(sum(r.planned) > 0 && r.existing.every((v) => v >= 0));
  near(sum(r.planned.slice(12, 24)) + 1, midland(m, d, { ...area, maxWells: 12 }, 2036).planned.slice(12, 24).reduce((a, b) => a + b, 1), 1);
  assert.ok(midland(m, d, { ...area, maxWells: 5000 }, 2036).wells === r.room.left);
  assert.equal(midland(m, d, { ...area, lat: 29, lon: -98 }, 2036).first12, null);
});

test("Midland: existing wells carry on from their latest rate and only fall", () => {
  const r = midland(read("midland.json"), read("midland-wells.json"), area, 2036), now = sum(r.area.wells.map((w) => w.rate));
  near(r.existing[6], now, 15);
  assert.ok(r.existing[30] < r.existing[12] && r.existing[60] < r.existing[30]);
});
