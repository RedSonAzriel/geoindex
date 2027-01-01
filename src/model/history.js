// What GeoIndex held, and when. tools/history/record.mjs writes src/data/history.json from the git log; this file reads it. No DOM.
// A change is { d: day, set, id, name, f: field, a: before, b: after }. f "+" means the record appeared (a is absent) and "-" that it went (a is the whole record).
export const SETS = { basins: ["basins.js", "BASINS"], projects: ["projects.js", "PROJECTS"], leads: ["leads.js", "LEADS"], rounds: ["rounds.js", "ROUNDS"], licences: ["licences.js", "LICENCES"], rigs: ["rigs.js", "RIGS"] };
export const TYPE_OF = { basins: "basin", projects: "project", leads: "work", rounds: "round", licences: "licence", rigs: "rig" };
const key = (r) => r.id || r.name, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Dates a record was looked at change all the time without the facts changing, so they are left out.
const SKIP = ["checked"];

export function diff(set, was, is) {
  const A = new Map(was.map((r) => [key(r), r])), B = new Map(is.map((r) => [key(r), r])), out = [];
  for (const [id, r] of B) { const o = A.get(id); if (!o) { out.push({ set, id, name: r.name, f: "+" }); continue; } for (const f of new Set([...Object.keys(o), ...Object.keys(r)])) if (!SKIP.includes(f) && !same(o[f], r[f])) out.push({ set, id, name: r.name, f, a: o[f] === undefined ? null : o[f], b: r[f] === undefined ? null : r[f] }); }
  for (const [id, o] of A) if (!B.has(id)) out.push({ set, id, name: o.name, f: "-", a: o });
  return out;
}
// The records as GeoIndex held them at the end of a day: today's records with every later change undone.
export function asOf(set, now, changes, day) {
  const m = new Map(now.map((r) => [key(r), { ...r }]));
  for (const c of [...changes].reverse()) { if (c.set !== set || c.d <= day) continue; if (c.f === "+") m.delete(c.id); else if (c.f === "-") m.set(c.id, { ...c.a }); else { const r = m.get(c.id); if (r) { if (c.a === null) delete r[c.f]; else r[c.f] = c.a; } } }
  return [...m.values()];
}
// A short mark of a set of records, kept with the history so a test can tell when it was not brought up to date.
export function mark(rows) { let h = 5381; const s = JSON.stringify(rows, (k, v) => (SKIP.includes(k) ? undefined : v)); for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return s.length + "-" + h.toString(36); }
const WORDS = { capex: "cost, $ billion", output: "output", start: "start", stage: "stage", status: "stage", shares: "owners", operator: "operator", wells: "wells", done: "wells drilled", won: "contracts awarded", open: "what may be open", note: "note", notes: "notes", sources: "sources", source: "source", source_url: "source address", estimated_oil_mmbo: "oil estimate", estimated_gas_tcf: "gas estimate", steps: "timetable", blocks: "blocks", to: "end of hire", from: "start of hire", customer: "customer" };
export const wordOf = (f) => WORDS[f] || f.replace(/_/g, " ");
const show = (v) => { if (v === null || v === undefined || v === "") return "nothing"; if (typeof v !== "object") return String(v); if ("p50" in v) return v.p50 === null ? "nothing" : [v.p90, v.p50, v.p10].join(" / "); if (Array.isArray(v) && v.length && v.every((x) => Array.isArray(x) && x.length === 2 && typeof x[1] === "number")) return v.map((x) => x[0] + " " + x[1] + "%").join(", "); return null; };
// One change in words. Long or nested values are not spelled out.
export function inWords(c) {
  if (c.f === "+") return "Added to GeoIndex"; if (c.f === "-") return "Removed"; const a = show(c.a), b = show(c.b), w = wordOf(c.f), W = w[0].toUpperCase() + w.slice(1);
  return a !== null && b !== null && a.length < 140 && b.length < 140 ? W + ": " + a + " became " + b : W + " updated";
}
