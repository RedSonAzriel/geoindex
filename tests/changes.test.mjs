import { test } from "node:test";
import assert from "node:assert/strict";
import { EVENTS, DATA, KINDS, TARGETS, log, ahead } from "../src/data/changes.js";
import { BASINS } from "../src/data/basins.js";
import { ROUNDS } from "../src/data/rounds.js";
const now = new Date(2026, 11, 28);

test("every item has a real basin, a kind, and events have a source", () => {
  for (const x of EVENTS.concat(DATA, TARGETS)) {
    assert.ok(KINDS[x.kind] && /^\d{4}-\d{2}(-\d{2})?$/.test(x.date) && x.title, x.title);
    if (x.basin) { const b = BASINS.find((q) => q.id === x.basin); assert.ok(b, x.basin); assert.ok([b.country].concat(b.also || []).includes(x.country), x.title); }
  }
  for (const x of EVENTS.concat(TARGETS)) assert.ok(/^https:/.test(x.url) && x.source, x.title);
});
test("nothing from the future is in the log, nothing past is ahead, and both are in order", () => {
  const l = log(now), a = ahead(now);
  assert.ok(l.every((x) => x.date <= "2026-12-28") && a.every((x) => x.date >= "2026-12"));
  for (let i = 1; i < l.length; i++) assert.ok(l[i - 1].date.slice(0, 7) >= l[i].date.slice(0, 7));
  assert.equal(a[0].date, "2026-12-31"); assert.equal(l[0].date, "2026-12-28");
});
test("licensing dates move from ahead to the log by themselves", () => {
  const steps = ROUNDS.flatMap((r) => r.steps).length, count = (d) => [log(d, 9999), ahead(d, 9999)].map((q) => q.filter((x) => x.kind === "licensing").length);
  const t = "Joint Oil Block and Zarat round: bids due", has = (list) => list.some((x) => x.title === t);
  assert.ok(has(ahead(now)) && !has(log(now)));
  const later = new Date(2027, 0, 9); assert.ok(!has(ahead(later)) && has(log(later)));
  const extra = ROUNDS.flatMap((r) => r.changes).length + EVENTS.filter((x) => x.kind === "licensing").length, [p, f] = count(now); assert.equal(p + f, steps + extra);
});
