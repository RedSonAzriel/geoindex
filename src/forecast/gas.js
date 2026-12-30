// Gas properties at depth. No DOM, no dependencies. docs/gas-and-prices.md has the method, checks and limits.
//
// z-factor: Dranchuk and Abou-Kassem (1975), an equation fitted to the Standing-Katz chart, good for 0.2 <= Ppr <= 30, 1 < Tpr <= 3.
// Pseudo-critical point: Sutton (1985). Sour gas: Wichert and Aziz (1972).
const A = [0, 0.3265, -1.0700, -0.5339, 0.01569, -0.05165, 0.5475, -0.7361, 0.1844, 0.1056, 0.6134, 0.7210];

export function zFactor(ppr, tpr) {
  if (!(ppr >= 0 && ppr <= 30 && tpr > 1 && tpr <= 3)) return null; // outside the range the equation was fitted to
  if (ppr < 1e-9) return 1;
  const t = tpr, c1 = A[1] + A[2] / t + A[3] / t ** 3 + A[4] / t ** 4 + A[5] / t ** 5, c2 = A[6] + A[7] / t + A[8] / t ** 2, c3 = A[9] * (A[7] / t + A[8] / t ** 2);
  // r is reduced density; both sides give the reduced pressure. Bisection cannot run away, unlike Newton's method near the critical point.
  const pressure = (r) => { const q = r * r; return (1 + c1 * r + c2 * q - c3 * r ** 5 + A[10] * (1 + A[11] * q) * (q / t ** 3) * Math.exp(-A[11] * q)) * r * t / 0.27; };
  // Take the first crossing from the gas side, in case the curve wiggles close to the critical temperature.
  let hi = 0.005; while (pressure(hi) < ppr && hi < 5) hi += 0.005;
  let lo = hi - 0.005;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (pressure(m) < ppr) lo = m; else hi = m; }
  return 0.27 * ppr / ((lo + hi) / 2 * t);
}

// psia and degrees Rankine. sg: gas gravity (air = 1). h2s, co2: mole fractions.
export function pseudoCritical(sg, h2s = 0, co2 = 0) {
  const p = 756.8 - 131.07 * sg - 3.6 * sg * sg, t = 169.2 + 349.5 * sg - 74 * sg * sg, a = h2s + co2;
  const e = 120 * (a ** 0.9 - a ** 1.6) + 15 * (Math.sqrt(h2s) - h2s ** 4), t2 = t - e;
  return { p: p * t2 / (t + h2s * (1 - h2s) * e), t: t2 };
}

// Reservoir volume of one standard volume of gas (same in ft3/scf and m3/m3). Standard: 14.696 psia and 60 F.
export function gasVolumeFactor({ psia, tempF, sg = 0.65, h2s = 0, co2 = 0 }) {
  const c = pseudoCritical(sg, h2s, co2), z = zFactor(psia / c.p, (tempF + 459.67) / c.t);
  return z === null ? null : { z, bg: 14.696 / 519.67 * z * (tempF + 459.67) / psia };
}

// Normal conditions below ground: 25 C at the surface. grad: psi per foot. heat: C per km.
export const NORMAL = { surfaceC: 25, heat: 30, grad: 0.465, sg: 0.65 };
export function atDepth(depth_m, o = {}) {
  const v = { ...NORMAL, ...o }, psia = 14.7 + v.grad * depth_m / 0.3048, tempF = (v.surfaceC + v.heat * depth_m / 1000) * 1.8 + 32;
  return { psia, tempF, ...gasVolumeFactor({ psia, tempF, sg: v.sg }) };
}

// Bg against depth as a quick lookup, for simulations that need it thousands of times. Depths outside are held at the ends.
export function bgTable(min_m, max_m, o, steps = 60) {
  const lo = Math.max(50, min_m), hi = Math.max(lo + 1, max_m), v = Array.from({ length: steps + 1 }, (_, i) => atDepth(lo + (hi - lo) * i / steps, o).bg);
  if (v.some((x) => !(x > 0))) return null;
  return (d) => { const f = Math.min(1, Math.max(0, (d - lo) / (hi - lo))) * steps, i = Math.min(steps - 1, Math.floor(f)); return v[i] + (v[i + 1] - v[i]) * (f - i); };
}
