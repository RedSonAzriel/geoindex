import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BASINS } from "../src/data/basins.js";
import { buildTour, tourCountries } from "../src/data/tour.js";
import { countriesOf } from "../src/data/report.js";
import { PATHS, readUrl, toUrl } from "../src/route.js";

const now = new Date("2026-12-31T12:00:00Z"), flares = JSON.parse(readFileSync(new URL("../public/flares.json", import.meta.url))).sites;

test("every country has a tour of real pages, with nothing left unfilled", () => {
  for (const c of countriesOf(BASINS)) for (const f of [flares, null]) {
    const t = buildTour(c, BASINS, f, now); assert.ok(t.length >= 5 && t.length <= 9, c);
    for (const s of t) { assert.ok(PATHS[s.view.page], c); if (s.view.basin) assert.ok(BASINS.some((b) => b.id === s.view.basin)); assert.doesNotMatch(s.title + s.text + s.ask, /undefined|NaN|null|\.\.|Invalid/, c + ": " + s.text); assert.ok(s.text.split(" ").length < 60, s.text); }
  }
  assert.equal(buildTour("Atlantis", BASINS, flares, now), null);
});
test("Nigeria shows its open round only while it is open, and its own flares", () => {
  const say = (d) => buildTour("Nigeria", BASINS, flares, new Date(d)).map((s) => s.title + " " + s.text).join(" ");
  assert.match(say(now), /registration closes on 15 January 2027/);
  assert.match(say(now), /36 gas flares/);
  assert.doesNotMatch(buildTour("Nigeria", BASINS, null, now).map((s) => s.title).join(), /Gas being burned/);
  assert.ok(tourCountries(BASINS, now).includes("Nigeria") && tourCountries(BASINS, now).length >= 10);
});
test("a tour step has its own address", () => {
  const read = (u) => readUrl(new URL(u, "https://x.test"));
  assert.deepEqual(read("/tour/angola/4").tour, { land: "angola", step: 4 });
  assert.deepEqual(read("/tour").tour, { land: "nigeria", step: 1 });
  assert.equal(toUrl({ page: "leads", tour: { land: "angola", step: 4 } }), "/tour/angola/4");
  assert.equal(read("/map").tour, undefined);
});
test("the project step only promises what its page has", () => {
  for (const c of tourCountries(BASINS, now)) for (const s of buildTour(c, BASINS, flares, now)) if (s.view.page === "ofs") assert.doesNotMatch(s.text + s.ask, /slider|move the price|oil price/i, c);
});
