import test from "node:test";
import assert from "node:assert/strict";
import { BASINS } from "../src/data/basins.js";
import { buildReport, readReport, reportPath, countriesOf, MAX_BASINS } from "../src/data/report.js";

test("every country has a report with at least one basin and plain-English points", () => {
  for (const country of countriesOf(BASINS)) {
    const r = buildReport(BASINS, { country }, new Date(2026, 11, 30));
    assert.ok(r.basins.length > 0 && r.points.length >= 3, country);
    for (const p of r.points) assert.ok(!/undefined|NaN|null/.test(p) && p.endsWith(".") && !p.endsWith(".."), country + ": " + p);
  }
});
test("totals add only USGS figures, and say when they reach past the border", () => {
  const r = buildReport(BASINS, { country: "Kenya" }), usgs = r.basins.filter((b) => b.est === "undiscovered");
  assert.equal(r.totals.oil, usgs.reduce((t, b) => t + (b.estimated_oil_mmbo.p50 || 0), 0));
  if (r.totals.shared) assert.ok(r.points.some((p) => p.includes("outside Kenya")));
});
test("a report link survives the address bar, and unknown places give nothing", () => {
  for (const w of [{ country: "Côte d'Ivoire" }, { basins: ["lamu", "anza"] }]) assert.deepEqual(readReport(new URL(reportPath(w), "https://x.y").search), w);
  assert.equal(buildReport(BASINS, { country: "Atlantis" }), null);
  assert.equal(buildReport(BASINS, readReport("")), null);
  assert.equal(readReport("?basins=" + BASINS.slice(0, 20).map((b) => b.id).join(",")).basins.length, MAX_BASINS);
});
