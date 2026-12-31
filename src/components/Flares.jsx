import { useState, useEffect, useMemo } from "react";
import { gasToPower, nearestHydro, pickFlares, trend, imagery, CLOUDY } from "../data/flares";
import { saveCsv } from "./csv";

var S = {
  note: { background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#9aa3aa", lineHeight: 1.55, marginBottom: 14 },
  sel: { background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "8px 12px", borderRadius: 8, fontSize: 12, fontFamily: "inherit", minHeight: 38 },
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 16 },
  h: { fontSize: 14, fontWeight: 700, color: "#f4f6f7", marginBottom: 8 },
  th: { textAlign: "left", padding: "8px 10px", fontSize: 11, fontWeight: 600, color: "#9aa3aa", borderBottom: "1px solid #24282c", verticalAlign: "bottom" },
  td: { padding: "8px 10px", fontSize: 12, color: "#c8ced2", borderBottom: "1px solid #15181a", verticalAlign: "top" }
};
var SHOW = 40;

function path(geom) {
  return (geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates).map(function (p) { return p.map(function (r) { return "M" + r.map(function (c) { return c[0].toFixed(1) + " " + (-c[1]).toFixed(1); }).join("L") + "Z"; }).join(""); }).join("");
}

function FlareMap(props) {
  var ls = useState([]);
  useEffect(function () { var dead = false; fetch("/provinces.geojson").then(function (r) { return r.json(); }).then(function (g) { if (!dead) ls[1](g.features); }).catch(function () {}); return function () { dead = true; }; }, []);
  var list = props.sites, box = [-20, -38, 74, 75];
  if (props.zoom && list.length) {
    var xs = list.map(function (s) { return s.lng; }), ys = list.map(function (s) { return -s.lat; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), w = Math.max(x1 - x0, y1 - y0, 3) * 1.35;
    box = [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - w / 2, w, w];
  }
  var u = box[2] / 75;
  return (
    <svg viewBox={box.join(" ")} style={{ width: "100%", height: "auto", maxHeight: 460, display: "block", background: "#08090a", borderRadius: 8 }} role="img" aria-label="Map of the heat sources in the list">
      {ls[0].map(function (f) { return <path key={f.properties.code} d={path(f.geometry)} fill="#1c2023" stroke="#3a4147" strokeWidth={0.2 * u} />; })}
      {list.slice().reverse().map(function (s) {
        var on = props.on === s.id;
        return <circle key={s.id} cx={s.lng} cy={-s.lat} r={u * (0.45 + Math.sqrt(s.mw25) * 0.16)} fill={on ? "#f8fafc" : s.kind === "oil" ? "#fb923c" : "#9aa3aa"} fillOpacity={on ? 1 : 0.65} stroke={on ? "#fb923c" : "none"} strokeWidth={0.3 * u} style={{ cursor: "pointer" }} onClick={function () { props.pick(s.id); }}><title>{s.c + ": " + s.mw25 + " MW of heat, " + s.line + " km to a power line"}</title></circle>;
      })}
    </svg>
  );
}

function Calculator() {
  var st = useState({ mmcfd: 5, usable: 80, btu: 1000, efficiency: 35 }), v = st[0];
  var r = gasToPower({ mmcfd: v.mmcfd, usable: v.usable / 100, btu: v.btu, efficiency: v.efficiency / 100 });
  function row(k, label, min, max, step, unit) {
    return <label key={k} style={{ display: "block", fontSize: 12, color: "#9aa3aa", marginBottom: 10 }}>{label}: <b style={{ color: "#e4e8ea" }}>{v[k].toLocaleString("en-US")} {unit}</b><input type="range" min={min} max={max} step={step} value={v[k]} onChange={function (e) { var o = Object.assign({}, v); o[k] = +e.target.value; st[1](o); }} style={{ width: "100%", display: "block" }} /></label>;
  }
  return (
    <section style={S.card}>
      <h2 style={S.h}>What a flare could power</h2>
      <p style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.55, marginBottom: 12 }}>Enter a gas rate from the operator or regulator. The satellite cannot supply it.</p>
      {row("mmcfd", "Gas now flared", 0.5, 50, 0.5, "million cubic feet a day")}
      {row("usable", "Share that can be captured", 30, 100, 5, "%")}
      {row("btu", "Heat content", 800, 1500, 50, "Btu per cubic foot")}
      {row("efficiency", "Generator efficiency", 25, 55, 1, "%")}
      <div style={{ fontSize: 26, fontWeight: 800, color: "#34d399" }}>{r.mw >= 10 ? Math.round(r.mw) : r.mw.toFixed(1)} MW</div>
      <div style={{ fontSize: 12, color: "#9aa3aa" }}>About {Math.round(r.mwhPerYear / 1000).toLocaleString("en-US")} GWh a year if it runs 90% of the time. Real gas often needs cleaning first, and flow falls as wells age.</div>
    </section>
  );
}

