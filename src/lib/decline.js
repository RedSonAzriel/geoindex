// Fits a decline curve to one well's monthly production and looks back to see how well that would have worked. No DOM.
// Methods: Arps (1945) decline, change points by penalised least squares, Huber robust fitting, hold-out testing. See docs/private-tools.md.
export const MONTH = 30.4375;
export const rate = (q, D, b, t) => b < 1e-6 ? q * Math.exp(-D * t) : q * Math.exp(-Math.log1p(b * D * t) / b);
export const cum = (q, D, b, t) => b < 1e-6 ? q / D * (1 - Math.exp(-D * t)) : Math.abs(b - 1) < 1e-6 ? q / D * Math.log1p(D * t) : q / (D * (1 - b)) * (1 - Math.pow(1 + b * D * t, 1 - 1 / b));
const median = (a) => { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const GOLD = (Math.sqrt(5) - 1) / 2;
function golden(f, lo, hi, steps) { for (let i = 0; i < steps; i++) { const m = hi - GOLD * (hi - lo), p = lo + GOLD * (hi - lo); if (f(m) < f(p)) hi = p; else lo = m; } return (lo + hi) / 2; }

// Squared error left after the best quadratic through the points [k, log rate].
function leftOver(pts) {
  const n = pts.length, mid = pts.reduce((s, p) => s + p[0], 0) / n, S = [0, 0, 0, 0, 0], T = [0, 0, 0];
  pts.forEach(([k, y]) => { const u = (k - mid) / 10; let p = 1; for (let i = 0; i < 5; i++) { S[i] += p; if (i < 3) T[i] += p * y; p *= u; } });
  const A = [[S[0], S[1], S[2], T[0]], [S[1], S[2], S[3], T[1]], [S[2], S[3], S[4], T[2]]];
  for (let i = 0; i < 3; i++) {
    let best = i; for (let r = i + 1; r < 3; r++) if (Math.abs(A[r][i]) > Math.abs(A[best][i])) best = r;
    [A[i], A[best]] = [A[best], A[i]];
    for (let r = 0; r < 3; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 4; c++) A[r][c] -= f * A[i][c]; }
  }
  const c = [0, 1, 2].map((i) => A[i][3] / A[i][i]);
  return pts.reduce((s, [k, y]) => { const u = (k - mid) / 10; return s + (y - c[0] - c[1] * u - c[2] * u * u) ** 2; }, 0);
}

// The last stretch in which the well behaved in one way. q[k] is the rate in month k; 0 is shut in and null is no data.
export function lastPeriod(q, perCut = 30) {
  let from = 0, run = 0;
  q.forEach((v, k) => { if (v > 0) run = 0; else if (++run >= 3) from = k + 1; });
  const all = q.map((v, k) => [k, v]).filter(([k, v]) => k >= from && v > 0).map(([k, v]) => [k, Math.log(v)]), spikes = [];
  const pts = all.filter(([k, y], i) => {
    if (i < 3 || i > all.length - 4) return true;
    const l = median(all.slice(i - 3, i).map((p) => p[1])), r = median(all.slice(i + 1, i + 4).map((p) => p[1]));
    if (Math.abs(y - (l + r) / 2) > 0.7 && Math.abs(l - r) < 0.35) { spikes.push(k); return false; }
    return true;
  });
  const n = pts.length; if (n < 4) return { pts, spikes };
  const bends = []; for (let i = 2; i < n; i++) bends.push(Math.abs(pts[i][1] - 2 * pts[i - 1][1] + pts[i - 2][1]));
  const s = Math.max(0.05, 1.4826 * median(bends) / Math.sqrt(6)), price = perCut * Math.log(n), cost = [0], cut = [0];
  for (let j = 1; j <= n; j++) {
    cost[j] = Infinity;
    for (let i = 0; i <= j - 4; i++) if (isFinite(cost[i])) { const c = cost[i] + leftOver(pts.slice(i, j)) / (s * s) + price; if (c < cost[j]) { cost[j] = c; cut[j] = i; } }
  }
  let last = pts.slice(cut[n]);
  // A stretch that opens with a build-up starts at its highest 3-month median.
  let peak = 0, top = -Infinity; last.forEach((_, i) => { const m = median(last.slice(Math.max(0, i - 1), i + 2).map((p) => p[1])); if (m > top + 1e-12) { top = m; peak = i; } });
  if (peak > 1) last = last.slice(peak);
  return { pts: last, spikes };
}

