// Forecasts real wells from the past only, then compares with what they went on to make.
// Usage: node tools/decline/test.mjs series.jsonl [tune|score] [most tests per set]
// Wells are split in two by id. Settings may be chosen on "tune". Only "score" may be published.
import { createReadStream, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { createHash } from "node:crypto";
import { analyse, MONTH } from "../../src/lib/decline.js";
const [file, half = "tune", most = "1500", only1 = "", perCut = "30", dump = ""] = process.argv.slice(2);
const CUTS = [2014, 2016, 2018, 2022, 2024].map((y) => y * 12), MIN = { "kansas oil": 3, "kansas gas": 30, "norway oil": 500, "norway gas": 3000 };
const sum = (a) => a.reduce((s, v) => s + (v || 0), 0), med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
const sets = {}, all = [], lines = [];
for await (const line of createInterface({ input: createReadStream(file) })) {
  const w = JSON.parse(line); if (only1 && !w.set.includes(only1)) continue; const h = createHash("md5").update(w.id).digest(); if ((h[0] & 1) !== (half === "score" ? 1 : 0)) continue;
  all.push([h.readUInt32BE(4), w]);
}
all.sort((a, b) => a[0] - b[0]);
for (const [r, w] of all) {
  const S = (sets[w.set] ||= { tried: 0, why: {}, rows: [] }); if (S.tried >= +most) continue;
  const cuts = CUTS.filter((c) => c - w.first >= 36 && w.first + w.q.length - c >= 1); if (!cuts.length) continue;
  for (const cut of w.set.startsWith("norway") ? cuts : [cuts[r % cuts.length]]) { // few fields, so each is tested at every start date
  const past = w.q.slice(0, cut - w.first), next = Array.from({ length: 24 }, (_, i) => w.q[cut - w.first + i] ?? 0);
  if (sum(past.slice(-12)) / 12 < MIN[w.set]) continue;
  S.tried++;
  const a = analyse(past, { years: 2, perCut: +perCut }); if (a.refuse) { const k = a.refuse.replace(/[\d.]+/g, "#").slice(0, 48); S.why[k] = (S.why[k] || 0) + 1; continue; }
  const row = (n, mid, range) => { const real = sum(next.slice(0, n)) * MONTH; return { up: next.slice(0, n).filter((v) => v > 0).length >= n * 0.8, mid, real, in: real >= range[0] && real <= range[1], low: real < range[0], flat: sum(past.slice(-12)) * MONTH * n / 12, wide: range[1] / range[0] }; };
  S.rows.push([row(12, a.next12, a.next12Range), row(24, a.remain, a.remainRange)]);
  if (dump) lines.push(JSON.stringify({ s: w.set, id: w.id, cut, n: a.n, sc: a.scatter, lb: a.lookback, h: a.hold, b: a.b, D: a.D, q: a.qi, r12: S.rows.at(-1)[0], r24: S.rows.at(-1)[1], near12: [a.next12Range[0] * a.margin / a.next12, a.next12Range[1] / a.margin / a.next12], near24: [a.remainRange[0] * a.margin / a.remain, a.remainRange[1] / a.margin / a.remain] }));
  }
}
if (dump) writeFileSync(dump, lines.join("\n"));
const pc = (v) => Math.round(v * 100) + "%", out = {};
for (const [name, S] of Object.entries(sets)) {
  console.log("\n" + name + ": tried " + S.tried + ", forecast " + S.rows.length + " (" + pc(S.rows.length / S.tried) + ")", S.why);
  for (const [j, label] of [[0, "12 months"], [1, "24 months"]]) for (const only of [false, true]) {
    const R = S.rows.map((r) => r[j]).filter((r) => !only || r.up), e = R.map((r) => Math.abs(r.mid / Math.max(r.real, r.mid / 1e3) - 1)), g = R.map((r) => Math.abs(r.flat / Math.max(r.real, r.flat / 1e3) - 1));
    const o = { n: R.length, inside: R.filter((r) => r.in).length / R.length, below: R.filter((r) => r.low).length / R.length, typicalError: med(e), noDecline: med(g), middleOverActual: med(R.map((r) => r.mid / Math.max(r.real, 1))), width: med(R.map((r) => r.wide)) };
    console.log("  " + label + (only ? ", kept producing" : ", every well    "), "n", o.n, "| inside", pc(o.inside), "below", pc(o.below), "| typical miss", pc(o.typicalError), "vs", pc(o.noDecline), "assuming no decline | middle/actual", o.middleOverActual.toFixed(2), "| high/low", o.width.toFixed(2)); (out[name] ||= {})[label + (only ? " up" : "")] = o;
  }
}
