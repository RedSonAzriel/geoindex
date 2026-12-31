import test from "node:test";
import assert from "node:assert/strict";
import { LEADS, SERVICES, STAGE, findLeads, startRank, startText, wellsText, wellsLeft, LOKICHAR_PEAK } from "../src/data/leads.js";
import { BASINS } from "../src/data/basins.js";

test("every lead has a real basin in its country, a source, known services and sane well counts", () => {
  assert.equal(new Set(LEADS.map((l) => l.id)).size, LEADS.length);
  for (const l of LEADS) {
    const b = BASINS.find((x) => x.id === l.basin);
    assert.ok(b && [b.country].concat(b.also || []).includes(l.country), l.id + " basin");
    assert.ok(l.sources.length && l.sources.every((s) => /^https:\/\//.test(s[1])), l.id);
    assert.ok(l.services.length && l.services.every((s) => SERVICES[s]) && STAGE[l.stage], l.id);
    assert.ok(l.wells === null || l.done === null || (l.done >= 0 && l.done < l.wells), l.id);
    if (l.done > 0) assert.ok(l.asOf, l.id);
    assert.ok(!/undefined|NaN/.test(startText(l.start) + wellsText(l) + l.open + l.note), l.id);
  }
});
test("filters and order work: under way first, undated last", () => {
  const r = findLeads().map((l) => startRank(l.start));
  assert.deepEqual(r, r.slice().sort((a, b) => a - b));
  assert.ok(findLeads({ country: "Kenya" }).every((l) => l.country === "Kenya") && findLeads({ service: "survey" }).length >= 2);
  assert.equal(startText("2027-H2"), "Second half of 2027");
  assert.equal(wellsLeft(LEADS.find((l) => l.id === "tilenga")), 114);
  assert.ok(LOKICHAR_PEAK.rigs >= 2 && LOKICHAR_PEAK.rigs <= 5);
});
