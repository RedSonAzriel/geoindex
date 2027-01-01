// Which offshore rig is working for whom, and which come free soon.
import { useState } from "react";
import { RIGS, rigState, span, stale } from "../data/rigs";
import { saveCsv } from "./csv";

var STATE = { working: ["On hire", "#34d399"], free: ["Free within 6 months", "#fbbf24"], due: ["Not started", "#60a5fa"], ended: ["Contract ended", "#9aa3aa"], unknown: ["Dates not given", "#9aa3aa"] };
var sel = { background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "8px 12px", borderRadius: 8, fontSize: 12, fontFamily: "inherit", minHeight: 38 };

export default function Rigs() {
  var c = useState("All"), now = new Date(), lands = [...new Set(RIGS.map(function (r) { return r.country; }))].sort();
  var order = { free: 0, ended: 1, due: 2, working: 3, unknown: 4 }, rows = RIGS.filter(function (r) { return c[0] === "All" || r.country === c[0]; }).map(function (r) { return Object.assign({ state: rigState(r, now) }, r); }).sort(function (a, b) { return order[a.state] - order[b.state] || a.name.localeCompare(b.name); });
  return (
    <div>
      <div style={{ background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#9aa3aa", lineHeight: 1.55, marginBottom: 14 }}>Offshore rigs we could find in public reports, mostly the owners' own. It is not every rig in Africa, and land rigs are not covered. Contracts are often extended, so a rig shown as free soon may not be. Confirm with the owner.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
        <select aria-label="Country" style={sel} value={c[0]} onChange={function (e) { c[1](e.target.value); }}><option value="All">All countries</option>{lands.map(function (x) { return <option key={x}>{x}</option>; })}</select>
        <button type="button" style={Object.assign({}, sel, { cursor: "pointer" })} onClick={function () { saveCsv("geoindex-rigs.csv", ["Rig", "Kind", "Owner", "Customer", "Country", "On hire", "State", "Note", "As of", "Source"], rows.map(function (r) { return [r.name, r.kind, r.owner, r.customer || "Not named", r.country, span(r), STATE[r.state][0], r.note || "", r.asOf, r.source[1]]; })); }}>Export CSV</button>
        <span style={{ fontSize: 12, color: "#9aa3aa" }}>{rows.length} {rows.length === 1 ? "rig" : "rigs"}</span>
      </div>
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,310px),1fr))" }}>{rows.map(function (r) { var s = STATE[r.state]; return (
        <article key={r.name} style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}><h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7" }}>{r.name}</h2><span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 6, color: s[1], background: s[1] + "15", border: "1px solid " + s[1] + "30", whiteSpace: "nowrap" }}>{s[0]}</span></div>
          <div style={{ fontSize: 12, color: "#9aa3aa", margin: "2px 0 10px" }}>{r.kind} · {r.owner} · {r.country}</div>
          <p style={{ fontSize: 13, color: "#e4e8ea", lineHeight: 1.5 }}>{r.customer ? "Working for " + r.customer : "Customer not named"}<br />{span(r)}</p>
          {r.note && <p style={{ fontSize: 13, color: "#c8ced2", lineHeight: 1.5, marginTop: 6 }}>{r.note}</p>}
          <p style={{ fontSize: 12, color: stale(r, now) ? "#fbbf24" : "#9aa3aa", marginTop: 8 }}><a href={r.source[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{r.source[0]}</a>{stale(r, now) ? ". Over four months old, so check it" : ""}</p>
        </article>); })}</div>
    </div>
  );
}
