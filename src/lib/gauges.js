// Finds sensor readings that cannot be right: dead, stuck, jumping and impossible values. No DOM. Our own code.
// It judges the reading, not the well: a real sudden change can look like a fault, so every finding says why it was raised.
const med = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
export const KINDS = { dead: "Reads zero while the well runs", stuck: "Stuck on one value", jump: "One-off jump", impossible: "Below zero", gone: "Stops reporting while the well runs" };

// v: readings, null when empty. on: true when the well was running that day, or null when that is not known.
// Returns episodes { kind, from, to, days, value } by row number, in time order.
export function checkSensor(v, on = null, { stuckDays = 5, goneDays = 5, volume = false } = {}) {
  const n = v.length, out = [], used = new Uint8Array(n), good = v.filter((x) => x !== null && x > 0); if (good.length < 30) return out;
  const add = (kind, from, to) => { for (let i = from; i <= to; i++) used[i] = 1; out.push({ kind, from, to, days: to - from + 1, value: v[from] }); };
  const runs = (test, least, kind) => { for (let i = 0; i < n; i++) { if (used[i] || !test(i, i)) continue; let j = i; while (j + 1 < n && !used[j + 1] && test(j + 1, i)) j++; if (j - i + 1 >= least) add(kind, i, j); i = j; } };
  const running = (i) => on === null || on[i];
  runs((i) => v[i] !== null && v[i] < 0, 1, "impossible");
  if (!volume) runs((i) => v[i] === 0 && on !== null && on[i], 1, "dead"); // a well can truly make no water or gas
  runs((i, a) => running(i) && v[i] !== null && v[i] !== 0 && v[i] === v[a], stuckDays, "stuck"); // steady readings in a shut-in well are normal
  // Empty readings only count once the sensor has worked, and only while the well runs.
  const first = v.findIndex((x) => x !== null && x > 0); runs((i) => i > first && v[i] === null && on !== null && on[i], goneDays, "gone");
  if (volume) return out.sort((a, b) => a.from - b.from); // produced volumes really do swing from day to day
  // A jump is a day far from the days on both sides, which agree with each other. The size is judged against the sensor's own daily wobble.
  const idx = []; for (let i = 0; i < n; i++) if (!used[i] && v[i] !== null && v[i] > 0 && running(i)) idx.push(i);
  const step = []; for (let k = 1; k < idx.length; k++) step.push(Math.abs(v[idx[k]] - v[idx[k - 1]]));
  const level = med(idx.map((i) => v[i])), wob = Math.max(1.4826 * med(step), level * 0.002);
  for (let k = 3; k < idx.length - 3; k++) {
    const i = idx[k], near = [-3, -2, -1, 1, 2, 3].map((d) => idx[k + d]); if (idx[k + 3] - idx[k - 3] > 12) continue;
    const l = med(near.slice(0, 3).map((q) => v[q])), r = med(near.slice(3).map((q) => v[q])), off = Math.abs(v[i] - (l + r) / 2);
    if (off > Math.max(12 * wob, 0.15 * Math.abs((l + r) / 2)) && Math.abs(l - r) < off / 4) add("jump", i, i);
  }
  return out.sort((a, b) => a.from - b.from);
}

// The latest state of a sensor in plain words: is it working on the last days the well ran?
export function health(v, found, on = null) {
  let last = v.length - 1; if (on) while (last >= 0 && !on[last]) last--; if (last < 0) return { state: "unknown", text: "The well never ran in this file." };
  const now = found.find((f) => f.from <= last && f.to >= last && f.kind !== "jump"); if (now) {
    // Go back over days the well was off, to when the sensor last gave a good reading.
    let since = now.from; for (let i = now.from - 1; i >= 0; i--) { const f = found.find((e) => e.kind === now.kind && e.from <= i && e.to >= i); if (f) { since = f.from; i = f.from; } else if (!on || on[i]) break; }
    return { state: "failed", since, text: KINDS[now.kind] };
  }
  const recent = found.filter((f) => f.to >= last - 90), days = recent.reduce((s, f) => s + f.days, 0);
  return days >= 5 ? { state: "watch", text: days + " bad days in the last 90" } : { state: "ok", text: "Reading normally" };
}

