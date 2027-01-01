import test, { after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { LICENCES } from "../src/data/licences.js";
import { PROJECTS } from "../src/data/projects.js";
import { BASINS } from "../src/data/basins.js";
import { factsFor } from "../src/data/specialists.js";
import { alertItems, cleanFollow, companyNames, because } from "../src/data/alerts.js";
import * as O from "../src/model/ontology.js";
const server = createRequire(import.meta.url)("../server.js").listen(0), base = "http://127.0.0.1:" + server.address().port;
after(() => server.close());
const get = async (p) => { const r = await fetch(base + p); return [r.status, await r.json()]; };

test("every licence adds up, names a real operator and project, and has a source", () => {
  for (const l of LICENCES) { assert.ok(Math.abs(l.shares.reduce((s, x) => s + x[1], 0) - 100) < 0.02, l.id); assert.match(l.source[1], /^https:/); assert.ok(l.shares.some((x) => x[0] === l.operator), l.id); for (const p of l.projects) assert.ok(PROJECTS.some((q) => q.id === p && q.basin === l.basin), p); }
  for (const p of PROJECTS) assert.ok(LICENCES.some((l) => l.projects.includes(p.id)), p.id + " has no owner");
});
test("every link says how sure it is, and a reported one without a source is caught", () => {
  const g = O.build(); assert.deepEqual(O.problems(g), []); assert.ok(g.links.every((l) => O.HOW[l.how]));
  g.links.push({ from: "company:eni", rel: "holds", to: "licence:mz_area1", how: "reported" }); assert.match(O.problems(g).join(), /reported without a source/);
});
test("owning part of a company counts as reaching its licences", () => { const r = O.reach(O.build(), "company:bp"); assert.ok(r.projects.includes("project:greater_paj")); });
test("the server answers for one object, a path, a search and the whole model", async () => {
  const [, o] = await get("/api/ontology/object/licence:mz_area1"); const t = o.links.find((l) => l.from && l.from.id === "company:totalenergies"); assert.equal(t.share, 26.5); assert.equal(t.how, "reported"); assert.match(t.sources[0][1], /^https:/);
  const [, p] = await get("/api/ontology/path?from=company:saipem&to=company:tullow-oil"); assert.ok(p.steps.length > 2 && p.steps[1].how);
  assert.equal((await get("/api/ontology/find?q=eni&type=company"))[1].objects[0].id, "company:eni");
  assert.equal((await get("/api/ontology/object/company:nobody"))[0], 404); assert.equal((await get("/api/ontology/path?from=a&to=b"))[0], 404);
  const [, all] = await get("/api/ontology/all"); assert.equal(all.objects.length, (await get("/api/ontology"))[1].objects);
});
test("Ask answers who owns what and who is next door, from linked facts", () => {
  const own = factsFor("Who owns Mozambique LNG?", "commercial", BASINS).facts; assert.match(own[0].text, /TotalEnergies 26\.5%/); assert.ok(own[0].url);
  const near = factsFor("Which companies work in basins next to Tullow's?", "ventures", BASINS).facts; assert.ok(near.some((f) => f.kind === "linked" && /^(Next to|Basins next to)/.test(f.text)));
  assert.match(factsFor("How are Saipem and Tullow connected?", "ventures", BASINS).facts[0].text, /are joined/);
  assert.equal(factsFor("How do I size a pump?", "facilities", BASINS).found, false);
});
test("following a company brings news of its projects, with the reason, and not every data note", () => {
  const f = cleanFollow({ companies: "Eni,<b>,Vitol" }, BASINS); assert.deepEqual(f.companies, ["Eni", "Vitol"]);
  const ev = { kind: "project", title: "Coral North hull arrives", text: "" }; assert.match(because(f, ev), /Eni is involved in Coral North/); assert.equal(because({ companies: ["Tullow Oil"] }, ev), null);
  assert.ok(companyNames().includes("CNOOC")); assert.ok(alertItems({ countries: [], basins: [], companies: ["NNPC"] }, new Date("2026-12-30T12:00:00")).some((x) => /NNPC/.test(x.text)));
});
