import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { BASINS } from "../src/data/basins.js";
import { EST, inCountry } from "../src/data/estimates.js";
import { INFRA, readinessScore } from "../src/data/infrastructure.js";

const cfg = createRequire(import.meta.url)("../server/feeds.config.js");
const provinces = JSON.parse(readFileSync(new URL("../public/provinces.geojson", import.meta.url)));

test("basin ids and names are unique", () => {
  assert.equal(new Set(BASINS.map((b) => b.id)).size, BASINS.length);
  assert.equal(new Set(BASINS.map((b) => b.name)).size, BASINS.length);
});

test("every range is ordered, and blank only when marked as having no estimate", () => {
  for (const b of BASINS) {
    assert.ok(EST[b.est], b.id + " has an unknown est");
    for (const r of [b.estimated_oil_mmbo, b.estimated_gas_tcf]) {
      if (b.est === "none") assert.deepEqual(r, { p90: null, p50: null, p10: null }, b.id);
      else assert.ok(r.p90 <= r.p50 && r.p50 <= r.p10, b.id + " range is out of order");
    }
    if (b.est === "undiscovered") assert.match(b.source, /USGS/, b.id);
    assert.ok(b.depth_m[0] < b.depth_m[1] && b.area_km2 > 0, b.id);
  }
});

test("basins sit in Africa and point at a real USGS province", () => {
  const codes = new Set(provinces.features.map((f) => f.properties.code));
  for (const b of BASINS) {
    assert.ok(b.lat > -37 && b.lat < 38 && b.lng > -26 && b.lng < 64, b.id);
    assert.ok(codes.has(b.prov), b.id + " province " + b.prov);
  }
});

test("USGS sums match the totals printed in the fact sheets", () => {
  const get = (id) => BASINS.find((b) => b.id === id);
  assert.equal(get("nile_delta").estimated_oil_mmbo.p50, 1406);
  assert.equal(get("nile_delta").estimated_gas_tcf.p50, 202.4);
  assert.equal(get("chad_termit").estimated_gas_tcf.p50, 13.1);
  assert.equal(get("msgbc").estimated_oil_mmbo.p10, 26079);
});

test("a cross-border basin shows up under each of its countries", () => {
  const albertine = BASINS.find((b) => b.id === "albertine_ug");
  assert.ok(inCountry(albertine, "Uganda") && inCountry(albertine, "DR Congo") && !inCountry(albertine, "Kenya"));
});

test("infrastructure has valid coordinates and scores stay within 0 to 100", () => {
  for (const [layer, list] of Object.entries(INFRA)) for (const it of list) for (const [lat, lng] of it.pos ? [it.pos] : it.pts) {
    assert.ok(lat > -36 && lat < 39 && lng > -19 && lng < 60, layer + ": " + it.name);
  }
  for (const b of BASINS) { const s = readinessScore(b.lat, b.lng).score; assert.ok(s >= 0 && s <= 100, b.id); }
});

test("every news tag belongs to a basin", () => {
  for (const [, tag] of cfg.basinKeywords) assert.ok(BASINS.some((b) => b.name.startsWith(tag)), tag);
});
