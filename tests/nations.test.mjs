import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NATIONS } from "../src/data/nations.js";
import { NATION_LIST } from "../src/data/nationList.js";
import { slug, fromSlug } from "../src/data/countries.js";

const read = (c) => JSON.parse(readFileSync(new URL("../public/nations/" + c + ".json", import.meta.url)));
test("all 54 nations have a story, a timeline in order, figures and an address", () => {
  assert.equal(NATION_LIST.length, 54); assert.deepEqual(NATION_LIST.map((n) => n[0]).sort(), Object.keys(NATIONS).sort());
  const year = (y) => (/BC/.test(y) ? -1 : 1) * +y.replace(/\D/g, "");
  for (const [code, name] of NATION_LIST) {
    const n = NATIONS[code], d = read(code), ys = n.then.map((e) => year(e[0]));
    assert.equal(n.name, name); assert.equal(fromSlug(slug(name)), name); assert.ok(n.story && n.people && n.has && n.talk && n.cash && n.at, code);
    assert.ok(ys.length >= 6, code); assert.deepEqual(ys, [...ys].sort((a, b) => a - b), code + " timeline order"); assert.ok(ys.at(-1) <= 2026, code);
    assert.ok(d.shape.length && d.s["SP.POP.TOTL"].length > 50 && d.trade.exports.goods.length, code);
    for (const [k, s] of Object.entries(d.s)) assert.ok(s.every((p, i) => Number.isFinite(p[1]) && (!i || p[0] > s[i - 1][0])), code + k);
    for (const r of d.un.rows) { const t = r.slice(1).reduce((a, v) => a + (v || 0), 0); assert.ok(t > 95 && t < 105, code + r[0] + " " + t); }
    assert.ok(!/[ÃÂ][\u0080-\u00bf]/.test(JSON.stringify(d)), code + " text encoding");
  }
});