export default function Flares(props) {
  var ds = useState(null), es = useState(false), cs = useState(props.country || "All"), ks = useState(true), ms = useState(0), os = useState("heat"), on = useState(null), all = useState(false);
  useEffect(function () { var dead = false; fetch("/flares.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (!dead) ds[1](j); }).catch(function () { if (!dead) es[1](true); }); return function () { dead = true; }; }, []);
  var hs = useState(null);
  useEffect(function () { var dead = false; fetch("/dams.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (!dead) hs[1](j.sites); }).catch(function () {}); return function () { dead = true; }; }, []);
  var hydro = useMemo(function () { return ds[0] && hs[0] ? nearestHydro(ds[0].sites, hs[0]) : {}; }, [ds[0], hs[0]]);
  if (es[0]) return <div style={S.card}>The flare data did not load. Refresh the page to try again.</div>;
  if (!ds[0]) return <div style={{ padding: 40, textAlign: "center", color: "#9aa3aa" }}>Loading flares...</div>;
  var d = ds[0], lands = [...new Set(d.sites.map(function (s) { return s.c; }))].sort(), rows = pickFlares(d.sites, { country: cs[0], confirmed: ks[0], maxLine: ms[0], sort: os[0] });
  var shown = all[0] ? rows : rows.slice(0, SHOW), chosen = rows.filter(function (s) { return s.id === on[0]; })[0];
  function save() {
    saveCsv("geoindex-flares.csv", ["Latitude", "Longitude", "Country", "Identified as", "Site name", "Average heat 2025 (MW)", "Average heat 2024 (MW)", "Nights seen 2025", "Nights seen 2024", "Power line (km)", "Line voltage (kV)", "Nearest town of 50,000+", "Town (km)", "Town population", "Nearest hydropower of 30 MW or more", "Hydropower (MW)", "Hydropower (km)"],
      rows.map(function (s) { return [s.lat, s.lng, s.c, s.near || "Not confirmed", s.name, s.mw25, s.mw24, s.n25, s.n24, s.line, s.kv, s.town, s.townKm, s.pop].concat(hydro[s.id] ? [hydro[s.id].n, hydro[s.id].mw, hydro[s.id].km] : ["", "", ""]); }));
  }
  return (
    <div>
      <div style={S.note}>Land only: the files we use leave out offshore flares, so Angola, Nigeria and others burn more than this shows. Heat is not a gas volume. {CLOUDY.indexOf(cs[0]) >= 0 ? cs[0] + " is often cloudy, so flares are seen on fewer nights and small ones are missed." : "Cloud hides many nights along the Gulf of Guinea, so compare flares there with care."}</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
        <select aria-label="Country" style={S.sel} value={cs[0]} onChange={function (e) { cs[1](e.target.value); all[1](false); }}><option value="All">All countries</option>{lands.map(function (c) { return <option key={c}>{c}</option>; })}</select>
        <select aria-label="Distance to a power line" style={S.sel} value={ms[0]} onChange={function (e) { ms[1](+e.target.value); }}><option value={0}>Any distance to a power line</option>{[1, 5, 10, 25].map(function (k) { return <option key={k} value={k}>Within {k} km of a power line</option>; })}</select>
        <select aria-label="Sort by" style={S.sel} value={os[0]} onChange={function (e) { os[1](e.target.value); }}><option value="heat">Strongest first</option><option value="nights">Most nights first</option><option value="line">Nearest power line first</option><option value="town">Nearest town first</option></select>
        <label style={{ display: "inline-flex", gap: 7, alignItems: "center", fontSize: 12, color: "#c8ced2", minHeight: 38 }}><input type="checkbox" checked={!ks[0]} onChange={function (e) { ks[1](!e.target.checked); }} />Include unconfirmed heat sources</label>
        <button type="button" style={Object.assign({}, S.sel, { cursor: "pointer" })} onClick={save} disabled={!rows.length}>Export CSV</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(290px,1fr))", gap: 14, marginBottom: 14 }}>
        <section style={S.card}>
          <h2 style={S.h}>{rows.length} {rows.length === 1 ? "flare" : ks[0] ? "flares" : "heat sources"}, {rows.filter(function (s) { return s.line <= 10; }).length} within 10 km of a power line</h2>
          <FlareMap sites={rows} zoom={cs[0] !== "All"} on={on[0]} pick={on[1]} />
          <div style={{ fontSize: 12, color: "#9aa3aa", marginTop: 8, lineHeight: 1.5, minHeight: 36 }}>{chosen ? <>{chosen.near || "Not confirmed as a flare"}{chosen.name ? " (" + chosen.name + ")" : ""}, {chosen.c}: {chosen.mw25} MW of heat on average, seen on {chosen.n25} nights in 2025. <a href={imagery(chosen)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>Satellite photo</a></> : "Bigger circles burn hotter. Select one for details."}</div>
        </section>
        <Calculator />
      </div>
      <section style={S.card}>
        {rows.length === 0 ? <p style={{ fontSize: 13, color: "#9aa3aa" }}>Nothing matches these filters.</p> :
          <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
            <thead><tr>{["Place", "Heat, 2025", "Change from 2024", "Nights seen, 2025", "Power line", "Nearest town of 50,000+", "Nearest hydropower of 30 MW+", ""].map(function (h) { return <th key={h} style={S.th}>{h}</th>; })}</tr></thead>
            <tbody>{shown.map(function (s) {
              var t = trend(s);
              return (
                <tr key={s.id} onClick={function () { on[1](s.id); }} style={{ background: on[0] === s.id ? "#1c2023" : "none", cursor: "pointer" }}>
                  <td style={S.td}><b style={{ color: "#e4e8ea" }}>{s.c}</b> {s.lat.toFixed(2)}, {s.lng.toFixed(2)}<div style={{ color: "#9aa3aa" }}>{s.near || "Not confirmed as a flare"}{s.name ? ": " + s.name : ""}</div></td>
                  <td style={S.td}>{s.mw25} MW</td><td style={S.td}>{t === null ? "Too few nights in 2024" : (t >= 0 ? "+" : "") + Math.round(t * 100) + "%"}</td><td style={S.td}>{s.n25}</td>
                  <td style={S.td}>{s.line < 1 ? "Under 1 km" : Math.round(s.line) + " km"}{s.kv ? ", " + s.kv + " kV" : ""}</td>
                  <td style={S.td}>{s.town}, {s.townKm} km<div style={{ color: "#9aa3aa" }}>{s.pop.toLocaleString("en-US")} people</div></td>
                  <td style={S.td}>{hydro[s.id] ? <>{hydro[s.id].n}, {hydro[s.id].km.toLocaleString("en-US")} km<div style={{ color: "#9aa3aa" }}>{hydro[s.id].mw.toLocaleString("en-US")} MW, {hydro[s.id].c}</div></> : "-"}</td>
                  <td style={S.td}><a href={imagery(s)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>Photo</a></td>
                </tr>
              );
            })}</tbody>
          </table></div>}
        {rows.length > shown.length && <button type="button" style={Object.assign({}, S.sel, { cursor: "pointer", marginTop: 12 })} onClick={function () { all[1](true); }}>Show all {rows.length}</button>}
      </section>
      <p style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.6, marginTop: 12 }}>Heat is the average fire radiative power on nights the site was seen. The nearest line may be the oil field's own, may have no spare room, and some lines are not mapped. Hydropower distance is a straight line and may cross a border. It does not mean the plant has power to spare, and drought cuts its output. We left out {d.dropped} sites that match cement works, steelworks, other industry or volcanoes. We acknowledge the use of data from <a href="https://earthdata.nasa.gov/firms" target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>NASA FIRMS</a>, part of NASA's Earth Science Data and Information System. Power lines and oil sites: © OpenStreetMap contributors, through Overture Maps. Towns: GeoNames (CC BY 4.0).</p>
    </div>
  );
}
