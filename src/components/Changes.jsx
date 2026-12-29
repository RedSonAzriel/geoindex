import { useState, useEffect } from "react";
import { log, ahead, KINDS, CHANGES_CHECKED } from "../data/changes";
import { daysTo, fmtDay } from "../data/rounds";
import { BASINS } from "../data/basins";
import { safeHref } from "./safeUrl";

var ST = {
  card: { background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 16 },
  h: { fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 },
  p: { fontSize: 13, color: "#cbd5e1", lineHeight: 1.55 },
  dim: { fontSize: 12, color: "#94a3b8", lineHeight: 1.5 },
  sel: { background: "#0c1322", border: "1px solid #1e2d45", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, fontFamily: "inherit" },
  btn: { marginTop: 10, background: "#111b2e", border: "1px solid #1e2d45", color: "#cbd5e1", padding: "10px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer", fontFamily: "inherit" },
  link: { color: "#60a5fa", fontSize: 12 }
};
var KEY = "geoindex.changes.seen";

export default function Changes(props) {
  var ks = useState(null), kind = ks[0], cs = useState("All"), country = cs[0], ms = useState(false), more = ms[0];
  // The date of the previous visit, read once. Items dated after it are marked new.
  var ss = useState(function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } }), seen = ss[0];
  useEffect(function () { try { var d = new Date(), z = function (n) { return String(n).padStart(2, "0"); }; localStorage.setItem(KEY, d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate())); } catch (e) { /* private window */ } }, []);
  var past = log(), next = ahead(), places = function (x) { return x.countries || (x.country ? [x.country] : []); };
  var countries = Array.from(new Set(past.concat(next).flatMap(places))).sort();
  var keep = function (x) { return (!kind || x.kind === kind) && (country === "All" || places(x).includes(country)); };
  var isNew = function (x) { return seen && x.date.length === 10 && x.date > seen; };
  var meta = function (x) {
    var b = BASINS.find(function (q) { return q.id === x.basin; });
    return <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px", marginTop: 4, alignItems: "baseline" }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: KINDS[x.kind].color }}>{KINDS[x.kind].label}</span>
      {places(x).length > 0 && <span style={ST.dim}>{places(x).join(", ")}</span>}
      {x.kind !== "licensing" && b && <button onClick={function () { props.onBasin(b.id); }} style={{ background: "none", border: "none", padding: 0, fontFamily: "inherit", cursor: "pointer", textDecoration: "underline", color: "#34d399", fontSize: 12 }}>{b.name}</button>}
      {x.url && <a href={safeHref(x.url)} target="_blank" rel="noopener noreferrer" style={ST.link}>{x.source}</a>}
    </div>;
  };
  var a = next.filter(keep), l = past.filter(keep), none = <p style={Object.assign({}, ST.p, { marginTop: 10 })}>Nothing for this filter.</p>;
  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
        {[[null, "All"]].concat(Object.keys(KINDS).map(function (k) { return [k, KINDS[k].label]; })).map(function (q) { var on = kind === q[0]; return <button key={q[1]} aria-pressed={on} onClick={function () { ks[1](q[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 12, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: on ? "#34d399" : "#111b2e", color: on ? "#06281d" : "#cbd5e1" }}>{q[1]}</button>; })}
        <select aria-label="Country" value={country} onChange={function (e) { cs[1](e.target.value); }} style={ST.sel}><option value="All">All countries</option>{countries.map(function (c) { return <option key={c}>{c}</option>; })}</select>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,400px),1fr))", gap: 16, alignItems: "start" }}>
        {kind !== "data" && <section style={ST.card}>
          <h2 style={ST.h}>Coming up</h2>
          {a.length === 0 && none}
          {(more ? a : a.slice(0, 5)).map(function (x) { var d = daysTo(x.date), hot = x.bid && d <= 14; return <div key={x.title + x.date} style={{ padding: "12px 0", borderTop: "1px solid #1a2338", marginTop: 10 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 12 }}><b style={{ color: "#e2e8f0" }}>{(x.date.length === 7 ? "By end " : "") + fmtDay(x.date)}{x.time ? ", " + x.time : ""}</b><b style={{ color: hot ? "#f87171" : x.bid && d <= 45 ? "#fbbf24" : "#94a3b8", whiteSpace: "nowrap" }}>{d === 0 ? "today" : d === 1 ? "tomorrow" : d + " days"}</b></div>
            <div style={Object.assign({}, ST.p, { marginTop: 3 })}>{x.title}</div>{meta(x)}
          </div>; })}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {a.length > 5 && <button aria-expanded={more} onClick={function () { ms[1](!more); }} style={ST.btn}>{more ? "Show the next 5 only" : "Show all " + a.length + " dates"}</button>}
          <button onClick={props.onRounds} style={ST.btn}>Terms and calendar files</button></div>
        </section>}
        <section style={ST.card}>
          <h2 style={ST.h}>What changed</h2>
          <p style={ST.dim}>The last 12 months, newest first. Checked by hand on {fmtDay(CHANGES_CHECKED)}. For automatic headlines, see Field Notes.</p>
          {l.length === 0 && none}
          {l.map(function (x) { return <div key={x.title + x.date} style={{ padding: "12px 0", borderTop: "1px solid #1a2338", marginTop: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8" }}>{fmtDay(x.date)}{isNew(x) && <span style={{ marginLeft: 8, color: "#06281d", background: "#34d399", borderRadius: 4, padding: "1px 6px" }}>New</span>}</div>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: "#f1f5f9", marginTop: 3 }}>{x.title}</h3>
            {x.text && <p style={Object.assign({}, ST.p, { marginTop: 3 })}>{x.text}</p>}{meta(x)}
          </div>; })}
        </section>
      </div>
    </div>
  );
}
