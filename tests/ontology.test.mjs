import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as O from "../src/model/ontology.js";
import * as L from "../src/model/learn.js";
import { BASINS } from "../src/data/basins.js";
import { LEADS } from "../src/data/leads.js";
import { PROJECTS } from "../src/data/projects.js";
import { ROUNDS } from "../src/data/rounds.js";
import { WELLS_KENYA } from "../src/data/wellsKenya.js";
import { WELLS_ROVUMA } from "../src/data/wellsRovuma.js";
import { OFS_WELLS } from "../src/data/ofsMetrics.js";
import { readUrl, toUrl } from "../src/route.js";

const S = JSON.parse(readFileSync(new URL("../src/data/ontologyScores.json", import.meta.url)));
const flares = JSON.parse(readFileSync(new URL("../public/flares.json", import.meta.url))).sites, g = O.build({ flares });

test("every object and link keeps to the rules, with and without flares", () => { assert.deepEqual(O.problems(g), []); assert.deepEqual(O.problems(O.build()), []); });
test("the checker does catch a bad link, a wrong type and a loose object", () => {
  const b = O.build(); b.links.push({ from: "company:saipem", rel: "lies_in", to: "country:kenya" }, { from: "company:nobody", rel: "run_by", to: "company:saipem" }); b.nodes.set("well:x", { id: "well:x", type: "well", name: "X", facts: [] });
  const p = O.problems(b).join("\n"); assert.match(p, /lies_in cannot join company to country/); assert.match(p, /broken link company:nobody/); assert.match(p, /well:x: joined to nothing/);
});
test("every record is in the model once", () => {
  const c = O.counts(g); assert.equal(c.basin, BASINS.length); assert.equal(c.work, LEADS.length); assert.equal(c.project, PROJECTS.length); assert.equal(c.round, ROUNDS.length);
});
test("no company name still holds two companies", () => {
  const names = LEADS.flatMap((l) => [l.operator, ...l.won.map((w) => w[0])]).concat(WELLS_KENYA.map((w) => w.operator), WELLS_ROVUMA.map((w) => w.operator), OFS_WELLS.map((w) => w.operator)).filter(Boolean);
  assert.deepEqual([...new Set(names)].filter(O.joined), []); assert.ok(O.joined("Shell and Somebody New") && !O.joined("Baker Hughes") && !O.joined("Great Wall Drilling (GWDC)"));
});
test("Saipem's page lists every award that names Saipem", () => {
  const won = O.around(g, "company:saipem").find((x) => x.rel === "awarded_to"); assert.equal(won.items.length, LEADS.filter((l) => l.won.some((w) => /Saipem/.test(w[0]))).length);
});
test("a chain joins two companies through real records, and never through a country", () => {
  const p = O.path(g, "company:halliburton", "company:tullow-oil"); assert.ok(p.length >= 3); p.slice(1, -1).forEach((s) => assert.ok(!["country", "setting", "infra"].includes(s.node.type)));
  assert.equal(O.path(g, "company:halliburton", "company:none"), null);
});
test("search finds by name, best match first", () => { assert.equal(O.find(g, "saipem")[0].id, "company:saipem"); assert.equal(O.find(g, "  ").length, 0); });
test("an object has its own address", () => {
  assert.equal(toUrl({ page: "links", item: "company:saipem" }), "/connections/company-saipem");
  for (const id of ["company:saipem", "basin:lower_congo", "flare:" + flares[0].id, "flare:" + flares.find((f) => f.lat < 0).id]) { const r = readUrl(new URL(toUrl({ page: "links", item: id }), "https://x.test")); assert.equal(r.item, id); assert.equal(r.page, "links"); }
  for (const n of g.nodes.values()) assert.match(toUrl({ page: "links", item: n.id }), /^\/connections\/[a-z]+-[a-zA-Z0-9_.,-]+$/);
});
test("saved scores were made from the data as it is now", () => {
  const rows = L.table(g, BASINS).filter((r) => r.y !== null), same = "run node tools/ontology/score.mjs";
  assert.equal(S.objects, g.nodes.size, same); assert.equal(S.links, g.links.length, same); assert.equal(S.basins, rows.length, same);
  for (const k of ["type", "similar"]) assert.ok(Math.abs(L.rmse(L.hidden(rows, L.METHODS[k].learn)) - S.methods.find((m) => m.id === k).error) < 0.002, same);
});
test("a method is used only if it earned it, and no published basin is forecast", () => {
  const m = S.methods.find((x) => x.id === S.use); assert.ok(m.id === "type" || m.beatsRule >= S.need);
  for (const f of S.forecasts) { assert.equal(BASINS.find((b) => b.id === f.id).est, "none"); assert.ok(f.low < f.mid && f.mid < f.high); assert.ok(f.alike.every((a) => L.assessed(BASINS.find((b) => b.id === a)))); }
});
test("the hidden-study test really hides the study, and a planted signal is found", () => {
  const rows = L.table(g, BASINS).filter((r) => r.y !== null); let seen = null; L.hidden(rows, (tr) => { const s = new Set(tr.map((r) => r.study)); return (r) => { if (s.has(r.study)) seen = r.id; return 0; }; }); assert.equal(seen, null);
  const planted = rows.map((r) => ({ ...r, y: 3 * r.x.ports + 1 })); assert.ok(L.rmse(L.hidden(planted, L.METHODS.linked.learn)) < 0.5 * L.rmse(L.hidden(planted, L.METHODS.type.learn)));
});
