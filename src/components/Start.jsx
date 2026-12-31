import { START } from "../data/start";
import { useState } from "react";
import { PATHS } from "../route";
import { slug } from "../data/countries";
import { tourCountries } from "../data/tour";

export default function Start(props) {
  var ls = useState("Nigeria");
  return (
    <div>
      <section style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", justifyContent: "space-between", background: "#10241d", border: "1px solid #1f5c46", borderRadius: 14, padding: 18, marginBottom: 18 }}>
        <div style={{ flex: "1 1 280px" }}><h2 style={{ fontSize: 16, fontWeight: 700, color: "#f4f6f7" }}>Take the five-minute tour</h2><p style={{ fontSize: 13, color: "#c8ced2", lineHeight: 1.5, marginTop: 4 }}>Pick a country and see what GeoIndex holds on it, one page at a time.</p></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select aria-label="Country for the tour" value={ls[0]} onChange={function (e) { ls[1](e.target.value); }} style={{ height: 42, background: "#0b0c0e", border: "1px solid #2d3237", color: "#e4e8ea", borderRadius: 8, padding: "0 10px", fontFamily: "inherit", fontSize: 13 }}>{tourCountries(props.basins).map(function (c) { return <option key={c}>{c}</option>; })}</select>
          <button type="button" onClick={function () { props.onTour(slug(ls[0])); }} style={{ height: 42, padding: "0 18px", border: 0, borderRadius: 8, background: "#34d399", color: "#06281d", fontWeight: 700, fontSize: 13, fontFamily: "inherit", cursor: "pointer" }}>Start the tour</button>
        </div>
      </section>
      <p style={{ fontSize: 14, color: "#c8ced2", lineHeight: 1.6, maxWidth: 720, marginBottom: 16 }}>GeoIndex covers oil and gas basins, projects and infrastructure across Africa. Pick the group closest to you.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,300px),1fr))", gap: 14 }}>
        {START.map(function (g) { return (
          <section key={g.who} style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7" }}>{g.who}</h2>
            <p style={{ fontSize: 12, color: "#9aa3aa", margin: "4px 0 12px" }}>{g.want}</p>
            {g.steps.map(function (s) { return <a key={s[0]} href={PATHS[s[0]]} onClick={function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); props.onNav(s[0]); }} style={{ display: "block", textDecoration: "none", borderTop: "1px solid #24282c", padding: "10px 0" }}>
              <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#34d399" }}>{props.name(s[0])}</span><span style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.5 }}>{s[1]}</span></a>; })}
          </section>
        ); })}
      </div>
      <p style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.6, marginTop: 16, maxWidth: 720 }}>Figures here are for screening, not for a final decision. No petroleum engineer has reviewed the models yet. The Data & Sources page says how far to trust each set.</p>
    </div>
  );
}
