import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NATION_LIST } from "../src/data/nationList.js";
import { MEASURES, bands, bandOf, ranked, words, SHARE } from "../src/data/districts.js";

const read = (c) => JSON.parse(readFileSync(new URL("../public/districts/" + c + ".json", import.meta.url)));
test("every nation has its districts, each with an outline, sane figures and a licence", () => {
  let n = 0; const share = [];
  for (const [code] of NATION_LIST) {
    const d = read(code); n += d.rows.length; assert.ok(d.licence, code); if (SHARE.test(d.licence)) share.push(code);
    for (const r of d.rows) {
      assert.equal(r.length, 15); assert.match(r[14], /^M-?\d+ -?\d+[lh]/, code + r[0]);
      for (const [i, lo, hi] of [[5, 0, 6000], [6, -300, 300], [7, 3, 10], [9, 900, 2500], [10, 0, 15], [11, 0, 100]]) assert.ok(r[i] === null || (r[i] >= lo && r[i] <= hi), code + r[0] + i + " " + r[i]);
      assert.ok(r[13].every((c) => c[1] >= 25 && c[1] <= 100)); assert.ok(words(r).every((w) => !/NaN|undefined/.test(w[1] || "")));
    }
  }
  assert.equal(n, 5355); assert.deepEqual(share.sort(), ["ETH", "GNB", "MAR", "MUS", "STP", "SWZ", "TGO", "TUN"]);
});
test("colour groups hold every district once, and missing figures stay out of the ranking", () => {
  const rain = MEASURES[0], ken = read("KEN").rows, cuts = bands(ken, rain), size = [0, 0, 0, 0, 0];
  for (const r of ken) size[bandOf(r[5], cuts)]++;
  assert.equal(cuts.length, 4); assert.ok(size.every((s) => s > 50 && s < 66), size.join());
  assert.equal(ranked(read("CPV").rows, rain).length, 0); assert.deepEqual(bands(read("CPV").rows, rain), []); assert.equal(bandOf(null, cuts), -1);
  const top = ranked(ken, rain); assert.ok(top[0][5] >= top.at(-1)[5]);
});
