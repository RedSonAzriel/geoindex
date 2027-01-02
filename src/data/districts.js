// Reading the district files. A row: [name, province, km2, people, people per km2, rain, rain trend, soil pH, organic carbon, solar, wind, near a power line, crops, suited, outline].
const int = (u) => (v) => Math.round(v).toLocaleString("en-US") + (u === "%" ? u : u ? " " + u : ""), one = (u) => (v) => Number(v.toFixed(1)) + (u ? " " + u : "");
export const MEASURES = [
  { id: "rain", at: 5, name: "Rain in a normal year", top: "Wettest districts", show: int("mm"), note: "Average for 1991 to 2020." },
  { id: "trend", at: 6, name: "Change in rain each decade", top: "Gaining the most rain", show: one("mm"), note: "Straight-line change over 1981 to 2025. Below zero means drier. Few stations reported in the early 1980s, so small changes mean little." },
  { id: "ph", at: 7, name: "Soil pH", top: "Highest soil pH", show: one(""), note: "7 is neutral. Many crops do best between about 5.5 and 7.5. Test the soil before buying lime or fertiliser." },
  { id: "soc", at: 8, name: "Organic carbon in the soil", top: "Richest in organic carbon", show: one("g/kg"), note: "Top 20 cm. More usually means soil that holds water and nutrients better." },
  { id: "solar", at: 9, name: "Solar power a panel can make", top: "Best for solar", show: int("kWh"), note: "Yearly output for each kW of panels." },
  { id: "wind", at: 10, name: "Wind speed at 100 m", top: "Windiest districts", show: one("m/s"), note: "District average. Ridges and coasts inside a district can be much windier." },
  { id: "grid", at: 11, name: "Land near a power line", top: "Best reached by power lines", show: int("%"), note: "Share of land within 10 km of a transmission line that USGS mapped in 2018. Missing lines are likely, so a low figure does not prove there is no grid." },
  { id: "den", at: 4, name: "People per square km", top: "Most crowded districts", show: int(""), note: "WorldPop model for 2026, not a census. Zero can be a gap in the model." }
];
export const SHARE = /Open Database|ShareAlike/;
const vals = (rows, M) => rows.map((r) => r[M.at]).filter((v) => v !== null).sort((a, b) => a - b);
// Four cut points giving five groups of about the same number of districts. Fewer when values repeat.
export const bands = (rows, M) => { const v = vals(rows, M); return v.length < 2 ? [] : [...new Set([0.2, 0.4, 0.6, 0.8].map((q) => v[Math.floor(q * v.length)]))].filter((c) => c > v[0]); };
export const bandOf = (v, cuts) => (v === null ? -1 : cuts.filter((c) => v >= c).length);
export const ranked = (rows, M) => rows.filter((r) => r[M.at] !== null).sort((a, b) => b[M.at] - a[M.at]);
export const words = (r) => [["Area", r[2].toLocaleString("en-US") + " km²"], ["People, 2026 model", r[3] === null ? null : r[3].toLocaleString("en-US")], ...MEASURES.map((M) => [M.name, r[M.at] === null ? null : M.show(r[M.at])]), ["Grown most, by area, 2020", r[12].map((c) => c[0]).join(", ") || null], ["Land suits, with fertiliser and good seed", r[13].map((c) => c[0] + " " + c[1] + "%").join(", ") || "No crop suits a quarter of it"]];
