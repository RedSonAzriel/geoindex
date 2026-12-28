// Field development maths: many wells, drilled over years, summed into one production forecast.
// docs/scenario-planner.md explains the method and the test results. No DOM, no dependencies.

// Total oil from one well after t months, for a hyperbolic decline (b = 0 is exponential), scaled so that it
// reaches `volume` at `life` months.
export function wellCurve({ volume, life, b, di }) {
  const raw = b === 0 ? (t) => 1 - Math.exp(-di * t) : Math.abs(b - 1) < 1e-6 ? (t) => Math.log(1 + di * t) : (t) => (1 - Math.pow(1 + b * di * t, 1 - 1 / b)) / (1 - b);
  const k = volume / raw(life);
  return (t) => (t > 0 ? k * raw(t) : 0);
}

// Wells drilled evenly through each year. perYear: [[year, wells], ...]. Returns monthly groups of producers.
// Drilling is spread mid-month, and `delay` months pass before a well produces.
export function schedule({ perYear, firstYear, delay = 0, producerShare = 1, group = "new", quality = 0 }) {
  const total = perYear.reduce((t, r) => t + r[1], 0), out = [];
  let done = 0;
  perYear.slice().sort((a, b) => a[0] - b[0]).forEach(([year, n]) => {
    for (let m = 0; m < 12 && n > 0; m++) {
      const share = (done + n / 24) / total;
      done += n / 12;
      // quality > 0 means the best spots are drilled first; the average well is unchanged.
      out.push({ group, start: (year - firstYear) * 12 + m + 0.5 + delay, wells: n / 12 * producerShare, factor: 1 + quality * (1 - 2 * share) });
    }
  });
  return out;
}

// Adds every group up month by month. When the total would pass the plant limit, all wells are slowed together and
// the oil held back is produced later. cohorts: [{group, start, wells, factor, cum}]; cap(t) in barrels per month.
export function simulate({ cohorts, months, cap, base }) {
  const age = cohorts.map(() => 0), byGroup = {}, total = new Array(months).fill(0), potential = new Array(months).fill(0);
  cohorts.forEach((c) => { byGroup[c.group] = byGroup[c.group] || new Array(months).fill(0); });
  for (let t = 0; t < months; t++) {
    // months on stream during this step: part of a month when the wells start inside it
    const step = cohorts.map((c) => Math.max(0, Math.min(1, t + 1 - c.start)));
    const made = (f) => cohorts.map((c, i) => (step[i] ? c.wells * c.factor * (c.cum(age[i] + step[i] * f) - c.cum(age[i])) : 0));
    const sum = (a) => a.reduce((x, y) => x + y, 0), old = base ? base[t] || 0 : 0, limit = cap ? cap(t) - old : Infinity;
    let v = made(1), f = 1;
    potential[t] = sum(v) + old;
    if (sum(v) > limit) {
      let lo = 0, hi = 1;
      for (let i = 0; i < 40; i++) { f = (lo + hi) / 2; if (sum(made(f)) < limit) lo = f; else hi = f; }
      v = made(f);
    }
    cohorts.forEach((c, i) => { age[i] += step[i] * f; byGroup[c.group][t] += v[i]; });
    total[t] = sum(v) + old;
  }
  return { total, potential, byGroup };
}

// Oil to come from wells already producing, from each well's own latest rate. wells: [{rate, age}] in barrels per
// month (average of the last three months) and months on stream.
export function declineExisting(wells, { b, di }, months) {
  const g = (t) => Math.pow(1 + b * di * Math.max(0, t), -1 / b), out = new Array(months).fill(0);
  wells.forEach((w) => { const k = w.rate / g(w.age - 1.5); for (let m = 0; m < months; m++) out[m] += k * g(w.age + m + 0.5); });
  return out;
}

// Room for wells in one layer: how many fit at this spacing, less the length already drilled there.
export function wellRoom({ acres, spacing_ft, length_ft, drilled_ft }) {
  const fits = acres * 43560 / (spacing_ft * length_ft), used = drilled_ft / length_ft;
  return { fits: Math.floor(fits), used, left: Math.max(0, Math.floor(fits - used)) };
}

// Wells per year until the room runs out.
export function paceToSchedule(firstYear, perYear, total) {
  const out = [];
  for (let y = firstYear, left = total; left > 0 && perYear > 0 && out.length < 60; y++) { const n = Math.min(left, perYear); out.push([y, n]); left -= n; }
  return out;
}

export const yearly = (monthly) => { const out = []; for (let i = 0; i + 12 <= monthly.length; i += 12) out.push(monthly.slice(i, i + 12).reduce((a, b) => a + b, 0)); return out; };
export const rigsNeeded = (wellsPerYear, daysPerWell) => wellsPerYear * daysPerWell / 365;
