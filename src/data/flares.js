// Flaring to power: helpers for public/flares.json (tools/flares). Method and limits: docs/flaring.md. No DOM.
// Satellite heat says where gas burns, how often and how strongly. It does not say how much gas: nothing here turns heat into volume.

export const CLOUDY = ["Nigeria", "Gabon", "Cameroon", "Republic of the Congo", "DR Congo", "Angola", "Benin", "Ghana", "Côte d'Ivoire", "Equatorial Guinea"];

// Electricity from a known amount of gas. mmcfd: million cubic feet a day; btu: heat per cubic foot; usable and hours: shares.
// One kWh is 3,412 Btu.
export function gasToPower({ mmcfd, usable = 0.8, btu = 1000, efficiency = 0.35, hours = 0.9 }) {
  const kwhPerDay = mmcfd * 1e6 * usable * btu * efficiency / 3412;
  return { mw: kwhPerDay / 24 / 1000, mwhPerYear: kwhPerDay * hours * 365.25 / 1000 };
}

// Change in average heat on the nights it was seen, or null without enough nights in the earlier year.
export function trend(s) { return s.mw24 ? s.mw25 / s.mw24 - 1 : null; }

// sort: heat, line, town, nights
export function pickFlares(sites, { country = "All", confirmed = true, maxLine = 0, sort = "heat" } = {}) {
  const key = { heat: (s) => -s.mw25, line: (s) => s.line, town: (s) => s.townKm, nights: (s) => -s.n25 }[sort];
  return sites.filter((s) => (country === "All" || s.c === country) && (!confirmed || s.kind === "oil") && (!maxLine || s.line <= maxLine)).sort((a, b) => key(a) - key(b));
}
export function flareSummary(sites, country) {
  const own = pickFlares(sites, { country });
  return { count: own.length, nearLine: own.filter((s) => s.line <= 10).length, top: own.slice(0, 5), cloudy: CLOUDY.includes(country) };
}
// The nearest hydropower plant of at least minMw to each site, as { n, mw, km }. sites and dams: from the two public files.
export function nearestHydro(sites, dams, minMw = 30) {
  const R = Math.PI / 180, plants = dams.filter((d) => d.mw >= minMw), out = {};
  sites.forEach((s) => {
    let best = null;
    plants.forEach((d) => { const h = Math.sin((d.lat - s.lat) * R / 2) ** 2 + Math.cos(s.lat * R) * Math.cos(d.lat * R) * Math.sin((d.lng - s.lng) * R / 2) ** 2, km = 12742 * Math.asin(Math.sqrt(h)); if (!best || km < best.km) best = { n: d.n, c: d.c, mw: d.mw, km }; });
    if (best) out[s.id] = { ...best, km: Math.round(best.km) };
  });
  return out;
}
export const imagery = (s) => "https://www.google.com/maps/@?api=1&map_action=map&basemap=satellite&zoom=16&center=" + s.lat + "%2C" + s.lng;
