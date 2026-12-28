import { test } from "node:test";
import assert from "node:assert/strict";
import { ROUNDS, roundStatus, sortedRounds, daysTo, isStale, toIcs } from "../src/data/rounds.js";
import { BASINS } from "../src/data/basins.js";

const on = (d) => new Date(d + "T12:00:00");
const get = (id) => ROUNDS.find((r) => r.id === id);

test("every round is complete, in date order and linked to real basins", () => {
  const ids = new Set(BASINS.map((b) => b.id));
  for (const r of ROUNDS) {
    assert.ok(r.sources.length && r.sources.every((s) => s.url.startsWith("https://")), r.id);
    assert.ok(r.basins.every((b) => ids.has(b)), r.id);
    assert.match(r.checked, /^\d{4}-\d\d-\d\d$/);
    if (r.proof === "official") assert.ok(r.sources.some((s) => s.official), r.id);
    if (r.stage === "dated") assert.ok(r.steps.length && r.steps.some((s) => s.bid), r.id); else assert.ok(r.when, r.id);
    for (let i = 1; i < r.steps.length; i++) assert.ok(daysTo(r.steps[i].date) >= daysTo(r.steps[i - 1].date), r.id + " steps out of order");
  }
});

test("a round stays open through deadline day, then moves on by itself", () => {
  const n = get("nigeria-2026");
  assert.equal(roundStatus(n, on("2027-01-15")).status, "open");
  assert.equal(roundStatus(n, on("2027-01-16")).status, "prequalified");
  assert.equal(roundStatus(n, on("2027-04-16")).status, "closed");
  assert.equal(roundStatus(n, on("2027-05-08")).status, "past");
  assert.equal(roundStatus(get("egypt-egas-2026"), on("2026-12-15")).status, "closed");
  assert.equal(roundStatus(get("algeria-2026"), on("2027-03-31")).status, "closed");
});

test("open rounds come first, soonest deadline on top", () => {
  assert.deepEqual(sortedRounds(on("2026-12-28")).slice(0, 5).map((r) => r.id), ["libya-tunisia-2026", "nigeria-2026", "algeria-2026", "liberia-2026", "cameroon-2026"]);
});

test("old entries are flagged", () => {
  const r = { checked: "2026-12-28" };
  assert.equal(isStale(r, on("2027-01-10")), false);
  assert.equal(isStale(r, on("2027-02-01")), true);
});

test("calendar export is valid and leaves out past and month-only dates", () => {
  const ics = toIcs([get("algeria-2026"), get("cameroon-2026")], on("2026-12-28"));
  assert.equal(ics.match(/BEGIN:VEVENT/g).length, 4);
  assert.match(ics, /DTSTART;VALUE=DATE:20270125\r\n/);
  assert.match(ics, /TRIGGER:-P7D/);
  for (const line of ics.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, line);
});
