// Replays a past upset from a plant's own recorded data (a historian export saved as CSV). Everything stays in the browser. No DOM.
export const NEEDS = [
  ["water", "Water level", /(lic|lt|li)[-_ ]?\d*.*(int|wat)|water.?level|interface/i], ["oil", "Oil level", /oil.?level|(lic|lt|li)[-_ ]?\d*.*oil|total.?level/i], ["gas", "Pressure", /press|^p(ic|t|i)[-_ ]?\d+(\.pv)?$/i],
  ["waterOp", "Signal to the water valve", /wat.*(op|out|signal|cmd|command)/i], ["waterPos", "Water valve position", /wat.*(pos|zt|zi|travel|feedback)/i],
  ["oilOp", "Signal to the oil valve", /oil.*(op|out|signal|cmd|command)/i], ["oilPos", "Oil valve position", /oil.*(pos|zt|zi|travel|feedback)/i],
  ["gasOp", "Signal to the gas valve", /(gas|press).*(op|out|signal|cmd|command)/i], ["gasPos", "Gas valve position", /(gas|press).*(pos|zt|zi|travel|feedback)/i]
];
const split = (line, sep) => { const out = []; let cur = "", q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; } else if (c === sep && !q) { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out.map((x) => x.trim()); };
const toTime = (v) => (/^-?\d+(\.\d+)?$/.test(v) ? +v : Date.parse(v) / 1000);
export const MAX_ROWS = 200000;
export function parse(text) {
  const lines = String(text).replace(/^\ufeff/, "").split(/\r\n|\n|\r/).filter((l) => l.trim()); if (lines.length < 4) return { bad: "The file needs a heading row and at least three rows of readings." };
  const sep = [",", ";", "\t"].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0], cols = split(lines[0], sep); if (cols.length < 2) return { bad: "Only one column was found. Save the file as CSV." };
  const raw = lines.slice(1, MAX_ROWS + 1).map((l) => split(l, sep)), at = cols.findIndex((_, i) => raw.slice(0, 20).every((r) => isFinite(toTime(r[i] || "x")) && r[i] !== "")); if (at < 0) return { bad: "No column holds a time in every row." };
  const rows = raw.map((r) => ({ t: toTime(r[at] || "x"), v: r.map((x) => (x === "" ? NaN : Number(sep === ";" ? x.replace(",", ".") : x))) })).filter((r) => isFinite(r.t)).sort((a, b) => a.t - b.t); if (rows.length < 3 || rows[rows.length - 1].t === rows[0].t) return { bad: "The times in this file do not move forward." };
  const numeric = cols.map((_, i) => i !== at && rows.filter((r) => isFinite(r.v[i])).length > rows.length / 2);
  return { cols, time: at, clock: rows[0].t > 1e8, rows, numeric, cut: lines.length - 1 > MAX_ROWS };
}
// First guess at which column is which, from its name. Each column is used once. The reader confirms.
export function guess(f) { const used = new Set(), map = {}; for (const [k, , re] of [...NEEDS].sort((a, b) => /Op|Pos/.test(b[0]) - /Op|Pos/.test(a[0]))) { const i = f.cols.findIndex((c, j) => f.numeric[j] && !used.has(j) && re.test(c)); if (i >= 0) { used.add(i); map[k] = i; } } return map; }
// The readings in force at a moment: the last good value of each column.
export function at(f, map, t) { let a = 0, b = f.rows.length - 1; while (a < b) { const m = Math.ceil((a + b) / 2); if (f.rows[m].t <= t) a = m; else b = m - 1; } const o = { t }; for (const k in map) { let i = a; while (i > 0 && !isFinite(f.rows[i].v[map[k]])) i--; const v = f.rows[i].v[map[k]]; if (isFinite(v)) o[k] = v; } return o; }
// A valve that ignored its signal: the position stayed within 1 while the signal moved by 10 or more. Longest first.
export function findStuck(f, map) {
  const out = [];
  for (const k of ["water", "oil", "gas"]) { const o = map[k + "Op"], p = map[k + "Pos"]; if (o === undefined || p === undefined) continue; const R = f.rows.filter((r) => isFinite(r.v[o]) && isFinite(r.v[p]));
    for (let i = 0; i < R.length; ) { let j = i, lo = R[i].v[p], hi = lo, a = R[i].v[o], b = a; while (j + 1 < R.length) { const v = R[j + 1].v[p]; if (Math.max(hi, v) - Math.min(lo, v) > 1) break; lo = Math.min(lo, v); hi = Math.max(hi, v); j++; a = Math.min(a, R[j].v[o]); b = Math.max(b, R[j].v[o]); }
      if (b - a >= 10) { const s = R.slice(i, j + 1).find((r) => Math.abs(r.v[o] - r.v[p]) > 3) || R[i]; out.push({ valve: k, from: s.t, to: R[j].t, signal: [a, b], held: (lo + hi) / 2 }); } i = Math.max(j, i + 1); } }
  return out.sort((x, y) => y.to - y.from - (x.to - x.from));
}
export function toCsv(history) { return "time_s,water level,oil level,pressure bar,water valve signal op,water valve position,oil valve signal op,oil valve position,gas valve signal op,gas valve position\n" + history.map((h) => [h.t, h.water, h.oil, h.gas, h.waterOp, h.waterPos, h.oilOp, h.oilPos, h.gasOp, h.gasPos].map((x) => Math.round(x * 100) / 100).join(",")).join("\n") + "\n"; }
