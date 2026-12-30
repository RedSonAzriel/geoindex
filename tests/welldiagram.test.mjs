import test from "node:test";
import assert from "node:assert/strict";
import { checkWell, cementJobs, annulusBbl, EXAMPLE } from "../src/lib/welldiagram.js";
const but = (f) => { const w = structuredClone(EXAMPLE); f(w); return checkWell(w); };

test("the example is sound, and the annulus formula matches the usual oilfield shortcut", () => {
  assert.deepEqual(checkWell(EXAMPLE), []);
  // (D^2 - d^2) / 1029.4 barrels a foot
  assert.ok(Math.abs(annulusBbl(8.5, 5.5, 1000) - (8.5 ** 2 - 5.5 ** 2) / 1029.4 * 1000) < 0.02);
});
test("impossible wells are refused with a reason", () => {
  for (const [f, say] of [[(w) => { w.casings[1].od = 12.6; w.casings[1].hole = 13; }, /does not fit inside/], [(w) => { w.casings[2].hole = 9; }, /bit/], [(w) => { w.casings[0].id = 14; }, /smaller/], [(w) => { w.casings[2].base = 7000; }, /deeper/],
    [(w) => { w.casings[2].top = 7300; w.casings[2].cement = 7400; }, /gap/], [(w) => { w.casings[1].cement = 9000; }, /cement/], [(w) => { w.tubing.od = 5; }, /tubing/i], [(w) => { w.packers = [9500]; }, /packer/i], [(w) => { w.casings[0].top = NaN; }, /every number/], [(w) => { w.casings[0].top = -5; }, /top/]])
    assert.ok(but(f).some((b) => say.test(b)), String(say) + " " + but(f));
});
test("cement is split at the shoe above, and only open hole gets the extra", () => {
  const j = cementJobs(EXAMPLE)[1], more = cementJobs(EXAMPLE, 0.5)[1];
  assert.deepEqual(j.parts.map((p) => [p.top, p.base, p.wall, p.open]), [[1200, 1800, 12.415, false], [1800, 7200, 12.25, true]]);
  assert.ok(Math.abs(more.parts[1].bbl / j.parts[1].bbl - 1.5) < 1e-9 && more.parts[0].bbl === j.parts[0].bbl);
});
