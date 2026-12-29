import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { BASINS } from "../src/data/basins.js";
import { EST, inCountry } from "../src/data/estimates.js";
import { WELLS_KENYA } from "../src/data/wellsKenya.js";
import { STATUS_ORDER, STATUS_CLR, STATUS_TEXT } from "../src/data/status.js";
import { PRODUCTION } from "../src/data/production.js";
import { CHANCE_BY_STATUS } from "../src/forecast/assumptions.js";
import { FIELD_NOTES } from "../src/data/fieldNotes.js";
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
      const blank = r.p50 === null && (b.est === "contingent" && r === b.estimated_gas_tcf || (b.est === "in_place" || b.est === "undiscovered") && r === b.estimated_oil_mmbo && b.estimated_gas_tcf.p50); // figure covers only the other fluid
      if (b.est === "none" || blank) assert.deepEqual(r, { p90: null, p50: null, p10: null }, b.id);
      else if (r.p90 === null || r.p10 === null) assert.ok(r.p90 === null && r.p10 === null && r.p50 > 0 && b.source_url && /No published low or high/.test(b.notes), b.id + " single figure needs a source and a note");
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

test("Kenya basin well counts match the well table", () => {
  const n = (name) => WELLS_KENYA.filter((w) => w.basin === name).length;
  const kenya = BASINS.filter((b) => b.country === "Kenya");
  assert.equal(kenya.length, 4);
  for (const b of kenya) assert.equal(b.wells_drilled, n(b.name), b.id);
  assert.equal(n("Lokichar Basin"), 42); // 41 in the field plan's inventory, plus Loperot-1 (1992)
  assert.equal(new Set(WELLS_KENYA.map((w) => w.name)).size, WELLS_KENYA.length);
});

test("planned routes earn no readiness points and unfinished ones earn half", () => {
  const known = ["Operating", "Idle", "Commissioning", "Partly operating", "Partly built", "Planned", "Proposed"];
  for (const key of ["pipelines", "power", "roads"]) for (const it of INFRA[key]) assert.ok(known.includes(it.status), it.name + ": " + it.status);
  const lok = BASINS.find((b) => b.id === "lokichar");
  const parts = Object.fromEntries(readinessScore(lok.lat, lok.lng).parts.map((p) => [p.key, p]));
  assert.match(parts.pipelines.planned.name, /Lokichar to Lamu/);
  assert.doesNotMatch(parts.pipelines.name, /Lamu/);
  assert.ok(parts.roads.pts <= 8); // the road past the fields is only partly built
});

test("no basin still shows an untraced range", () => {
  assert.deepEqual(BASINS.filter((b) => b.est === "screening").map((b) => b.id), []);
});

test("newer USGS sums match the printed totals", () => {
  const get = (id) => BASINS.find((b) => b.id === id);
  assert.equal(get("karoo").estimated_gas_tcf.p50, 23.6); // 8,977 + 14,617 Bcf
  assert.equal(get("moz_chan").estimated_gas_tcf.p50, 19.2); // 1,040 + 18,191 Bcf
});

test("every status is known everywhere, including the database rule", () => {
  const sql = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"), rules = [...sql.matchAll(/CHECK \(status IN \(([^)]*)\)\)/g)].map((m) => m[1].replace(/'/g, "").split(", "));
  assert.equal(rules.length, 2);
  for (const r of rules) assert.deepEqual(r, STATUS_ORDER);
  for (const s of STATUS_ORDER) assert.ok(STATUS_CLR[s] && STATUS_TEXT[s] && CHANCE_BY_STATUS[s], s);
  assert.equal(new Set(Object.values(STATUS_CLR)).size, STATUS_ORDER.length);
  for (const b of BASINS) assert.ok(STATUS_ORDER.includes(b.status), b.id);
});

test("a basin counts as producing only with a dated source, and the other way round", () => {
  assert.deepEqual(BASINS.filter((b) => b.status === "Production").map((b) => b.id).sort(), Object.keys(PRODUCTION).sort());
  for (const [id, p] of Object.entries(PRODUCTION)) assert.ok(p.kind && p.text && p.source && /^https:/.test(p.url) && /^20\d\d(-\d\d)?$/.test(p.asOf), id);
});

test("field notes have unique ids and point at real basins where one is named", () => {
  assert.equal(new Set(FIELD_NOTES.map((n) => n.id)).size, FIELD_NOTES.length);
  assert.ok(FIELD_NOTES.some((n) => n.id === "fn-lokichar-first-oil" && BASINS.some((b) => b.name === n.basin)));
});

test("text is never drawn in greys too dark to read on the dark background", async () => {
  const { readFileSync, readdirSync } = await import("node:fs"), dir = new URL("../src/", import.meta.url);
  for (const f of readdirSync(dir, { recursive: true }).filter((x) => /\.jsx?$|mobile\.css$/.test(x)))
    assert.ok(!/(?:[^-\w]color|fillStyle) ?[:=] ?"?#(?:475569|293548|64748b|334155|3d4f6a)/.test(readFileSync(new URL(f.replaceAll("\\", "/"), dir), "utf8")), f);
});

test("the 2026 USGS figures add up to the totals the fact sheet prints", () => {
  const sum = (ids, key, c) => ids.reduce((a, id) => a + BASINS.find((b) => b.id === id)[key][c], 0), now = ["ghadames", "illizi", "hamra", "murzuq", "kufra"];
  assert.deepEqual(["p90", "p50", "p10"].map((c) => sum(now, "estimated_oil_mmbo", c)), [177, 389, 810]);
  assert.deepEqual(["p90", "p50", "p10"].map((c) => Math.round(sum(now, "estimated_gas_tcf", c) * 1000)), [3556, 5295, 7919]);
});

test("basins that USGS counts inside another basin carry no figures of their own", () => {
  for (const id of ["dahomey", "keta"]) { const b = BASINS.find((x) => x.id === id); assert.equal(b.est, "none"); assert.match(b.notes, /inside the Gulf of Guinea figure/); }
});

test("the 2019 to 2026 USGS updates add up to each fact sheet's printed totals", () => {
  const sum = (ids, key, k = 1) => ["p90", "p50", "p10"].map((c) => Math.round(ids.reduce((a, id) => a + BASINS.find((b) => b.id === id)[key][c], 0) * k));
  const oil = "estimated_oil_mmbo", gas = "estimated_gas_tcf", algeria = ["grand_erg", "oued_mya", "melrhir"], libya = ["sirte", "pelagian"];
  assert.deepEqual(sum(algeria, oil), [143, 326, 801]); assert.deepEqual(sum(algeria, gas, 1000), [2896, 6217, 13572]);
  assert.deepEqual(sum(libya, oil), [8445, 15554, 27027]); assert.deepEqual(sum(libya, gas, 1000), [49916, 101625 - 13413, 185070 - 35626]); // printed total less the shared Silurian gas
  assert.deepEqual(sum(["niger_delta"], oil), [5655, 10757, 19308]); assert.deepEqual(sum(["niger_delta"], gas, 1000), [42506, 83067, 151464]);
  assert.deepEqual(sum(["morocco_off"], gas, 1000), [4952, 16825, 50363]);
});
