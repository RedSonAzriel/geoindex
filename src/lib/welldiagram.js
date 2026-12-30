// Checks and measures a cased well so it can be drawn. No DOM, no dependencies. Depths in feet, diameters in inches.
// Our own code. The idea of drawing a well from a short parts list came from wellArchitectureDesign (Rahmat Ashari, MIT).
//
// casings: [{ name, od, id, top, base, hole, cement }]  hole: bit diameter. cement: depth of the top of cement, or null for none.
// tubing: { od, id, base } or null. packers: [depth, ...], sealing the tubing against the casing around it.
export const FT3_PER_BBL = 5.614583;
const num = (v) => typeof v === "number" && isFinite(v);
// Barrels between two diameters over a length: pi/4 x (D^2 - d^2) in square inches, / 144 for square feet.
export const annulusBbl = (outer_in, inner_in, length_ft) => Math.PI / 4 * (outer_in * outer_in - inner_in * inner_in) / 144 * length_ft / FT3_PER_BBL;

export function checkWell(w) {
  const bad = [], c = w.casings;
  if (!c.length) bad.push("Add at least one casing.");
  c.forEach((p, i) => {
    const n = p.name || "Casing " + (i + 1);
    if (![p.od, p.id, p.top, p.base, p.hole].every(num)) { bad.push(n + ": fill in every number."); return; }
    if (p.id <= 0 || p.id >= p.od) bad.push(n + ": the inside diameter must be smaller than the outside.");
    if (p.top < 0 || p.top >= p.base) bad.push(n + ": the top must be above the base.");
    if (p.hole <= p.od) bad.push(n + ": the hole must be wider than the pipe.");
    if (p.cement !== null && !(num(p.cement) && p.cement >= p.top && p.cement < p.base)) bad.push(n + ": the cement must start between the pipe's top and its base.");
  });
  if (bad.length) return bad;
  for (let i = 1; i < c.length; i++) {
    const a = c[i - 1], b = c[i], n = b.name || "Casing " + (i + 1), m = a.name || "Casing " + i;
    if (b.od >= a.id) bad.push(n + " does not fit inside " + m + ".");
    if (b.hole > a.id) bad.push(n + ": the bit for its hole does not fit through " + m + ".");
    if (b.base <= a.base) bad.push(n + " must go deeper than " + m + ".");
    if (b.top >= a.base) bad.push(n + " starts below the end of " + m + ", which leaves a gap of open hole.");
  }
  const t = w.tubing;
  if (t) {
    if (![t.od, t.id, t.base].every(num) || t.id <= 0 || t.id >= t.od || t.base <= 0) bad.push("Tubing: check its diameters and depth.");
    else {
      c.forEach((p) => { if (p.top < t.base && t.od >= p.id) bad.push("The tubing does not fit inside " + (p.name || "a casing") + "."); });
      if (c.length && t.base > c[c.length - 1].base) bad.push("The tubing goes deeper than the last casing.");
    }
  }
  (w.packers || []).forEach((d) => { if (!t) bad.push("A packer needs tubing."); else if (!(num(d) && d > 0 && d < t.base)) bad.push("Every packer must sit on the tubing."); });
  return bad;
}

// The pipe or hole wall around `od` at a depth: the innermost casing wide enough, or open hole.
function around(w, i, depth) {
  for (let j = i - 1; j >= 0; j--) if (w.casings[j].top <= depth && depth < w.casings[j].base) return w.casings[j].id;
  return w.casings[i].hole;
}
// Cement behind each casing, split where the wall around it changes. excess: extra share pumped for an uneven open hole.
export function cementJobs(w, excess = 0) {
  return w.casings.map((p, i) => {
    if (p.cement === null) return { name: p.name, bbl: 0, parts: [] };
    const cuts = [p.cement, p.base].concat(w.casings.slice(0, i).flatMap((q) => [q.top, q.base])).filter((d) => d >= p.cement && d <= p.base).sort((a, b) => a - b), parts = [];
    for (let k = 1; k < cuts.length; k++) {
      const top = cuts[k - 1], base = cuts[k]; if (base - top < 1e-9) continue;
      const wall = around(w, i, (top + base) / 2), open = !w.casings.slice(0, i).some((q) => q.top <= top && base <= q.base);
      parts.push({ top, base, wall, open, bbl: annulusBbl(wall, p.od, base - top) * (open ? 1 + excess : 1) });
    }
    return { name: p.name, parts, bbl: parts.reduce((s, x) => s + x.bbl, 0) };
  });
}

// An example for the page. Sizes are common API sizes; the depths are made up and are not a design for any well.
export const EXAMPLE = {
  casings: [
    { name: "Surface", od: 13.375, id: 12.415, top: 0, base: 1800, hole: 17.5, cement: 0 },
    { name: "Intermediate", od: 9.625, id: 8.835, top: 0, base: 7200, hole: 12.25, cement: 1200 },
    { name: "Production", od: 5.5, id: 4.778, top: 0, base: 9800, hole: 8.5, cement: 6500 }
  ],
  tubing: { od: 2.875, id: 2.441, base: 9200 }, packers: [9100]
};
