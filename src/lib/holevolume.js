// Hole volume, cement volume and washout from a caliper curve. Our own code from plain geometry. No DOM.
const IN = 0.0254, FT = 0.3048;
export const BBL = 6.2898108, FT3 = 35.3146667;
export const lengthUnit = (u) => { const s = String(u || "").trim().toLowerCase().replace(/\.$/, ""); return /^(m|metre|metres|meter|meters)$/.test(s) ? 1 : /^(f|ft|feet|foot)$/.test(s) ? FT : null; };
export const sizeUnit = (u) => { const s = String(u || "").trim().toLowerCase().replace(/\.$/, ""); return /^(in|inch|inches|")$/.test(s) ? IN : s === "mm" ? 0.001 : s === "cm" ? 0.01 : /^(m)$/.test(s) ? 1 : null; };

// Curves that look like a caliper, best guess first.
export const calipers = (curves) => curves.filter((c) => /^(cal|hcal|cali|caliper|c1|c2|cal[sxyi12].*|dcal.*|lcal|acal)$/i.test(c.name) && !/^dcal/i.test(c.name));

// depth and caliper: arrays of the same length. depthM, calM: metres per unit. bit and casing: inches (casing null for none).
// from, to: in the log's own depth unit. A stretch with a missing reading at either end is left out and reported, never filled in.
export function holeVolume({ depth, cal, depthM, calM, bit, casing = null, from = -Infinity, to = Infinity }) {
  const area = (d) => Math.PI / 4 * d * d, B = bit * IN, C = casing === null ? null : casing * IN;
  let hole = 0, length = 0, missing = 0, annulus = 0, tight = 0, washed = 0, max = 0;
  const lo = Math.min(from, to), hi = Math.max(from, to);
  for (let i = 1; i < depth.length; i++) {
    let a = depth[i - 1], b = depth[i], x = cal[i - 1], y = cal[i];
    if (a > b) { [a, b] = [b, a]; [x, y] = [y, x]; }
    const s = Math.max(a, lo), e = Math.min(b, hi); if (!(e > s)) continue;
    const dz = (e - s) * depthM;
    if (!(x > 0 && y > 0 && isFinite(x) && isFinite(y))) { missing += dz; continue; }
    // Area is taken as a straight line between the two readings, so part of a step can be used at the ends of the range.
    const Ax = area(x * calM), Ay = area(y * calM), at = (d) => Ax + (Ay - Ax) * (d - a) / (b - a), mean = (at(s) + at(e)) / 2;
    hole += mean * dz; length += dz; max = Math.max(max, x * calM, y * calM);
    if (mean > area(B * 1.1)) washed += dz;
    if (C !== null) { const gap = mean - area(C); if (gap > 0) annulus += gap * dz; else tight += dz; }
  }
  if (!length) return null;
  const bitVol = area(B) * length;
  return { hole, bit: bitVol, extra: hole - bitVol, volumePct: hole / bitVol - 1, meanDiameter: Math.sqrt(hole / length * 4 / Math.PI) / IN, maxDiameter: max / IN, washedShare: washed / length, length, missing, annulus: C === null ? null : annulus, tight };
}