// pts: [months since the start, log rate]. Fits log rate, so a high early month does not outweigh the rest.
export function fit(pts, fixedB = null) {
  const at = (D, b) => {
    const r = pts.map(([t, y]) => y + (b < 1e-6 ? D * t : Math.log1p(b * D * t) / b)); let a = median(r);
    for (let i = 0; i < 6; i++) { let sw = 0, s = 0; for (const v of r) { const e = Math.abs(v - a), w = e <= 0.15 ? 1 : 0.15 / e; sw += w; s += w * v; } a = s / sw; }
    return [r.reduce((s, v) => { const e = Math.abs(v - a); return s + (e <= 0.15 ? e * e / 2 : 0.15 * (e - 0.075)); }, 0), a];
  };
  const L = Math.log(1e-4), H = Math.log(0.5), N = 60;
  const forB = (b) => {
    let best = [Infinity, L]; for (let i = 0; i <= N; i++) { const l = L + (H - L) * i / N, c = at(Math.exp(l), b)[0]; if (c < best[0]) best = [c, l]; }
    const D = Math.exp(golden((l) => at(Math.exp(l), b)[0], Math.max(L, best[1] - (H - L) / N), Math.min(H, best[1] + (H - L) / N), 18)), [c, a] = at(D, b);
    return { c, D, b, qi: Math.exp(a) };
  };
  if (fixedB !== null) return forB(fixedB);
  let best = null; for (let i = 0; i <= 20; i++) { const r = forB(i / 20); if (!best || r.c < best.c) best = r; }
  const r = forB(golden((b) => forB(b).c, Math.max(0, best.b - 0.05), Math.min(1, best.b + 0.05), 10)); return r.c < best.c ? r : best;
}

