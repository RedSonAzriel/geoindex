// Walks a new engineer through a past upset, from the plant's own recorded data. The file is read in the browser and never uploaded.
import { useState, useEffect, useRef } from "react";
import * as H from "../../sim/records";
import { create, step, breakValve, TAGS, IDS, LIMITS } from "../../sim/vessel";
import { Trend } from "./Room";
import { C, BTN, GO, INP, mins } from "./ui";

// A made-up upset, so the page can be tried without plant data.
export function example(spec) { var s = create(spec); step(s, 900); breakValve(s, "water", "stuck"); s.waterUp = 1.45; step(s, 2700); return H.toCsv(s.history); }

// The same shape as the live model, so every other view can show it.
export function frame(spec, f, map, t, unit) {
  var v = H.at(f, map, t), P0 = spec.psia * 0.0689476, k = unit === "psi" ? 0.0689476 : 1, gas = v.gas === undefined ? P0 : v.gas * k, s = { replay: true, t: t, P0: P0, D: spec.D, L: spec.L, pv: { water: v.water === undefined ? 50 : v.water, oil: v.oil === undefined ? 50 : v.oil, gas: gas }, P: gas, loops: {}, alarms: [], log: [], history: [], tripped: null, flare: 0 };
  IDS.forEach(function (i) { var p = v[i + "Pos"], o = v[i + "Op"]; s.loops[i] = { sp: i === "gas" ? P0 : 50, auto: true, op: o === undefined ? (p === undefined ? 50 : p) : o, pos: p === undefined ? (o === undefined ? 50 : o) : p, fault: null, isolated: false, bypass: 0 }; if (v[i] !== undefined && i !== "gas") { if (v[i] > LIMITS.high) s.alarms.push([i, "high", TAGS[i].reads + " high"]); if (v[i] < LIMITS.low) s.alarms.push([i, "low", TAGS[i].reads + " low"]); } });
  s.hw = s.pv.water / 200; s.h = Math.max(s.hw, s.pv.oil / 100); return s;
}
export default function Replay(props) {
  var st = props.rec, set = props.setRec, err = useState(null), play = useState(false), raf = useRef(0), notes = useState("");
  var load = function (text, name, demo) { var f = H.parse(text); if (f.bad) { err[1](f.bad); return; } err[1](null); play[1](false); set({ f: f, name: name, demo: demo, map: H.guess(f), t: f.rows[0].t, unit: "bar" }); };
  var f = st && st.f, a = f && f.rows[0].t, b = f && f.rows[f.rows.length - 1].t;
  useEffect(function () { if (!play[0] || !st) return; var last = performance.now(), go = function (n) { var dt = Math.min(0.1, (n - last) / 1000); last = n; set(function (o) { if (!o) return o; var t = o.t + dt * (b - a) / 60; if (t >= b) { play[1](false); return Object.assign({}, o, { t: b }); } return Object.assign({}, o, { t: t }); }); raf.current = requestAnimationFrame(go); }; raf.current = requestAnimationFrame(go); return function () { cancelAnimationFrame(raf.current); }; }, [play[0], f]);
  var clock = function (t) { return f.clock ? new Date(t * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : mins(t - a); };
  var stuck = f ? H.findStuck(f, st.map) : [], every = f ? Math.max(1, Math.ceil(f.rows.length / 500)) : 1, rows = f ? f.rows.filter(function (_, i) { return i % every === 0; }).map(function (r) { var o = { t: r.t }; Object.keys(st.map).forEach(function (k) { o[k] = r.v[st.map[k]] * (k === "gas" && st.unit === "psi" ? 0.0689476 : 1); }); return o; }) : [];
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <section style={C.card}>
        <h2 style={C.h}>Replay a real upset</h2>
        <p style={Object.assign({}, C.p, { marginBottom: 12 })}>Export the readings from your plant's data recorder (its historian) as a CSV file: one time column, then one column for each tag. The file is read here, in this browser. It is not uploaded, and it is gone when you close the page.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label style={Object.assign({}, GO, { display: "inline-flex", alignItems: "center", position: "relative" })}>Choose a CSV file<input type="file" accept=".csv,.txt,text/csv" onChange={function (e) { var x = e.target.files[0]; if (!x) return; if (x.size > 60e6) { err[1]("That file is over 60 MB. Export a shorter time or fewer tags."); return; } x.text().then(function (t) { load(t, x.name, false); }).catch(function () { err[1]("The file could not be read."); }); e.target.value = ""; }} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} /></label>
          <button type="button" style={BTN} onClick={function () { load(example(props.spec), "Made-up example", true); }}>Try a made-up example</button>
          {f && <button type="button" style={BTN} onClick={function () { play[1](false); set(null); }}>Back to the live model</button>}
        </div>
        {err[0] && <p role="alert" style={{ fontSize: 13, color: "#fca5a5", marginTop: 10 }}>{err[0]}</p>}
      </section>
      {f && <section style={C.card}>
        <h2 style={C.h}>{st.name}{st.demo ? " (not real data)" : ""}</h2>
        <p style={Object.assign({}, C.p, { marginBottom: 12 })}>{f.rows.length.toLocaleString("en-US")} readings{f.cut ? " (the first " + H.MAX_ROWS.toLocaleString("en-US") + " only)" : ""}, from {clock(a)} to {clock(b)}.</p>
        {stuck.length > 0 ? <div style={{ borderLeft: "3px solid #f87171", paddingLeft: 12, marginBottom: 14 }}>{stuck.slice(0, 3).map(function (x, i) { return <p key={i} style={Object.assign({}, C.p, { marginBottom: 4 })}><b>{TAGS[x.valve].name} ignored its signal</b> from {clock(x.from)} to {clock(x.to)}. It stayed {Math.round(x.held)}% open while the signal moved between {Math.round(x.signal[0])}% and {Math.round(x.signal[1])}%. <button type="button" onClick={function () { play[1](false); set(Object.assign({}, st, { t: x.from })); }} style={{ background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, cursor: "pointer", padding: "4px 0" }}>Go there</button></p>; })}</div>
          : <p style={Object.assign({}, C.dim, { marginBottom: 12 })}>{IDS.some(function (k) { return st.map[k + "Op"] !== undefined && st.map[k + "Pos"] !== undefined; }) ? "No valve was found that ignored its signal." : "To look for a stuck valve, match both its signal and its position below."}</p>}
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 12 }}><button type="button" style={BTN} onClick={function () { if (!play[0] && st.t >= b) set(Object.assign({}, st, { t: a })); play[1](!play[0]); }}>{play[0] ? "Pause" : "Play"}</button><input type="range" aria-label="Moment in the recording" min={a} max={b} step="any" value={st.t} onChange={function (e) { play[1](false); set(Object.assign({}, st, { t: +e.target.value })); }} style={{ flex: 1, minWidth: 0 }} /><span className="g-num" style={{ fontSize: 13, color: "#e4e8ea", minWidth: 96, textAlign: "right" }}>{clock(st.t)}</span></div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,260px),1fr))", gap: 14 }}>{IDS.map(function (k) { return <div key={k}><p style={Object.assign({}, C.dim, { marginBottom: 4 })}>{TAGS[k].reads}{st.map[k] === undefined ? ": no column matched" : ""}</p><Trend s={props.s} k={k} rows={rows} span={1} now={st.t} h={90} /></div>; })}</div>
        <p style={Object.assign({}, C.p, { marginTop: 12 })}>Now open the other tabs. The 3D site, the drawing and the valve all show this moment.</p>
      </section>}
      {f && <section style={C.card}>
        <h2 style={C.h}>Which column is which</h2><p style={Object.assign({}, C.dim, { marginBottom: 12 })}>A first guess from the column names. Please check it. Levels, signals and positions should be in percent.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 12 }}>{H.NEEDS.map(function (n) { return <label key={n[0]} style={{ fontSize: 12, color: "#9aa3aa" }}>{n[1]}<select value={st.map[n[0]] === undefined ? "" : st.map[n[0]]} onChange={function (e) { var m = Object.assign({}, st.map); if (e.target.value === "") delete m[n[0]]; else m[n[0]] = +e.target.value; set(Object.assign({}, st, { map: m })); }} style={Object.assign({}, INP, { marginTop: 4 })}><option value="">None</option>{f.cols.map(function (c, i) { return f.numeric[i] ? <option key={i} value={i}>{c}</option> : null; })}</select></label>; })}
          <label style={{ fontSize: 12, color: "#9aa3aa" }}>Pressure is in<select value={st.unit} onChange={function (e) { set(Object.assign({}, st, { unit: e.target.value })); }} style={Object.assign({}, INP, { marginTop: 4 })}><option value="bar">bar</option><option value="psi">psi</option></select></label></div>
      </section>}
    </div>
  );
}
