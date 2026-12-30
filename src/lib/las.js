// Reads LAS 1.2 and 2.0 well log files. No DOM, no dependencies. Nothing leaves the caller.
// Returns { version, wrap, nullValue, well: [{ name, unit, value, note }], curves: [{ name, unit, note, data }], depth, warnings }.
// depth is the first curve. Missing readings become null. Throws an Error with a plain message when a file cannot be read.
export const MAX_BYTES = 10 * 1024 * 1024;

function item(line) { // MNEM.UNIT  VALUE : DESCRIPTION. The description follows the last colon, because values can hold times.
  const dot = line.indexOf("."); if (dot < 1) return null;
  const rest = line.slice(dot + 1), colon = rest.lastIndexOf(":"), body = colon < 0 ? rest : rest.slice(0, colon), sp = body.search(/\s/);
  return { name: line.slice(0, dot).trim(), unit: (sp < 0 ? body : body.slice(0, sp)).trim(), value: (sp < 0 ? "" : body.slice(sp)).trim(), note: colon < 0 ? "" : rest.slice(colon + 1).trim() };
}

export function parseLas(text) {
  if (text.length > MAX_BYTES) throw new Error("This file is larger than 10 MB.");
  const out = { version: null, wrap: false, nullValue: -999.25, well: [], curves: [], params: [], warnings: [] }, numbers = [], rows = [];
  let part = "";
  for (const raw of text.replace(/^\ufeff/, "").split(/\r\n|\n|\r/)) {
    const line = raw.trim();
    if (!line || line[0] === "#") continue;
    if (line[0] === "~") { part = (line[1] || "").toUpperCase(); continue; }
    if (part === "A") { const v = line.split(/[\s,]+/).map(Number); numbers.push(...v); rows.push(v.length); continue; }
    if (part === "O") continue;
    const m = item(line); if (!m) continue;
    if (part === "V") { if (/^vers/i.test(m.name)) out.version = m.value; if (/^wrap/i.test(m.name)) out.wrap = /^y/i.test(m.value); }
    else if (part === "W") { out.well.push(m); if (/^null$/i.test(m.name) && m.value !== "" && isFinite(+m.value)) out.nullValue = +m.value; }
    else if (part === "C") out.curves.push({ name: m.name, unit: m.unit, note: m.note, data: [] });
    else if (part === "P") out.params.push(m);
  }
  if (out.version && parseFloat(out.version) >= 3) throw new Error("This is a LAS 3 file. Only LAS 1.2 and 2.0 can be read.");
  if (!out.curves.length) throw new Error("No curves were found. Is this a LAS file?");
  const n = out.curves.length;
  if (!numbers.length) throw new Error("The file lists curves but holds no readings.");
  if (!out.wrap && rows.some((r) => r !== n)) throw new Error("Some rows do not have " + n + " values, one for each curve, so the readings cannot be lined up safely.");
  if (numbers.length % n) throw new Error("The number of readings does not match the " + n + " curves.");
  let bad = 0;
  numbers.forEach((v, i) => { const ok = isFinite(v); if (!ok) bad++; out.curves[i % n].data.push(!ok || Math.abs(v - out.nullValue) < 1e-6 ? null : v); });
  if (bad) out.warnings.push(bad + " readings were not numbers and were left out.");
  out.depth = out.curves[0];
  if (out.depth.data.some((d) => d === null)) throw new Error("Some rows have no depth.");
  if (out.depth.data.length > 1 && out.depth.data[0] > out.depth.data[out.depth.data.length - 1]) out.curves.forEach((c) => c.data.reverse());
  return out;
}
export function wellName(l) { const f = (k) => (l.well.find((m) => m.name.toUpperCase() === k) || {}); return f("WELL").value || f("WELL").note || "Unnamed well"; }

// The range that holds 98% of the readings, so one spike does not flatten the curve.
export function limits(data) {
  const v = data.filter((x) => x !== null).sort((a, b) => a - b); if (!v.length) return null;
  const lo = v[Math.floor((v.length - 1) * 0.01)], hi = v[Math.ceil((v.length - 1) * 0.99)];
  return lo === hi ? [lo - 1, hi + 1] : [lo, hi];
}
// At most `steps` depth bins, each with its lowest and highest reading, so thin beds survive when a long log is drawn small.
export function thin(depth, data, steps = 700) {
  const size = Math.max(1, Math.ceil(data.length / steps)), out = [];
  for (let i = 0; i < data.length; i += size) {
    let lo = null, hi = null, at = i;
    for (let j = i; j < Math.min(data.length, i + size); j++) if (data[j] !== null) { if (lo === null || data[j] < lo) lo = data[j]; if (hi === null || data[j] > hi) hi = data[j]; at = j; }
    out.push(lo === null ? null : [depth[at], lo, hi]);
  }
  return out;
}
