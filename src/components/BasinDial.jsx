import { useState, useEffect } from "react";
import { STATUS_ORDER, STATUS_CLR } from "../data/status";

var shapes = null; // one download for the whole visit
function load() { return shapes || (shapes = fetch("/provinces.geojson").then(function (r) { return r.json(); }).then(function (g) { return g.features; }).catch(function () { shapes = null; return []; })); }
function at(r, deg) { var a = (deg - 90) * Math.PI / 180; return (r * Math.cos(a)).toFixed(2) + " " + (r * Math.sin(a)).toFixed(2); }
function arc(r, a, b) { return "M" + at(r, a) + "A" + r + " " + r + " 0 0 1 " + at(r, b); }
function side(v, plus, minus) { return Math.abs(v).toFixed(2) + "\u00B0 " + (v >= 0 ? plus : minus); }

// The basin in its surroundings, inside a ring of five parts: one for each stage from Frontier to Production.
export default function BasinDial(props) {
  var b = props.basin, st = useState([]), stage = STATUS_ORDER.indexOf(b.status), color = STATUS_CLR[b.status], span = Math.max(7, Math.min(16, Math.sqrt(b.area_km2) / 55));
  useEffect(function () { var dead = false; load().then(function (f) { if (!dead) st[1](f); }); return function () { dead = true; }; }, []);
  function d(g) { return (g.type === "Polygon" ? [g.coordinates] : g.coordinates).map(function (p) { return p.map(function (ring) { return "M" + ring.map(function (c) { return ((c[0] - b.lng) / span * 70).toFixed(1) + " " + ((b.lat - c[1]) / span * 70).toFixed(1); }).join("L") + "Z"; }).join(""); }).join(""); }
  return <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 18 }}>
    <svg viewBox="-104 -104 208 208" width="150" height="150" style={{ flexShrink: 0 }} role="img" aria-label={b.name + ", " + b.status + " stage, " + (stage + 1) + " of 5"}>
      <defs><clipPath id="dial-in"><circle r="70" /></clipPath><radialGradient id="dial-glow" cy="80%"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></radialGradient></defs>
      <circle r="70" fill="#0b0c0e" /><circle r="70" fill="url(#dial-glow)" />
      <g clipPath="url(#dial-in)">{st[0].map(function (f) { var on = f.properties.code === b.prov; return <path key={f.properties.code} d={d(f.geometry)} fill={on ? color : "none"} fillOpacity=".22" stroke={on ? color : "#6b747b"} strokeWidth={on ? 1.6 : 0.7} strokeLinejoin="round" />; })}<path d="M-70 0H-8M8 0H70M0 -70V-8M0 8V70" stroke="#e4e8ea" strokeOpacity=".22" strokeWidth=".8" /><circle r="4" fill={color} stroke="#fff" strokeWidth="1.4" /></g>
      <circle r="70" fill="none" stroke="#3a4147" strokeWidth="1" />
      {STATUS_ORDER.map(function (s, i) { return <path key={s} d={arc(84, i * 72 + 3, i * 72 + 69)} fill="none" stroke={i <= stage ? color : "#2d3237"} strokeWidth="7" />; })}
      {Array.from({ length: 60 }, function (_, i) { return <path key={i} d={"M" + at(i % 12 ? 97 : 94, i * 6) + "L" + at(101, i * 6)} stroke="#6b747b" strokeWidth={i % 12 ? 0.7 : 1.4} />; })}
    </svg>
    <div style={{ minWidth: 0 }}>
      <div className="g-num" style={{ fontSize: 17, color: "#f4f6f7", lineHeight: 1.4, whiteSpace: "nowrap" }}>{side(b.lat, "N", "S")}<br />{side(b.lng, "E", "W")}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: color, marginTop: 8 }}>{b.status}</div>
      <div style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.45 }}>Stage {stage + 1} of 5. Centre and outline are approximate.</div>
    </div>
  </div>;
}