// Reads a table from parseTable (decline.js) into wells. Each row is one day or one reading, in time order.
const VOLUME = /vol|prod|bbl|mcf|sm3|oil|water(?!.*(temp|press))|gas(?!.*(temp|press))|inj/i, ONSTREAM = /on.?stream|uptime|hours|hrs/i;
export function readGauges(t) {
  const num = (x) => { const s = (x ?? "").replace(/[,\s]/g, ""); return s === "" || /^(nan|null|-999(\.0+|\.25)?)$/i.test(s) || !isFinite(+s) ? null : +s; };
  const cols = t.head.map((_, i) => i), isDate = (i) => t.dates.includes(i), filled = (i) => t.rows.filter((r) => (r[i] ?? "") !== "").length;
  const numeric = cols.filter((i) => !isDate(i) && filled(i) > 0 && t.rows.filter((r) => num(r[i]) !== null).length > 0.9 * filled(i));
  const text = cols.filter((i) => !isDate(i) && !numeric.includes(i)).map((i) => [i, new Set(t.rows.map((r) => r[i] ?? "")).size]), by = text.filter(([, n]) => n > 1 && n <= 60).sort((a, b) => a[1] - b[1]);
  const well = text.find(([i, n]) => /well|bore/i.test(t.head[i]) && n > 1 && n <= 200) || null, on = numeric.find((i) => ONSTREAM.test(t.head[i])) ?? null, date = t.dates[0];
  const groups = new Map(); t.rows.forEach((r) => { const k = well ? r[well[0]] || "No name" : "This well"; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }); void by;
  return { onName: on === null ? null : t.head[on], wells: [...groups].map(([name, rows]) => {
    // Hours on stream: a day counts as running from 20 hours, so start-up and shut-down days are not judged. A share or a yes/no works too.
    const h = on === null ? null : rows.map((r) => num(r[on])), top = h ? Math.max(...h.map((x) => x || 0)) : 0, run = h ? h.map((x) => x !== null && x >= top * 0.8 && x > 0) : null;
    const sensors = numeric.filter((i) => i !== on && !/code|id$|number|year|month/i.test(t.head[i])).map((i) => { const v = rows.map((r) => num(r[i])), volume = VOLUME.test(t.head[i]), found = checkSensor(v, run, { volume }); return { name: t.head[i], v, volume, found, health: health(v, found, run) }; }).filter((s) => s.v.some((x) => x > 0));
    return { name, dates: rows.map((r) => r[date] ?? ""), run, sensors };
  }).filter((w) => w.sensors.length) };
}

// A made-up well with three faults, for the page.
export function exampleGauges() {
  const out = ["date,hours_on_stream,downhole_pressure_bar,downhole_temp_c,wellhead_pressure_bar"], nz = (k, m) => Math.sin(k * m) * Math.cos(k * k * 0.37);
  for (let k = 0; k < 420; k++) { const d = new Date(Date.UTC(2025, 0, 1 + k)).toISOString().slice(0, 10), off = k >= 150 && k < 162; out.push([d, off ? 0 : 24, k >= 330 ? 0 : (off ? 292 : 262 - k * 0.05 + nz(k, 1.3)).toFixed(2), k >= 210 && k < 232 ? "101.40" : (off ? 96 : 101 - k * 0.004 + 0.2 * nz(k, 2.1)).toFixed(2), off ? "3.10" : k === 95 ? "71.00" : (42 - k * 0.02 + 0.6 * nz(k, 0.7)).toFixed(2)].join(",")); }
  return out.join("\n");
}
