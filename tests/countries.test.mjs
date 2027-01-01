import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BASINS } from "../src/data/basins.js";
import { countriesOf, PRODUCERS } from "../src/data/report.js";
import { PROJECTS } from "../src/data/projects.js";
import { slug, fromSlug, countryIndex, countryPage } from "../src/data/countries.js";

const now = new Date("2026-12-30T12:00:00Z"), all = countriesOf(BASINS), sites = (f) => JSON.parse(readFileSync(new URL("../public/" + f, import.meta.url))).sites;

test("every country has its own plain address and finds its way back", () => {
  assert.equal(new Set(all.map(slug)).size, all.length);
  for (const c of all) { assert.match(slug(c), /^[a-z]+(-[a-z]+)*$/); assert.equal(fromSlug(slug(c), BASINS), c); }
  assert.equal(slug("São Tomé and Príncipe"), "sao-tome-and-principe");
  assert.equal(fromSlug("atlantis", BASINS), null);
});

test("each page holds that country's items only, and nothing is lost between pages", () => {
  const extra = { flares: sites("flares.json"), dams: sites("dams.json") }, pages = all.map((c) => countryPage(c, BASINS, extra, now));
  assert.equal(new Set(pages.flatMap((p) => p.basins.map((b) => b.id))).size, BASINS.length);
  assert.equal(pages.reduce((n, p) => n + p.projects.length, 0), PROJECTS.length);
  for (const p of pages) { assert.equal(p.ranks.length, p.basins.length, p.name); assert.ok(p.flares.every((f) => f.c === p.name)); assert.ok(p.points.length >= 3); }
  assert.equal(countryIndex(BASINS, now).length, 54);
});

test("a shared basin is never read as that country's own output", () => {
  const gambia = countryPage("Gambia", BASINS, {}, now).points.join(" ");
  assert.doesNotMatch(gambia, /producing today/);
  assert.match(gambia, /output we know of is in Senegal and Mauritania/);
  assert.match(countryPage("Nigeria", BASINS, {}, now).points[0], /1 basin producing today: Niger Delta/);
  for (const [id, who] of Object.entries(PRODUCERS)) { const b = BASINS.find((x) => x.id === id); assert.equal(b.status, "Production", id); for (const c of who) assert.ok([b.country].concat(b.also).includes(c), id + c); }
  assert.match(countryPage("Kenya", BASINS, {}, now).points[0], /1 basin producing today: Lokichar/);
});