const total = (f, from, months, limit = 0) => { let v = 0, n = 0; for (let k = 0; k < months; k++) { const r = rate(f.qi, f.D, f.b, from + k); if (r < limit) break; v += r * MONTH; n++; } return [v, n]; };
// start: a month the visitor chose, or null to find it. limit: the lowest useful rate. Returns { refuse } with a reason, or the forecast.
export function analyse(q, { limit = 0, start = null, years = 30, perCut = 30 } = {}) {
  if (q.length < 3 || q.slice(-3).every((v) => !(v > 0))) return { refuse: "The last three months show no production, so there is no decline to carry forward.", pts: [], spikes: [] };
  const found = lastPeriod(q, perCut), pts = start === null ? found.pts : q.map((v, k) => [k, v]).filter(([k, v]) => k >= start && v > 0 && !found.spikes.includes(k)).map(([k, v]) => [k, Math.log(v)]);
  const out = { start: pts.length ? pts[0][0] : q.length - 1, n: pts.length, spikes: found.spikes };
  if (pts.length < 12) return { ...out, refuse: "The last steady stretch has only " + pts.length + " producing months. At least 12 are needed." };
  const t0 = pts[0][0], loc = pts.map(([k, y]) => [k - t0, y]), f = fit(loc), end = loc[loc.length - 1][0];
  if (1 - rate(1, f.D, f.b, end) < 0.1) return { ...out, refuse: "The rate falls by less than 10% over this stretch, so there is no clear decline to carry forward." };
  if (f.D > 0.499) return { ...out, refuse: "The rate falls faster than this method can fit." };
  const hold = Math.min(12, Math.floor(loc.length / 3)), test = loc.slice(-hold), old = fit(loc.slice(0, -hold));
  const was = test.reduce((s, p) => s + Math.exp(p[1]), 0), said = test.reduce((s, p) => s + rate(old.qi, old.D, old.b, p[0]), 0), lookback = said / was;
  if (lookback > 1.5 || lookback < 1 / 1.5) return { ...out, hold, lookback, refuse: "Tested on the last " + hold + " months, this method would have been " + (lookback > 1 ? Math.round((lookback - 1) * 100) + "% too high" : Math.round((1 - lookback) * 100) + "% too low") + ". That is too far out to trust." };
  const T = q.length - t0, max = years * 12, typical = (g) => Math.sqrt(2 * g.c / loc.length), near = [];
  for (let i = 0; i <= 20; i++) { const g = fit(loc, i / 20); if (typical(g) <= Math.max(1.25 * typical(f), 0.03)) near.push(g); }
  // How far out real wells turned out to be, as a factor. It grows with this well's own scatter and with its look-back error. Set on real wells by
  // tools/decline/test.mjs so that about four in five end up inside, and a quarter wider beyond the first year.
  const wide = Math.max(0.08, 1.5 * Math.max(typical(f), Math.abs(Math.log(lookback)))), m = Math.exp(wide), mLong = Math.exp(1.25 * wide), span = (g, k) => { const v = near.concat(f).map(g); return [Math.min(...v) / k, Math.max(...v) * k]; };
  const [remain, months] = total(f, T, max, limit);
  return { ...out, scatter: typical(f), qi: f.qi, D: f.D, b: f.b, T, hold, lookback, margin: m, marginLong: mLong, near, next12: total(f, T, 12)[0], next12Range: span((g) => total(g, T, 12)[0], m), remain, months, reachesLimit: months < max, remainRange: span((g) => total(g, T, max, limit)[0], mLong),
    yearlyDrop: 1 - rate(1, f.D, f.b, T + 12) / rate(1, f.D, f.b, T), capped: f.b > 0.995 };
}

