// When hand-checked information was last read against its sources, and how long it stays good. No DOM.
// Update the date here only after really checking every entry in the set. days: after this the page warns the reader.
export const CHECKED = {
  rounds: { what: "Licensing rounds", date: null, days: 21, where: "Licensing Rounds" }, // each round carries its own date
  leads: { what: "Service leads and contract awards", date: "2026-12-30", days: 45, where: "Service Leads" },
  projects: { what: "Project costs, output and start dates", date: "2026-12-28", days: 90, where: "OFS Metrics, Service Leads" },
  terms: { what: "Contract terms and government shares", date: "2026-12-28", days: 180, where: "OFS Metrics" },
  usgs: { what: "USGS resource figures", date: "2026-12-29", days: 120, where: "Dashboard, Library, Forecasts" },
  published: { what: "Published figures for single fields and licences", date: "2026-12-30", days: 180, where: "Basin pages, Countries" },
  infra: { what: "Pipelines, ports, roads and their status", date: "2026-12-28", days: 180, where: "Basin Map, Development Readiness" },
  dams: { what: "Dams and hydropower", date: "2026-12-30", days: 365, where: "Basin Map, Flaring to Power" }
};
const DAY = 86400000;
export function age(date, now = Date.now()) { return Math.max(0, Math.floor((now - Date.parse(date + "T00:00:00Z")) / DAY)); }
// { days, old, text } for a set. now is given only by tests.
export function freshness(key, now = Date.now(), date = CHECKED[key].date) {
  const days = age(date, now), old = days > CHECKED[key].days, ago = days === 0 ? "today" : days === 1 ? "yesterday" : days < 60 ? days + " days ago" : Math.round(days / 30.4) + " months ago";
  return { days, old, text: old ? "Last checked " + ago + ". This may be out of date." : "Checked " + ago + "." };
}
