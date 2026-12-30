// Large dams and hydropower plants for the map. Data: public/dams.json, made by tools/dams/build.py. No DOM.
// Dams: Global Dam Watch v1.0. Plants: Global Power Plant Database v1.3.0. Both CC BY 4.0. Newer plants come from news reports.
const n = (v) => v.toLocaleString("en-US");
// One line of facts. mcm is million cubic metres, and 1,000 of them make a cubic kilometre.
export function damFacts(d) {
  return [d.mw ? n(d.mw) + " MW" : "", d.mcm ? (d.mcm >= 1000 ? n(+(d.mcm / 1000).toFixed(1)) + " km³ of water" : n(d.mcm) + " million m³ of water") : d.lake ? "controls a natural lake" : "", d.y ? "since " + d.y : ""].filter(Boolean).join(", ");
}
export function damFeatures(sites) {
  return sites.map((d) => ({ type: "Feature", geometry: { type: "Point", coordinates: [d.lng, d.lat] }, properties: { name: d.n, country: d.c, kind: d.mw ? "Hydropower" : "Dam", facts: damFacts(d), color: d.mw ? "#22d3ee" : "#0e7490", planned: 0, size: 1 + Math.min(2, Math.sqrt((d.mw || 0) / 700)) } }));
}
