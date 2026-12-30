import { useState } from "react";
import { countriesOf, reportPath, MAX_BASINS } from "../data/report";

var card = { background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 18, flex: "1 1 320px", minWidth: 0 };
var field = { width: "100%", background: "#111b2e", border: "1px solid #1e2d45", color: "#e2e8f0", padding: "10px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit" };
function go(on) { return { display: "inline-flex", alignItems: "center", minHeight: 42, padding: "0 18px", borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: "none", marginTop: 14, background: on ? "#34d399" : "#1a2338", color: on ? "#06281d" : "#94a3b8" }; }
var h = { fontSize: 16, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }, p = { fontSize: 13, color: "#94a3b8", lineHeight: 1.55, marginBottom: 14 };

// Chooses what goes in a report. The report itself is a white print page at /report.
export default function Reports(props) {
  var lands = countriesOf(props.basins);
  var cs = useState(lands.indexOf("Nigeria") >= 0 ? "Nigeria" : lands[0]), qs = useState(""), ids = useState([]);
  var on = ids[0], q = qs[0].toLowerCase();
  var shown = props.basins.filter(function (b) { return on.indexOf(b.id) >= 0 || !q || (b.name + " " + b.country).toLowerCase().indexOf(q) >= 0; });
  function flip(id) { ids[1](on.indexOf(id) >= 0 ? on.filter(function (x) { return x !== id; }) : on.concat(id)); }
  return (
    <div>
      <p style={Object.assign({}, p, { maxWidth: 720 })}>A report gathers basins, projects, contract terms, licensing and news into one document you can save as a PDF, with your own logo and your client's name on it. It uses published figures only. Forecasts and Lab results are left out.</p>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
        <section style={card}>
          <h2 style={h}>Country report</h2>
          <p style={p}>Every basin that lies in or reaches into one country.</p>
          <select aria-label="Country" value={cs[0]} onChange={function (e) { cs[1](e.target.value); }} style={field}>{lands.map(function (c) { return <option key={c}>{c}</option>; })}</select>
          <a href={reportPath({ country: cs[0] })} target="_blank" rel="noopener" style={go(true)}>Open {cs[0]} report</a>
        </section>
        <section style={card}>
          <h2 style={h}>Basin report</h2>
          <p style={p}>Pick up to {MAX_BASINS} basins. {on.length} chosen.</p>
          <input aria-label="Find a basin" value={qs[0]} onChange={function (e) { qs[1](e.target.value); }} placeholder="Find a basin or country" style={field} />
          <div style={{ maxHeight: 300, overflowY: "auto", marginTop: 8 }}>
            {shown.map(function (b) {
              var ticked = on.indexOf(b.id) >= 0, full = !ticked && on.length >= MAX_BASINS;
              return <label key={b.id} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 36, fontSize: 13, color: full ? "#94a3b8" : "#cbd5e1", cursor: full ? "default" : "pointer" }}><input type="checkbox" checked={ticked} disabled={full} onChange={function () { flip(b.id); }} />{b.name}<span style={{ color: "#94a3b8", fontSize: 12 }}>{b.country}</span></label>;
            })}
          </div>
          {on.length ? <a href={reportPath({ basins: on })} target="_blank" rel="noopener" style={go(true)}>Open basin report</a> : <span style={go(false)}>Choose a basin first</span>}
        </section>
      </div>
    </div>
  );
}
