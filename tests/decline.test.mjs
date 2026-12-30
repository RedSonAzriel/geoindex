import test from "node:test";
import assert from "node:assert/strict";
import { rate, cum, analyse, readDate, dateOrder, parseTable, monthly, monthName, exampleCsv } from "../src/lib/decline.js";
import { arpsRate, arpsCum } from "../src/forecast/wellplan.js";
const near = (a, b, t) => assert.ok(Math.abs(a / b - 1) < t, a + " vs " + b), seq = (n) => Array.from({ length: n }, (_, k) => k), nz = (k) => Math.exp(0.05 * Math.sin(k * k));

test("rate and total agree with each other for every b, including 0 and 1", () => {
  for (const b of [0, 0.3, 0.8, 1]) { let s = 0; for (let i = 0; i < 24000; i++) s += rate(1000, 0.1, b, (i + 0.5) / 1000) / 1000; near(cum(1000, 0.1, b, 24), s, 1e-6); near(arpsCum(1000, b, 0.1, 24), s, 1e-6); near(arpsRate(1000, b, 0.1, 5), rate(1000, 0.1, b, 5), 1e-12); }
});
test("a clean curve is recovered, and the forecast matches adding up the true curve", () => {
  const r = analyse(seq(48).map((k) => rate(1000, 0.1, 0.8, k)), { limit: 20 });
  assert.equal(r.start, 0); near(r.qi, 1000, 1e-3); near(r.D, 0.1, 1e-3); near(r.b, 0.8, 1e-3); near(r.next12, 45811.5, 1e-3); near(r.remain, 332326, 1e-3); assert.equal(r.months, 226); near(r.lookback, 1, 1e-3);
  assert.ok(Math.abs(r.margin / Math.exp(0.08) - 1) < 1e-9 && r.marginLong > r.margin); assert.ok(r.next12Range[0] <= r.next12 / r.margin && r.next12Range[1] >= r.next12 * r.margin && r.next12Range[1] / r.next12Range[0] < 1.4);
});
test("a shut-in, a new decline, a spike and a missing month", () => {
  const q = seq(71).map((k) => k < 36 ? 600 * Math.exp(-0.01 * k) * nz(k) : k < 41 ? 0 : 800 * Math.exp(-0.04 * (k - 41)) * nz(k)); q[55] = 3000; q[60] = null;
  const r = analyse(q, { limit: 20 }); assert.equal(r.start, 41); assert.equal(r.n, 28); assert.deepEqual(r.spikes, [55]); near(r.next12, 71304, 0.02); near(r.remain, 171994, 0.03);
  assert.ok(r.next12Range[0] < 71304 && r.next12Range[1] > 71304); assert.equal(analyse(q, { start: 50 }).start, 50);
});
test("it refuses a recent workover, a shut-in well, a flat well, and a method that failed its own look-back", () => {
  assert.match(analyse(seq(45).map((k) => (k < 40 ? 1000 * Math.exp(-0.03 * k) : 900 * Math.exp(-0.06 * (k - 40))) * nz(k))).refuse, /only 5 producing/);
  assert.match(analyse(seq(40).map((k) => k > 36 ? 0 : 500)).refuse, /no production/); assert.match(analyse(seq(40).map((k) => 500 * nz(k))).refuse, /no clear decline/);
  assert.match(analyse(seq(36).map((k) => k < 24 ? 1000 * Math.exp(-0.01 * k) : 1000 * Math.exp(-0.24 - 0.12 * (k - 24))), { start: 0 }).refuse, /too high/);
});
test("dates", () => {
  for (const s of ["2024-03", "2024-03-31", "202403", "20240331", "Mar-24", "31-Mar-2024", "March 2024", "3/31/2024", "3/2024", "2024-03-31 00:00:00"]) assert.deepEqual(readDate(s, "mdy"), [2024, 2], s);
  assert.deepEqual(readDate("03/04/2024", "dmy"), [2024, 3]); assert.equal(readDate("hello"), null); assert.equal(readDate("2024-13"), null);
  assert.equal(dateOrder(["31/03/2024"]), "dmy"); assert.equal(dateOrder(["3/31/2024"]), "mdy"); assert.equal(dateOrder(["1/2/2024", "1/3/2024"]), null);
});
test("the file becomes a full calendar, with volumes turned into daily rates", () => {
  const t = parseTable('Date;Oil volume\n2024-01;"3,100"\n2024-02;2900\n2024-04;0\n'), m = monthly(t, { date: 0, value: t.value, kind: "volume" });
  assert.deepEqual(m, { first: [2024, 0], q: [100, 100, null, 0] }); assert.equal(monthName(m.first, 13), "Feb 2025");
  assert.throws(() => monthly(parseTable("a,b\n2024-01,1\n2024-01-15,2"), { date: 0, value: 1, kind: "rate" }), /same month/);
  assert.throws(() => monthly(parseTable("a,b\n" + seq(9).map((i) => "2024-0" + (i + 1) + ",5").join("\n") + "\n2024-10,-4"), { date: 0, value: 1, kind: "rate" }), /could not be read: 11/);
  assert.throws(() => parseTable("a,b\nx,y"), /dates/);
});
test("the example on the page gives a forecast from the restart", () => {
  const t = parseTable(exampleCsv()), r = analyse(monthly(t, { date: 0, value: 1, kind: "volume" }).q, { limit: 10 }); assert.equal(r.refuse, undefined); assert.ok(r.start >= 32 && r.start <= 34); assert.ok(r.lookback > 0.8 && r.lookback < 1.2);
});
