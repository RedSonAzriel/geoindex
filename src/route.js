// The address bar holds the page, the open basin and the filters, so any view can be bookmarked or sent.
//   /map?basin=niger_delta     map with that basin open
//   /map?city=nairobi          map opened over that city in 3D
//   /library?country=Kenya     filtered library
//   /compare?basins=lamu,anza   those basins side by side
//   /country/kenya             one country
//   /connections/company-saipem   one object of the ontology and its links (model/ontology.js)
//   /site/project-venus         walk a practice site for one project or basin (sim/site.js)
//   /tour/nigeria/3            step 3 of the guided tour of one country (data/tour.js)
//   /brief/niger_delta         one-page brief (rendered by Brief.jsx, not App)
//   /report?country=Kenya      printable report (Report.jsx, not App); also /report?basins=lamu,anza
export const PATHS = { dash: "/", start: "/start", map: "/map", lib: "/library", compare: "/compare", countries: "/countries", rounds: "/rounds", news: "/changes", links: "/connections", site: "/site", notes: "/notes", ofs: "/ofs", leads: "/leads", flares: "/flares", alerts: "/alerts", private: "/private", reports: "/reports", sources: "/sources", fore: "/forecasts", tools: "/tools", ask: "/ask", lab: "/lab" };
// A word the visitor arrived with, such as /site/project-venus?lesson=pump or /leads?view=rigs. Kept from the first load, because App tidies the address.
const FIRST = typeof window === "undefined" ? null : { path: window.location.pathname, search: window.location.search };
export const asked = (key, path) => (FIRST && FIRST.path.startsWith(path) ? new URLSearchParams(FIRST.search).get(key) : null);
// Pages that show the search box and filters.
export const FILTERED = ["dash", "map", "lib"];

export function readUrl(loc) {
  const path = loc.pathname.replace(/\/+$/, "") || "/";
  const land = /^\/country\/([a-z0-9-]+)$/.exec(path);
  const tour = /^\/tour(?:\/([a-z0-9-]+))?(?:\/(\d{1,2}))?$/.exec(path);
  if (tour) return { page: "map", basin: null, tour: { land: tour[1] || "nigeria", step: Math.max(1, +tour[2] || 1) }, q: "", country: "All", status: "All" };
  const item = /^\/connections\/([a-z]+)-([a-zA-Z0-9_.,-]+)$/.exec(path);
  const spot = /^\/site\/((?:project|basin)-[a-zA-Z0-9_]+)$/.exec(path);
  const page = spot ? "site" : item ? "links" : land ? "countries" : Object.keys(PATHS).find((k) => PATHS[k] === path) || "dash";
  const p = new URLSearchParams(loc.search);
  const city = page === "map" && p.get("city");
  const set = page === "compare" && p.get("basins");
  return { page, basin: p.get("basin"), ...(city ? { city } : {}), ...(land ? { land: land[1] } : {}), ...(set ? { set } : {}), ...(item ? { item: item[1] + ":" + item[2] } : {}), ...(spot ? { site: spot[1] } : {}), q: p.get("q") || "", country: p.get("country") || "All", status: p.get("status") || "All" };
}

export const tourPath = (t) => "/tour/" + t.land + "/" + t.step;
export function toUrl(s) {
  if (s.tour) return tourPath(s.tour);
  const p = new URLSearchParams();
  if (FILTERED.includes(s.page)) {
    if (s.q) p.set("q", s.q);
    if (s.country && s.country !== "All") p.set("country", s.country);
    if (s.status && s.status !== "All") p.set("status", s.status);
  }
  if (s.basin) p.set("basin", s.basin);
  else if (s.page === "map" && s.city) p.set("city", s.city);
  // Commas are safe in a query and keep the link readable.
  const qs = [p.toString(), s.page === "compare" && s.set ? "basins=" + s.set.split(",").map(encodeURIComponent).join(",") : ""].filter(Boolean).join("&");
  return (s.page === "site" && s.site ? "/site/" + s.site : s.page === "links" && s.item ? "/connections/" + s.item.replace(":", "-") : s.page === "countries" && s.land ? "/country/" + s.land : PATHS[s.page]) + (qs ? "?" + qs : "");
}

export const briefPath = (id) => "/brief/" + encodeURIComponent(id);
export const basinPath = (id) => toUrl({ page: "map", basin: id });