// ---- Reading the file ----
const NAMES = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
// Returns [year, month 0-11] or null. order: "mdy" or "dmy", used only for dates like 03/04/2024.
export function readDate(s, order) {
  s = String(s).trim().replace(/[T ]\d{1,2}:\d{2}.*$/, ""); let m, y, mo;
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/))) { y = +m[1]; mo = +m[2]; }
  else if ((m = s.match(/^(\d{4})(\d{2})(\d{2})?$/))) { y = +m[1]; mo = +m[2]; }
  else if ((m = s.match(/^(?:\d{1,2}[-/ .])?([A-Za-z]{3})[a-z]*[-/ .,]*(\d{4}|\d{2})$/))) { y = +m[2]; mo = NAMES.indexOf(m[1].toLowerCase()) + 1; }
  else if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/))) { y = +m[3]; mo = order === "dmy" ? +m[2] : +m[1]; const day = order === "dmy" ? +m[1] : +m[2]; if (day < 1 || day > 31) return null; }
  else if ((m = s.match(/^(\d{1,2})[-/](\d{4})$/))) { y = +m[2]; mo = +m[1]; }
  if (y < 100) y += y > 50 ? 1900 : 2000;
  return mo >= 1 && mo <= 12 && y > 1900 && y < 2101 ? [y, mo - 1] : null;
}
export function dateOrder(cells) { // "mdy", "dmy", or null when both readings work and give different months
  const pairs = cells.map((s) => String(s).trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}\b/)).filter(Boolean); if (!pairs.length) return "mdy";
  if (pairs.some((m) => +m[1] > 12)) return "dmy"; if (pairs.some((m) => +m[2] > 12)) return "mdy"; return pairs.every((m) => m[1] === m[2]) ? "mdy" : null;
}
export function parseTable(text) {
  const lines = text.replace(/^\ufeff/, "").split(/\r\n|\n|\r/).filter((l) => l.trim()); if (lines.length < 2) throw new Error("This file has no rows to read.");
  const sep = [",", ";", "\t"].sort((a, b) => lines[0].split(b).length - lines[0].split(a).length)[0];
  const cells = (l) => { const out = []; let cur = "", q = false; for (let i = 0; i < l.length; i++) { const c = l[i]; if (c === '"') { if (q && l[i + 1] === '"') { cur += c; i++; } else q = !q; } else if (c === sep && !q) { out.push(cur.trim()); cur = ""; } else cur += c; } out.push(cur.trim()); return out; };
  const head = cells(lines[0]); if (head.length < 2) throw new Error("This file needs at least two columns: a date and a production figure.");
  const rows = lines.slice(1).map(cells);
  const looks = (i, f) => rows.slice(0, 50).filter((r) => f(r[i] === undefined ? "" : r[i])).length / Math.min(50, rows.length);
  const isNum = (v) => v !== "" && isFinite(+v.replace(/[,\s]/g, ""));
  const idx = head.map((_, i) => i), date = idx.filter((i) => looks(i, (v) => readDate(v, "mdy") || readDate(v, "dmy")) > 0.8), nums = idx.filter((i) => !date.includes(i) && looks(i, (v) => v === "" || isNum(v)) > 0.8);
  if (!date.length) throw new Error("No column of dates was found. Use dates such as 2024-03 or 2024-03-31."); if (!nums.length) throw new Error("No column of numbers was found.");
  return { head, rows, dates: date, numbers: nums, value: nums.find((i) => /oil|gas|prod|rate|vol/i.test(head[i])) ?? nums[0] };
}
// kind: "volume" (a month's total) or "rate" (a daily average). Returns { q: rate per day by month, first: [year, month] }.
export function monthly(table, { date, value, kind, order }) {
  const got = new Map(), bad = [];
  table.rows.forEach((r, i) => {
    const d = readDate(r[date] ?? "", order), raw = (r[value] ?? "").replace(/[,\s]/g, ""), v = raw === "" ? null : +raw;
    if (!d || (v !== null && !(v >= 0 && isFinite(v)))) { bad.push(i + 2); return; }
    const k = d[0] * 12 + d[1]; if (got.has(k)) throw new Error("Two rows cover the same month (row " + (i + 2) + "). This tool reads one well with one row a month.");
    got.set(k, v === null ? null : kind === "volume" ? v / new Date(Date.UTC(d[0], d[1] + 1, 0)).getUTCDate() : v);
  });
  if (bad.length) throw new Error("These rows could not be read: " + bad.slice(0, 5).join(", ") + (bad.length > 5 ? " and " + (bad.length - 5) + " more" : "") + ".");
  const ks = [...got.keys()], lo = Math.min(...ks), hi = Math.max(...ks); if (hi - lo > 1500) throw new Error("The dates cover more than 125 years. Check the date column.");
  return { first: [Math.floor(lo / 12), lo % 12], q: Array.from({ length: hi - lo + 1 }, (_, i) => got.has(lo + i) ? got.get(lo + i) : null) };
}
export const monthName = (first, k) => { const m = first[0] * 12 + first[1] + k; const n = NAMES[((m % 12) + 12) % 12]; return n[0].toUpperCase() + n.slice(1) + " " + Math.floor(m / 12); };

// Made-up well for the page: falls by about a third in its first year, with uneven months, one shut-in and a workover.
export function exampleCsv() {
  const rows = ["month,oil_bbl"];
  for (let k = 0; k < 78; k++) { const y = 2020 + Math.floor(k / 12), m = k % 12, days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), r = k < 28 ? rate(620, 0.045, 0.4, k) : k < 32 ? 0 : rate(540, 0.05, 0.6, k - 32); rows.push(y + "-" + String(m + 1).padStart(2, "0") + "," + Math.round(r * Math.exp(0.05 * Math.sin(k * k)) * days)); }
  return rows.join("\n");
}
