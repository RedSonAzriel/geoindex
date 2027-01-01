// The rest of the plant: compressor, oil tank and pump, water treatment and flare, and how each pushes back on the separator.
import { UNITS, SPEC, fixUnit, drain, sparePump } from "../../sim/plant";
import { C, BTN, CLR } from "./ui";
import { useState } from "react";

var pc = function (x) { return Math.round(x * 100) + "%"; };
function Bar(props) { var hot = props.v > props.hi; return <div style={{ marginTop: 10 }}><div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#e4e8ea", marginBottom: 4 }}><span>{props.label}</span><b className="g-num" style={{ color: hot ? "#f87171" : "#f4f6f7" }}>{props.text}</b></div><div style={{ height: 8, borderRadius: 4, background: "#0b0c0e", position: "relative" }}><div style={{ width: Math.min(100, props.v / props.max * 100) + "%", height: 8, borderRadius: 4, background: hot ? "#f87171" : props.color }} /><i style={{ position: "absolute", left: props.hi / props.max * 100 + "%", top: -2, width: 2, height: 12, background: "#9aa3aa" }} /></div></div>; }
function Map(props) {
  var p = props.p, hot = function (k) { return p.alarms.some(function (a) { return a[0] === k; }); }, boxes = [["compressor", 300, 20, CLR.gas, "Compressor"], ["flare", 480, 20, "#f97316", "Flare"], ["pump", 300, 90, CLR.oil, "Tank and pump"], ["water", 300, 160, CLR.water, "Water treatment"]];
  return <svg viewBox="0 0 620 210" style={{ width: "100%", maxWidth: 760, display: "block", margin: "0 auto" }} role="img" aria-label="Gas goes from the separator to the compressor, or to the flare when the compressor cannot take it. Oil goes to a tank and pump. Water goes to treatment.">
    {[["M160 92 C230 92 230 40 300 40", CLR.gas], ["M160 110H300", CLR.oil], ["M160 128 C230 128 230 180 300 180", CLR.water], ["M430 40H480", p.flareNow > 0.05 ? "#f97316" : "#2d3237"]].map(function (l) { return <path key={l[0]} d={l[0]} stroke={l[1]} strokeWidth="3" fill="none" />; })}
    <rect x="20" y="75" width="140" height="70" rx="35" fill="#171a1d" stroke="#9aa3aa" /><text x="90" y="115" fill="#f4f6f7" fontSize="15" textAnchor="middle">Separator</text>
    {boxes.map(function (b) { return <g key={b[0]}><rect x={b[1]} y={b[2]} width="130" height="40" rx="8" fill={hot(b[0]) ? "#3c1010" : "#171a1d"} stroke={hot(b[0]) ? "#f87171" : b[3]} /><text x={b[1] + 65} y={b[2] + 25} fill="#f4f6f7" fontSize="14" textAnchor="middle">{b[4]}</text></g>; })}
  </svg>;
}
export default function Plant(props) {
  var s = props.s, p = s.plant, msg = useState({});
  if (!p) return <section style={C.card}><p style={C.p}>A recording covers the separator only. Go back to the live model to see the rest of the plant.</p></section>;
  var act = function (k, fn) { return function () { var r = fn(); msg[1]({ [k]: r || "Done." }); props.touch(); }; }, fix = function (k) { return act(k, function () { var r = fixUnit(s, k); if (r && r.indexOf("Nothing") === 0) props.note("wrong"); return r; }); };
  var card = function (k, body, buttons) { var u = UNITS[k], hot = p.alarms.filter(function (a) { return a[0] === k; }); return <section key={k} style={Object.assign({}, C.card, hot.length ? { borderColor: "#f87171" } : props.sel === k ? { borderColor: "#34d399" } : {})}><h2 style={C.h}>{u.name} <span style={{ color: "#9aa3aa", fontWeight: 400, fontSize: 12 }}>{u.tag}</span></h2><p style={C.p}>{u.does}</p>{body}{hot.map(function (a) { return <p key={a[1]} role="status" style={{ fontSize: 13, color: "#fca5a5", marginTop: 8 }}>{a[1]}</p>; })}<div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: buttons ? 12 : 0 }}>{buttons}</div>{msg[0][k] && <p role="status" style={{ fontSize: 13, color: "#fbbf24", marginTop: 10 }}>{msg[0][k]}</p>}</section>; };
  return <div style={{ display: "grid", gap: 16 }}>
    <section style={C.card}><Map p={p} /><p style={Object.assign({}, C.p, { marginTop: 10 })}>A fault here pushes back. If the pump stops, the tank fills, the oil valve is held shut, the separator floods, and liquid can reach the compressor.</p></section>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,280px),1fr))", gap: 16, alignItems: "start" }}>
      {card("compressor", <><p style={Object.assign({}, C.p, { marginTop: 8 })}>Running at {pc(p.run.compressor)} of what it can do</p><Bar label="Liquid in the gas drum" text={Math.round(p.drum) + "%"} v={p.drum} hi={SPEC.drumTrip} max={100} color={CLR.gas} /></>, <><button type="button" style={BTN} onClick={fix("compressor")}>Inspect and restart</button><button type="button" style={BTN} onClick={act("compressor", function () { drain(s); })}>Drain the drum</button></>)}
      {card("pump", <><p style={Object.assign({}, C.p, { marginTop: 8 })}>Pumping at {pc(p.run.pump)} of one pump{p.spare ? ", spare running" : ""}</p><Bar label="Oil tank" text={Math.round(p.tank) + "%"} v={p.tank} hi={SPEC.tankHigh} max={100} color={CLR.oil} /></>, <><button type="button" aria-pressed={p.spare} style={BTN} onClick={act("pump", function () { sparePump(s, !p.spare); })}>{p.spare ? "Stop the spare" : "Start the spare"}</button><button type="button" style={BTN} onClick={fix("pump")}>Repair the pump</button></>)}
      {card("water", <><p style={Object.assign({}, C.p, { marginTop: 8 })}>Passing {pc(p.run.water)} of what it should</p><Bar label="Oil in the water, parts per million" text={Math.round(p.ppm)} v={p.ppm} hi={SPEC.oilInWater} max={90} color={CLR.water} /></>, <button type="button" style={BTN} onClick={fix("water")}>Wash the filters</button>)}
      {card("flare", <><p style={Object.assign({}, C.p, { marginTop: 8 })}>Burning {pc(p.flareNow)} of normal gas flow now</p><p style={Object.assign({}, C.p, { marginTop: 4 })}>So far: about {(p.flared / 86400 * props.spec.each.gas).toFixed(2)} million cubic feet</p></>, null)}
    </div>
    <p style={C.dim}>The mark on each bar is where the alarm comes in. 30 parts per million is a common limit for water going to sea; the limit at a real site is set by its regulator.</p>
  </div>;
}
