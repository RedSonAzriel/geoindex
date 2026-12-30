import { useState } from "react";
import { ST } from "./WellPlanner";
import { sizeSeparator, chord, EXAMPLE } from "../lib/separator";

var inp = { width: "100%", minWidth: 0, background: "#080e1a", border: "1px solid #1a2338", color: "#e2e8f0", borderRadius: 5, padding: "8px 8px", fontSize: 13, fontFamily: "inherit", marginTop: 4 };
var lab = { fontSize: 12, color: "#94a3b8", display: "block" };
var MAIN = [["gas", "Gas, million ft³ a day"], ["oil", "Oil, barrels a day"], ["water", "Water, barrels a day"], ["psia", "Pressure, psia"], ["tempF", "Temperature, °F"], ["api", "Oil gravity, °API"], ["sg", "Gas gravity (air = 1)"], ["tOil", "Oil holding time, minutes"]];
var MORE = [["gasCp", "Gas viscosity, cP"], ["micronGas", "Oil drop size in gas, microns"]], WET = [["waterSG", "Water gravity"], ["tWater", "Water holding time, minutes"], ["oilCp", "Oil viscosity, cP"], ["waterCp", "Water viscosity, cP"], ["micronWater", "Water drop size, microns"], ["micronOil", "Oil drop size in water, microns"]];

function Vessel(props) {
  var p = props.pick, up = props.kind === "vertical", v = props.v, W = 420, H = up ? 300 : 180, k = up ? 250 / p.L : 340 / p.L, L = p.L * k, D = Math.max(30, Math.min(up ? 160 : 130, p.d / 12 * k));
  var hold = v.oil * v.tOil + v.water * v.tWater, wet = v.water > 0 ? v.water * v.tWater / hold : 0;
  if (up) {
    var x = (W - D) / 2 - 60, area = Math.PI / 4 * Math.pow(p.d / 12, 2), h = Math.min(0.75, hold / 1440 * 5.614583 / area / p.L) * L, wh = h * wet, base = 24 + L;
    return <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto", background: "#080e1a", borderRadius: 8 }} role="img" aria-label="Upright separator">
      <clipPath id="sv"><rect x={x} y="24" width={D} height={L} rx={Math.min(D / 2, 26)} /></clipPath><g clipPath="url(#sv)"><rect x={x} y="24" width={D} height={L} fill="#16213a" /><rect x={x} y={base - h} width={D} height={h - wh} fill="#b45309" /><rect x={x} y={base - wh} width={D} height={wh} fill="#2563eb" /></g><rect x={x} y="24" width={D} height={L} rx={Math.min(D / 2, 26)} fill="none" stroke="#cbd5e1" strokeWidth="2" />
      <g fontSize="12" fill="#cbd5e1"><text x={x + D + 14} y="60">Gas</text><text x={x + D + 14} y={base - wh - (h - wh) / 2 + 4}>Oil</text>{wet > 0 && <text x={x + D + 14} y={base - wh / 2 + 4}>Water</text>}<text x={x + D + 60} y={24 + L / 2}>{p.L.toFixed(1)} ft tall</text><text x={x + D + 60} y={42 + L / 2}>{p.d} in wide</text></g></svg>;
  }
  var y = 24, X = 40, wy = chord(0.5 * wet) * D;
  return <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto", background: "#080e1a", borderRadius: 8 }} role="img" aria-label="Horizontal separator, half full">
    <clipPath id="sh"><rect x={X} y={y} width={L} height={D} rx={Math.min(D / 2, 30)} /></clipPath><g clipPath="url(#sh)"><rect x={X} y={y} width={L} height={D} fill="#16213a" /><rect x={X} y={y + D / 2} width={L} height={D / 2} fill="#b45309" /><rect x={X} y={y + D - wy} width={L} height={wy} fill="#2563eb" /></g><rect x={X} y={y} width={L} height={D} rx={Math.min(D / 2, 30)} fill="none" stroke="#cbd5e1" strokeWidth="2" />
    <g fontSize="12" fill="#e2e8f0" textAnchor="middle"><text x={X + L / 2} y={y + D / 4 + 4}>Gas</text><text x={X + L / 2} y={y + D / 2 + (D / 2 - wy) / 2 + 4}>Oil</text>{wy > 14 && <text x={X + L / 2} y={y + D - wy / 2 + 4}>Water</text>}<text x={X + L / 2} y={y + D + 20} fill="#94a3b8">{p.L.toFixed(1)} ft long, {p.d} in wide</text></g></svg>;
}

