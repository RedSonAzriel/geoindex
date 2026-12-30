import { useState } from "react";
import { ST } from "./WellPlanner";
import { checkWell, cementJobs, EXAMPLE } from "../lib/welldiagram";

var STEEL = "#c8ced2", CEMENT = "#7d868d", ROCK = "#3b2f23", TUBE = "#60a5fa", PACK = "#f87171";
var W = 520, H = 620, TOP = 24, MID = 260;
var inp = { width: "100%", minWidth: 58, background: "#08090a", border: "1px solid #24282c", color: "#e4e8ea", borderRadius: 5, padding: "7px 6px", fontSize: 12, fontFamily: "inherit" };
var btn = { background: "#171a1d", border: "1px solid #2d3237", color: "#c8ced2", borderRadius: 8, padding: "8px 12px", fontSize: 12, fontFamily: "inherit", cursor: "pointer" };
var th = { textAlign: "left", fontSize: 11, fontWeight: 600, color: "#9aa3aa", padding: "4px 6px 4px 0", verticalAlign: "bottom" };
var n0 = function (v) { return Math.round(v).toLocaleString("en-US"); };

function Drawing(props) {
  var w = props.well, deep = w.casings[w.casings.length - 1].base, wide = Math.max.apply(null, w.casings.map(function (p) { return p.hole; }));
  var y = function (d) { return TOP + d / deep * (H - TOP - 20); }, k = 110 / (wide / 2), jobs = cementJobs(w);
  // One scale for every pipe. A wall is never thinner than 2 pixels, or it would vanish.
  var pair = function (key, inner, outer, top, base, fill, min) { var a = inner / 2 * k, b = Math.max(outer / 2 * k, a + (min || 0)), o = { y: y(top), height: Math.max(1, y(base) - y(top)), width: b - a, fill: fill }; return <g key={key}><rect x={MID - b} {...o} /><rect x={MID + a} {...o} /></g>; };
  var last = -99;
  return (
    <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto", background: "#08090a", borderRadius: 8 }} role="img" aria-label={"Well with " + w.casings.length + " casings to " + n0(deep) + " feet"}>
      <rect x="0" y={TOP} width={W} height={H - TOP} fill={ROCK} opacity="0.45" />
      {w.casings.map(function (p, i) { var from = i ? w.casings[i - 1].base : 0; return <rect key={"h" + i} x={MID - p.hole / 2 * k} width={p.hole * k} y={y(from)} height={y(p.base) - y(from)} fill="#0b0c0e" />; })}
      {jobs.map(function (j, i) { return j.parts.map(function (q, n) { return pair("c" + i + "-" + n, w.casings[i].od, q.wall, q.top, q.base, CEMENT); }); })}
      {w.casings.map(function (p, i) { var x = p.od / 2 * k, s = 7, b = y(p.base); return <g key={"p" + i}>{pair("w", p.id, p.od, p.top, p.base, STEEL, 2)}<path d={"M" + (MID - x) + " " + (b - s) + "l" + -s + " " + s + "h" + s + "z M" + (MID + x) + " " + (b - s) + "l" + s + " " + s + "h" + -s + "z"} fill={STEEL} /></g>; })}
      {w.tubing && pair("t", w.tubing.id, w.tubing.od, 0, w.tubing.base, TUBE, 2)}
      {w.tubing && w.packers.map(function (d, i) { var c = w.casings.filter(function (p) { return p.top <= d && d < p.base; }).pop(); return c ? <g key={"k" + i}>{[-1, 1].map(function (s) { var a = w.tubing.od / 2 * k, b = c.id / 2 * k; return <rect key={s} x={s < 0 ? MID - b : MID + a} width={b - a} y={y(d) - 4} height="8" fill={PACK} />; })}</g> : null; })}
      {w.casings.map(function (p, i) { var at = Math.max(y(p.base) - 4, last + 30); at = Math.min(at, H - 18 - (w.casings.length - 1 - i) * 30); last = at; return <g key={"l" + i} fontSize="12"><line x1={MID + p.od / 2 * k + 8} y1={y(p.base) - 2} x2="394" y2={at - 4} stroke="#6b747b" /><text x="398" y={at} fill="#e4e8ea" fontWeight="600">{(p.name || "Casing " + (i + 1)).slice(0, 18)}</text><text x="398" y={at + 14} fill="#9aa3aa">{p.od}" to {n0(p.base)} ft</text></g>; })}
      {jobs.map(function (j, i) { var p = w.casings[i]; return j.parts.length ? <g key={"m" + i}><line x1="124" x2={MID - p.od / 2 * k - 4} y1={y(p.cement)} y2={y(p.cement)} stroke="#6b747b" strokeDasharray="3 3" /><text x="120" y={y(p.cement) + 4 + (p.cement === 0 ? 12 : 0)} fontSize="11" fill="#9aa3aa" textAnchor="end">Cement top {n0(p.cement)} ft</text></g> : null; })}
    </svg>
  );
}

export default function WellDiagram() {
  var s = useState(EXAMPLE), w = s[0], ex = useState(20), bad = checkWell(w);
  var jobs = bad.length ? [] : cementJobs(w, ex[0] / 100);
  function edit(i, k, v) { s[1](Object.assign({}, w, { casings: w.casings.map(function (p, j) { return j === i ? Object.assign({}, p, { [k]: k === "name" ? v : v === "" ? (k === "cement" ? null : NaN) : +v }) : p; }) })); }
  function pipe(k, v) { s[1](Object.assign({}, w, { tubing: Object.assign({}, w.tubing, { [k]: v === "" ? NaN : +v }) })); }
  var show = function (v) { return v === null || isNaN(v) ? "" : v; };
  var cols = [["od", "Outside, in"], ["id", "Inside, in"], ["hole", "Hole, in"], ["top", "Top, ft"], ["base", "Base, ft"], ["cement", "Cement top, ft"]];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,430px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={ST.card}>
        <h2 style={ST.h}>The well</h2>
        {bad.length ? <div role="alert" style={{ color: "#f87171", fontSize: 13, lineHeight: 1.6 }}>{bad.map(function (b) { return <div key={b}>{b}</div>; })}</div> : <Drawing well={w} />}
        <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Widths are stretched so the pipes can be seen. Grey is cement, blue is tubing, red is a packer. The well is drawn straight.</p>
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>Parts</h2>
        <p style={Object.assign({}, ST.p, { marginBottom: 10 })}>The example uses common pipe sizes, but its depths are made up. It is not a design for any well. List casings from the outside in. Leave a cement top blank for no cement.</p>
        {w.casings.map(function (p, i) { var n = p.name || "Casing " + (i + 1); return <fieldset key={i} style={{ border: "none", borderTop: "1px solid #24282c", padding: "10px 0", margin: 0, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 6 }}><input aria-label={"Name of casing " + (i + 1)} style={Object.assign({}, inp, { fontWeight: 600 })} value={p.name} maxLength={24} onChange={function (e) { edit(i, "name", e.target.value); }} />
            <button type="button" aria-label={"Remove " + n} style={Object.assign({}, btn, { padding: "6px 12px" })} disabled={w.casings.length < 2} onClick={function () { s[1](Object.assign({}, w, { casings: w.casings.filter(function (_, j) { return j !== i; }) })); }}>×</button></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 }}>{cols.map(function (c) { return <label key={c[0]} style={th}>{c[1]}<input aria-label={n + ", " + c[1]} type="number" step="any" min="0" style={inp} value={show(p[c[0]])} onChange={function (e) { edit(i, c[0], e.target.value); }} /></label>; })}</div>
        </fieldset>; })}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "10px 0" }}>
          <button type="button" style={btn} disabled={w.casings.length > 5} onClick={function () { var l = w.casings[w.casings.length - 1]; s[1](Object.assign({}, w, { casings: w.casings.concat({ name: "Liner", od: Math.round(l.id * 0.78 * 8) / 8, id: Math.round(l.id * 0.66 * 8) / 8, hole: Math.floor(l.id * 8) / 8, top: Math.max(0, l.base - 300), base: Math.round(l.base * 1.15 / 100) * 100, cement: Math.max(0, l.base - 300) }) })); }}>Add a liner</button>
          <button type="button" style={btn} onClick={function () { s[1](w.tubing ? Object.assign({}, w, { tubing: null, packers: [] }) : Object.assign({}, w, { tubing: EXAMPLE.tubing, packers: [] })); }}>{w.tubing ? "Remove tubing" : "Add tubing"}</button>
          <button type="button" style={btn} onClick={function () { s[1](EXAMPLE); }}>Back to the example</button>
        </div>
        {w.tubing && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))", gap: 8 }}>
          {[["od", "Tubing outside, in"], ["id", "Tubing inside, in"], ["base", "Tubing base, ft"]].map(function (c) { return <label key={c[0]} style={th}>{c[1]}<input type="number" step="any" min="0" style={inp} value={show(w.tubing[c[0]])} onChange={function (e) { pipe(c[0], e.target.value); }} /></label>; })}
          <label style={th}>Packer depth, ft<input type="number" step="any" min="0" style={inp} value={show(w.packers.length ? w.packers[0] : null)} onChange={function (e) { s[1](Object.assign({}, w, { packers: e.target.value === "" ? [] : [+e.target.value] })); }} /></label>
        </div>}
        {jobs.length > 0 && <><h3 style={Object.assign({}, ST.h, { fontSize: 14, marginTop: 18 })}>Cement behind each casing</h3>
          <label style={{ fontSize: 12, color: "#9aa3aa" }}>Extra for an uneven open hole: <b style={{ color: "#e4e8ea" }}>{ex[0]}%</b><input type="range" min="0" max="100" step="5" value={ex[0]} onChange={function (e) { ex[1](+e.target.value); }} style={{ width: "100%", display: "block", margin: "4px 0 8px" }} /></label>
          {jobs.map(function (j, i) { return <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#c8ced2", padding: "5px 0", borderTop: "1px solid #24282c" }}><span>{j.name || "Casing " + (i + 1)}</span><b>{j.bbl ? n0(j.bbl) + " bbl" : "None"}</b></div>; })}
          <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Volume between the pipe and the hole or pipe around it, from the cement top to the base. Cement left inside the pipe, displacement and slurry density are not included. An engineer must check any real job.</p></>}
      </section>
    </div>
  );
}
