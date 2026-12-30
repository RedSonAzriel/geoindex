import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";

const require = createRequire(import.meta.url);
const intel = require("../server/fieldIntel.js");
const server = require("../server.js").listen(0);
const base = "http://127.0.0.1:" + server.address().port;
after(async () => { server.close(); await require("../server/db.js").end(); });

const raw = (title, daysAgo = 1, n = title) => ({ title, excerpt: "", link: "https://x.test/" + encodeURIComponent(n), source: "Test", date: new Date(Date.now() - daysAgo * 864e5) });
const feed = (...items) => [{ name: "t", ok: true, raw: items }];

test("API lists, filters and finds basins", async () => {
  const all = await (await fetch(base + "/api/basins")).json();
  assert.ok(all.count > 60);
  const ug = await (await fetch(base + "/api/basins?country=uganda")).json();
  assert.ok(ug.basins.some((b) => b.id === "albertine_ug"));
  assert.equal((await (await fetch(base + "/api/basins/sirte")).json()).basin.country, "Libya");
  assert.equal((await fetch(base + "/api/basins/nope")).status, 404);
  assert.equal((await (await fetch(base + "/api/wells?dataset=kenya")).json()).count, 90);
});

test("missing assets and unknown API paths are real 404s", async () => {
  assert.equal((await fetch(base + "/assets/old-hash.js")).status, 404);
  assert.equal((await fetch(base + "/api/nope")).status, 404);
});

test("countries that contain each other's names are told apart", () => {
  const c = (t) => (intel.toNote(raw(t)) || {}).country;
  assert.equal(c("Nigeria opens oil licensing round"), "Nigeria");
  assert.equal(c("Niger resumes oil exports from Agadem"), "Niger");
  assert.equal(c("South Sudan oil output rises"), "South Sudan");
  assert.equal(c("Sudan oil pipeline damaged"), "Sudan");
  assert.equal(c("Equatorial Guinea extends LNG deal"), "Equatorial Guinea");
  assert.equal(c("DR Congo cancels oil blocks"), "DR Congo");
});

test("energy words must be whole starts: Madagascar is not gas, exports are not ports", () => {
  assert.equal(intel.toNote(raw("Madagascar vanilla harvest falls")), null);
  assert.equal(intel.toNote(raw("Tunisia's olive oil production to rise")), null);
  assert.notEqual(intel.toNote(raw("Kenya crude export volumes grow")).category, "Infrastructure");
});

test("a failed feed does not erase stories already held", () => {
  const first = intel.build(feed(raw("Kenya oil plan approved at Lokichar")));
  const next = intel.build(feed(raw("Angola gas project starts")), first.all);
  assert.equal(next.items.length, 2);
});

test("a surge needs a story this week", () => {
  const old = [9, 11, 13, 15, 17, 19].map((d, i) => raw(["Lokichar oil tender", "Turkana crude trucking", "Tullow Lokichar sale gas", "Lokichar water dispute oil", "Turkana county royalties petroleum", "Lokichar rig arrives drilling"][i], d));
  assert.equal(intel.build(feed(...old)).signals["Lokichar Basin"].status, "steady");
});

test("basin links carry their own title, and an unknown brief is a 404", { skip: !existsSync(new URL("../dist/index.html", import.meta.url)) && "needs npm run build" }, async () => {
  const get = async (p) => { const r = await fetch(base + p); return [r.status, await r.text()]; };
  const [s1, brief] = await get("/brief/niger_delta");
  assert.equal(s1, 200);
  assert.match(brief, /<title>Niger Delta: basin brief \| GeoIndex<\/title>/);
  assert.match(brief, /property="og:description" content="Nigeria, /);
  assert.match((await get("/map?basin=sirte"))[1], /<title>Sirte/);
  assert.equal((await get("/brief/nope"))[0], 404);
  assert.equal((await get("/library"))[0], 200);
  assert.doesNotMatch((await get("/map?basin=<script>alert(1)</script>"))[1], /alert/);
});

test("country pages are readable by search engines, unknown ones are a 404, and the sitemap lists them", { skip: !existsSync(new URL("../dist/index.html", import.meta.url)) && "needs npm run build" }, async () => {
  const get = async (p) => { const r = await fetch(base + p); return [r.status, await r.text()]; };
  const [s, page] = await get("/country/cote-d-ivoire");
  assert.equal(s, 200);
  assert.match(page, /<title>Côte d'Ivoire oil and gas \| GeoIndex<\/title>/);
  assert.match(page, /<noscript><h1>Côte/);
  assert.match(page, /rel="canonical" href="https:\/\/ulwazidata\.com\/country\/cote-d-ivoire"/);
  for (const p of ["/country/atlantis", "/country/", "/country/%3Cscript%3E"]) assert.equal((await get(p))[0], 404, p);
  const [, map] = await get("/sitemap.xml");
  assert.equal((map.match(/\/country\//g) || []).length, 48);
  assert.doesNotMatch(map, /private|undefined/);
  assert.match((await get("/robots.txt"))[1], /Sitemap: https:/);
});