export default function Separator() {
  var s = useState(EXAMPLE), k = useState("vertical"), m = useState(false), v = s[0], kind = k[0], r = sizeSeparator(v, kind);
  var field = function (f) { return <label key={f[0]} style={lab}>{f[1]}<input type="number" step="any" style={inp} value={isNaN(v[f[0]]) ? "" : v[f[0]]} onChange={function (e) { s[1](Object.assign({}, v, { [f[0]]: e.target.value === "" ? NaN : +e.target.value })); }} /></label>; };
  var pill = function (id, text) { var on = kind === id; return <button type="button" key={id} aria-pressed={on} onClick={function () { k[1](id); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 8, fontSize: 12, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: on ? "#34d39920" : "#111b2e", color: on ? "#34d399" : "#cbd5e1" }}>{text}</button>; };
  var grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 10 }, td = { padding: "6px 8px 6px 0", fontSize: 12, color: "#cbd5e1", borderTop: "1px solid #1a2338" };
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,400px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={ST.card}>
        <h2 style={ST.h}>What flows in</h2>
        <p style={Object.assign({}, ST.p, { marginBottom: 12 })}>A separator splits a well's flow into gas, oil and water. Enter the flow and conditions inside the vessel.</p>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>{pill("vertical", "Upright")}{pill("horizontal", "Lying down, half full")}</div>
        <div style={grid}>{MAIN.map(field)}</div>
        {v.water > 0 && <><h3 style={Object.assign({}, ST.h, { fontSize: 13, margin: "16px 0 8px" })}>Water</h3><div style={grid}>{WET.map(field)}</div></>}
        <button type="button" aria-expanded={m[0]} onClick={function () { m[1](!m[0]); }} style={{ background: "none", border: 0, color: "#60a5fa", fontSize: 12, fontFamily: "inherit", cursor: "pointer", padding: "12px 0" }}>{m[0] ? "Hide" : "Show"} drop size and gas viscosity</button>
        {m[0] && <div style={grid}>{MORE.map(field)}</div>}
        <div><button type="button" onClick={function () { s[1](EXAMPLE); }} style={{ minHeight: 36, padding: "0 12px", background: "#111b2e", border: "1px solid #1e2d45", color: "#cbd5e1", borderRadius: 8, fontSize: 12, fontFamily: "inherit", cursor: "pointer" }}>Back to the example</button></div>
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>First-pass size</h2>
        {r.bad.length ? <div role="alert" style={{ color: "#f87171", fontSize: 13, lineHeight: 1.6 }}>{r.bad.map(function (b) { return <div key={b}>{b}</div>; })}</div> : <>
          {r.pick ? <><div style={{ fontSize: 26, fontWeight: 800, color: "#34d399", marginBottom: 4 }}>{r.pick.d} in × {r.pick.L.toFixed(1)} ft</div><p style={Object.assign({}, ST.dim, { marginBottom: 10 })}>{r.unusual ? "The closest standard size. Its shape is a little outside the usual range." : "The standard size that needs the least steel."} Inside width by length between the end caps. The length is set by {r.pick.by}.</p><Vessel pick={r.pick} kind={kind} v={v} /></>
            : <p role="status" style={{ fontSize: 14, color: "#fbbf24", lineHeight: 1.6 }}>No single standard vessel fits. {kind === "vertical" ? "Try it lying down, or split the flow between two vessels." : r.maxD < 16 ? "The water will not settle out in time. Hold the oil longer, or heat it to thin it." : "Try it upright, or split the flow between two vessels."}</p>}
          <div style={{ overflowX: "auto", marginTop: 14 }}><table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr>{["Width, in", "Length, ft", "Length ÷ width", "Set by", ""].map(function (h) { return <th key={h} style={{ textAlign: "left", fontSize: 11, color: "#94a3b8", padding: "4px 8px 4px 0" }}>{h}</th>; })}</tr></thead>
            <tbody>{r.rows.filter(function (x) { return x.slim > r.range[0] * 0.6 && x.slim < r.range[1] * 1.7; }).map(function (x) { var on = r.pick && x.d === r.pick.d; return <tr key={x.d} style={{ background: on ? "#34d39914" : "none" }}><td style={td}>{x.d}</td><td style={td}>{x.L.toFixed(1)}</td><td style={td}>{x.slim.toFixed(1)}</td><td style={td}>{x.by}</td><td style={Object.assign({}, td, { color: x.good ? "#34d399" : "#94a3b8" })}>{x.d < r.minD ? "Too narrow" : x.d > r.maxD ? "Too wide for the water to settle" : x.good ? "Works" : "Unusual shape"}</td></tr>; })}</tbody></table></div>
          <div style={{ marginTop: 14, fontSize: 12, color: "#94a3b8", lineHeight: 1.7 }}>
            {r.need.map(function (n) { return <div key={n[0]}>{n[0]}: at least <b style={{ color: "#e2e8f0" }}>{n[1].toFixed(1)} in</b></div>; })}
            {r.maxD < Infinity && <div>Widest that still lets the water settle: <b style={{ color: "#e2e8f0" }}>{Math.floor(r.maxD)} in</b></div>}
            {v.gas > 0 && <div>Gas z-factor {r.z.toFixed(3)}, density {r.rhoG.toFixed(2)} lb/ft³. Oil density {r.rhoO.toFixed(1)} lb/ft³.</div>}
          </div>
          <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Left out: foam, surges, sand, the mist pad, inlet and outlet parts, wall thickness and relief valves. Usual shape here is {r.range[0]} to {r.range[1]} times longer than wide.</p></>}
      </section>
    </div>
  );
}
