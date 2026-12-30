import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { damFacts, damFeatures } from "../src/data/dams.js";
const { sites } = JSON.parse(readFileSync(new URL("../public/dams.json", import.meta.url)));
const get = (n) => sites.find((s) => s.n === n);

test("every dam has a name, a place in Africa and a reason to be listed, once", () => {
  assert.ok(sites.length > 250); assert.equal(new Set(sites.map((s) => s.n + s.c)).size, sites.length);
  for (const s of sites) { assert.ok(s.n && s.c && s.lat > -36 && s.lat < 38 && s.lng > -18 && s.lng < 58, s.n); assert.ok(s.mw >= 10 || s.mcm >= 100, s.n); assert.ok(!s.y || (s.y > 1880 && s.y < 2027), s.n); assert.ok((s.mw || 0) <= 5150 && (s.mcm || 0) <= 185000, s.n); }
});
test("known traps in the sources stay fixed", () => {
  assert.equal(get("Grand Ethiopian Renaissance Dam").mw, 5150); assert.equal(get("Nalubaale (Owen Falls)").mcm, undefined); assert.equal(get("Aswan High Dam").mw, 2100); assert.equal(get("Kariba").mw, 2130);
  assert.equal(get("Mwadinguisha").mw, 68); assert.equal(get("Finchaa").mw, 134); assert.equal(get("Corumana").mw, undefined); assert.equal(get("Lukuni"), undefined);
});
test("facts read plainly and bigger plants draw larger", () => {
  assert.equal(damFacts({ mw: 2075, mcm: 63000, y: 1974 }), "2,075 MW, 63 km³ of water, since 1974"); assert.equal(damFacts({ mcm: 450 }), "450 million m³ of water"); assert.equal(damFacts({ mw: 385, lake: 1 }), "385 MW, controls a natural lake");
  const f = damFeatures(sites).map((x) => x.properties); assert.ok(f.find((x) => x.name.startsWith("Grand Eth")).size > f.find((x) => x.name === "Bui").size); assert.ok(f.every((x) => x.size >= 1 && x.size <= 3));
});
