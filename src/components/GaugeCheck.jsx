import { useState } from "react";
import { parseTable } from "../lib/decline";
import { readGauges, exampleGauges, KINDS } from "../lib/gauges";
import { MAX_BYTES } from "../lib/las";
import { saveCsv } from "./csv";

var p = { fontSize: 13, color: "#9aa3aa", lineHeight: 1.55, marginBottom: 12 }, inp = { background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "10px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit" }, btn = Object.assign({}, inp, { minHeight: 40, cursor: "pointer" });
var CLR = { failed: "#f87171", watch: "#fbbf24", ok: "#34d399", unknown: "#9aa3aa" }, WORD = { failed: "Failed", watch: "Watch", ok: "Working", unknown: "Not known" };

function Strip(props) {
  var s = props.s, n = s.v.length, W = 800, H = 90, good = s.v.map(function (x, i) { return x !== null && !s.found.some(function (f) { return i >= f.from && i <= f.to; }) ? x : null; }), vals = good.filter(function (x) { return x !== null; }).sort(function (a, b) { return a - b; });
  var lo = vals[Math.floor(vals.length * 0.01)], hi = vals[Math.floor(vals.length * 0.99)], pad = (hi - lo) * 0.15 || 1, x = function (i) { return i / Math.max(1, n - 1) * W; }, y = function (v) { return H - 4 - (Math.min(hi + pad, Math.max(lo - pad, v)) - lo + pad) / (hi - lo + 2 * pad) * (H - 8); }, d = "", up = true;
  good.forEach(function (v, i) { if (v === null) { up = true; return; } d += (up ? "M" : "L") + x(i).toFixed(1) + " " + y(v).toFixed(1); up = false; });
  return <svg viewBox={"0 0 " + W + " " + H} preserveAspectRatio="none" style={{ width: "100%", height: 90, background: "#08090a", borderRadius: 6, display: "block" }} role="img" aria-label={s.name + " over time, with bad readings marked"}>
    {s.found.map(function (f, i) { return <rect key={i} x={x(f.from) - 1} width={Math.max(3, x(f.to) - x(f.from) + 2)} y="0" height={H} fill="#f87171" opacity={f.kind === "jump" ? 0.75 : 0.3} />; })}<path d={d} fill="none" stroke="#60a5fa" strokeWidth="1.5" vectorEffect="non-scaling-stroke" /></svg>;
}

export default function GaugeCheck() {
  var gs = useState(null), es = useState(""), ws = useState(0), g = gs[0];
  function load(text) { es[1](""); ws[1](0); try { var r = readGauges(parseTable(text)); if (!r.wells.length) throw new Error("No column of readings was found."); gs[1](r); } catch (e) { gs[1](null); es[1](e.message); } }
  function open(f) { if (!f) return; if (f.size > MAX_BYTES) return es[1]("This file is larger than 10 MB."); f.text().then(load); }
  var w = g && g.wells[Math.min(ws[0], g.wells.length - 1)];
  function save() { var rows = []; g.wells.forEach(function (q) { q.sensors.forEach(function (s) { s.found.forEach(function (f) { rows.push([q.name, s.name, KINDS[f.kind], q.dates[f.from], q.dates[f.to], f.days, f.value === null ? "" : f.value]); }); }); }); saveCsv("bad-readings.csv", ["Well", "Sensor", "Problem", "From", "To", "Rows", "Reading"], rows); }
  return (
    <section style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, minWidth: 0 }} onDragOver={function (e) { e.preventDefault(); }} onDrop={function (e) { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
      <h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 6 }}>Check gauges for faults</h2>
      <p style={p}>Choose a CSV file of daily readings: a date, one column for each sensor and, if you have it, hours on stream. One file can hold many wells. It is read inside your browser and never sent to us.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label style={Object.assign({}, btn, { background: "#34d399", borderColor: "#34d399", color: "#06281d", fontWeight: 700, position: "relative" })}>Choose a CSV file<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={function (e) { open(e.target.files[0]); e.target.value = ""; }} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>
        <button type="button" style={btn} onClick={function () { load(exampleGauges()); }}>Try a made-up well</button>
        {g && <button type="button" style={btn} onClick={save}>Export bad readings</button>}
      </div>
      {es[0] && <p role="alert" style={Object.assign({}, p, { color: "#f87171", margin: "10px 0 0" })}>{es[0]}</p>}
      {g && <>
        {g.wells.length > 1 && <select aria-label="Well" style={Object.assign({}, inp, { marginTop: 14 })} value={ws[0]} onChange={function (e) { ws[1](+e.target.value); }}>{g.wells.map(function (q, i) { var bad = q.sensors.filter(function (s) { return s.health.state === "failed"; }).length; return <option key={q.name} value={i}>{q.name}{bad ? ": " + bad + " failed" : ""}</option>; })}</select>}
        {!g.onName && <p style={Object.assign({}, p, { color: "#fbbf24", margin: "12px 0 0" })}>No column of hours on stream was found, so a zero cannot be told from a shut-in well. Zeros and gaps are not flagged.</p>}
        {w.sensors.map(function (s) { var h = s.health, long = s.found.slice().sort(function (a, b) { return b.days - a.days; }).slice(0, 4); return (
          <div key={s.name} style={{ borderTop: "1px solid #24282c", marginTop: 14, paddingTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 6 }}><b style={{ fontSize: 13, color: "#e4e8ea", overflowWrap: "anywhere" }}>{s.name}</b><span style={{ fontSize: 12, fontWeight: 700, color: CLR[h.state] }}>{WORD[h.state]}{h.state === "failed" ? " since " + w.dates[h.since] : ""}</span></div>
            <Strip s={s} />
            <div style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.6, marginTop: 6 }}>{h.state === "watch" ? h.text + ". " : ""}{long.length ? long.map(function (f) { return KINDS[f.kind] + (f.kind === "stuck" ? " (" + f.value + ")" : "") + ": " + w.dates[f.from] + (f.days > 1 ? " to " + w.dates[f.to] : ""); }).join("; ") + (s.found.length > 4 ? "; and " + (s.found.length - 4) + " more" : "") + "." : "No bad readings found."}</div>
          </div>); })}
        <p style={Object.assign({}, p, { margin: "14px 0 0" })}>Red marks readings that look wrong. A real, sudden change in the well can look like a fault, so check before you replace anything. This finds faults that have happened. It does not predict the next one.</p>
      </>}
    </section>
  );
}
