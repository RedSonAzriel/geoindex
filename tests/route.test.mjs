import { test } from "node:test";
import assert from "node:assert/strict";
import { readUrl, toUrl, PATHS, basinPath } from "../src/route.js";

const read = (u) => readUrl(new URL(u, "https://x.test"));

test("every page and filter survives the trip through the address bar", () => {
  for (const page of Object.keys(PATHS)) assert.equal(read(toUrl({ page })).page, page);
  const s = { page: "lib", basin: "sirte", q: "gas & oil", country: "Côte d'Ivoire", status: "Frontier" };
  assert.deepEqual(read(toUrl(s)), s);
  assert.equal(basinPath("niger_delta"), "/map?basin=niger_delta");
});

test("filters stay out of pages that do not use them, and unknown pages fall back to the dashboard", () => {
  assert.equal(toUrl({ page: "rounds", q: "x", country: "Kenya", basin: "lamu" }), "/rounds?basin=lamu");
  assert.equal(read("/nope").page, "dash");
  assert.equal(read("/map/").page, "map");
});

test("a country page keeps its own address", () => {
  assert.equal(read("/country/kenya/").land, "kenya");
  assert.equal(toUrl({ page: "countries", land: "cote-d-ivoire" }), "/country/cote-d-ivoire");
  assert.equal(toUrl({ page: "countries", land: null }), "/countries");
});
