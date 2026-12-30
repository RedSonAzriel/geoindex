// Porosity from well logs: what the density and neutron logs read, what is left after allowing for organic matter, and
// how that compares with core. Two areas: three Midland Basin wells traced from scans, 28 Marcellus wells from digital logs.
import { useState, useEffect, useRef } from "react";
import { ST, Row } from "./WellPlanner";
import { Slide, COLS, n0 } from "./PlanCharts";
import { apiLabel, logUrl } from "../forecast/section";
import * as P from "../forecast/porosity";

var pc = function (v) { return v === null || v === undefined || isNaN(v) ? "none" : (v * 100).toFixed(1) + "%"; };
var RAW = "#60a5fa", EST = "#34d399", NEU = "#fbbf24", REF = "#f4f6f7", MAX = 0.35;

function Track(props) {
  var box = useRef(null), ws = useState(600);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var log = props.log, W = ws[0], H = 460, l = 50, t = 22, a = log[0][0], b = log[log.length - 1][0], step = log[1][0] - a;
  var X = function (v) { return l + (W - l - 8) * (0.05 + Math.max(-0.05, Math.min(MAX, v))) / (MAX + 0.05); }, Y = function (d) { return t + (H - t - 8) * (d - a) / (b - a); }, every = b - a > 2000 ? 500 : b - a > 600 ? 100 : 50, ticks = [];
  for (var d = Math.ceil(a / every) * every; d <= b; d += every) ticks.push(d);
  var line = function (get) { var s = "", pen = false, last = null; log.forEach(function (r) { var v = get(r); if (v === null || v === undefined || isNaN(v)) { pen = false; return; } if (last !== null && r[0] - last > step * 1.5) pen = false; s += (pen ? "L" : "M") + X(v).toFixed(1) + " " + Y(r[0]).toFixed(1); pen = true; last = r[0]; }); return s; };
  var draw = [[NEU, function (r) { return r[2]; }], [RAW, function (r) { return r[1] === null ? null : P.porosity(r[1]); }], [EST, function (r) { return r[1] === null || (props.inside && (r[0] < props.layers[0].top || r[0] > props.layers[0].base)) ? null : P.porosity(r[1], props.set); }], [REF, function (r) { return r[5]; }]];
  return (
    <div ref={box}><svg viewBox={"0 0 " + W + " " + H} role="img" aria-label="Porosity against depth" style={{ width: "100%", height: "auto", display: "block" }}>
      {props.layers.map(function (q, i) { return <g key={q.n + q.top}><rect x={l} y={Y(Math.max(a, q.top))} width={W - l - 8} height={Math.max(0, Y(Math.min(b, q.base)) - Y(Math.max(a, q.top)))} fill={i % 2 ? "#1c2023" : "#15181a"} /><text x={W - 12} y={Y(Math.max(a, q.top)) + 15} textAnchor="end" fontSize="12" fill="#c8ced2">{q.n}</text></g>; })}
      {[0, 0.1, 0.2, 0.3].map(function (v) { return <g key={v}><line x1={X(v)} x2={X(v)} y1={t} y2={H - 8} stroke={v ? "#2d3237" : "#7d868d"} /><text x={X(v)} y={14} textAnchor="middle" fontSize="12" fill="#9aa3aa">{v * 100}%</text></g>; })}
      {ticks.map(function (d) { return <text key={d} x={l - 6} y={Y(d) + 4} textAnchor="end" fontSize="12" fill="#9aa3aa">{n0(d)}</text>; })}
      {draw.map(function (q, i) { return <path key={i} d={line(q[1])} fill="none" stroke={q[0]} strokeWidth={i === 2 ? 1.8 : 1.2} strokeOpacity={i === 2 ? 1 : 0.85} />; })}
    </svg></div>
  );
}
var Key = function (props) { return <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginTop: 8 }}>{props.items.map(function (q) { return <span key={q[1]} style={ST.dim}><i style={{ display: "inline-block", width: 14, height: 3, background: q[0], marginRight: 6, verticalAlign: "middle" }} />{q[1]}</span>; })}</div>; };

function Settings(props) {
  var s = props.s, set = function (k) { return function (x) { props.set(Object.assign({}, s, { [k]: x })); }; };
  return (
    <section style={ST.card}>
      <h2 style={ST.h}>What the rock is made of</h2>
      <Slide label="Mineral density" show={s.grain.toFixed(2) + " g/cc"} min={2.65} max={2.95} step={0.01} value={s.grain} set={set("grain")} />
      {!props.own && <Slide label="Organic carbon, percent of weight" show={s.toc.toFixed(1) + "%"} min={0} max={8} step={0.1} value={s.toc} set={set("toc")} />}
      {props.own && <Slide label="Organic carbon where the log has none" show={s.toc.toFixed(1) + "%"} min={0} max={8} step={0.1} value={s.toc} set={set("toc")} />}
      <Slide label="Density of the organic matter" show={s.kerogen.toFixed(2) + " g/cc"} min={1.1} max={1.6} step={0.01} value={s.kerogen} set={set("kerogen")} />
      <Slide label="Density of the fluid near the hole" show={s.fluid.toFixed(2) + " g/cc"} min={0.4} max={1.1} step={0.01} value={s.fluid} set={set("fluid")} />
      <p style={ST.dim}>{props.why}</p>
    </section>
  );
}

function Midland(props) {
  var d = props.d, ss = useState({ grain: 2.83, toc: 2.4, kerogen: 1.3, fluid: 1 }), s = ss[0], is = useState(0), w = d.midland[is[0]], names = d.midland;
  var core = P.mean(d.core.map(function (c) { return c[1]; })) / 100, toc = P.mean(d.core.map(function (c) { return c[2]; }));
  var cline = [names[0], names[1]].map(function (q) { return { q: q, r: q.cline }; });
  return <>
    <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
      <h2 style={ST.h}>Midland Basin, three wells traced from scanned logs</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{names.map(function (q, i) { return <button key={q.api} onClick={function () { is[1](i); }} aria-pressed={i === is[0]} style={{ background: i === is[0] ? "#12322b" : "#08090a", border: "1px solid " + (i === is[0] ? "#34d399" : "#2d3237"), color: "#e4e8ea", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }}>{q.name}</button>; })}</div>
      <p style={Object.assign({}, ST.p, { marginBottom: 8 })}><a href={logUrl(w.api)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{apiLabel(w.api)}</a>, {w.county} County{w.year ? ", logged " + w.year : ""}.{w.layers[0].rhob === null ? " This well has a neutron log only, so no porosity estimate is possible." : ""}</p>
      {w.log ? <><Track log={w.log} set={s} layers={w.layers} /><Key items={w.layers[0].rhob === null ? [[NEU, "Neutron log as printed"]] : [[EST, "Estimate"], [RAW, "Density log as printed"], [NEU, "Neutron log as printed"]]} /></> : <p style={ST.dim}>The ink on this scan is too faint to draw a curve we would stand behind, so only averages are shown.</p>}
      <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12, fontSize: 13, color: "#c8ced2" }}>
        <thead><tr style={{ color: "#9aa3aa", textAlign: "right" }}>{["Layer", "Estimate", "Density", "Neutron"].map(function (h, i) { return <th key={h} style={{ textAlign: i ? "right" : "left", padding: "4px 8px 4px 0" }}>{h}</th>; })}</tr></thead>
        <tbody>{w.layers.map(function (q) { var r = q.rhob ? P.range(q.rhob, s) : null, lime = q.n === "Strawn"; return <tr key={q.n} style={{ borderTop: "1px solid #15181a", textAlign: "right" }}><td style={{ textAlign: "left", padding: "6px 8px 6px 0" }}>{q.n}<br /><span style={ST.dim}>{n0(q.top)} to {n0(q.base)} ft{q.wash > 5 ? ", " + q.wash + "% washed out" : ""}</span></td><td style={{ color: EST, padding: "6px 8px 6px 0" }}>{!r ? "none" : lime ? "limestone, use the density log" : <><b>{pc(P.porosity(q.rhob, s))}</b><br /><span style={ST.dim}>{pc(Math.max(0, r[0]))} to {pc(r[1])}</span></>}</td><td style={{ padding: "6px 8px 6px 0" }}>{q.rhob ? pc(P.porosity(q.rhob)) : "none"}</td><td style={{ padding: "6px 0" }}>{pc(q.nphi)}</td></tr>; })}</tbody>
      </table></div>
      <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Middle value in each layer. The range moves the mineral density by 0.05 g/cc either way, which is about how well it is known without core.</p>
    </section>
    <Settings s={s} set={ss[1]} why="Starting points. Organic carbon 2.4% is the published Midland Wolfcamp average (Smye and others, 2019). Mineral density 2.83 is a compromise, not a measurement: halfway between the West Virginia match (2.76) and what the Cline core calls for (about 2.9). A lab measurement on core from this area would settle it." />
    <section style={ST.card}>
      <h2 style={ST.h}>Check against core</h2>
      <Row k="Lab porosity, Cline shale, 38 samples" c="#34d399">{pc(core)}</Row>
      <Row k="Organic carbon in the same samples">{toc.toFixed(1)}%</Row>
      {cline.map(function (c) { return <Row key={c.q.api} k={c.q.name + ", density log as printed"}>{pc(P.porosity(c.r))}</Row>; })}
      {cline.map(function (c) { return <Row key={c.q.api + "e"} k={c.q.name + ", estimate at the core's organic carbon"}>{pc(P.porosity(c.r, Object.assign({}, s, { toc: toc })))}</Row>; })}
      {cline.map(function (c) { return <Row key={c.q.api + "g"} k={c.q.name + ", mineral density that would match the core"}>{P.grainFromCore(c.r, core, { toc: toc, kerogen: s.kerogen, fluid: s.fluid }).toFixed(2)} g/cc</Row>; })}
      <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Both wells are read over the 407 ft above the Strawn, the interval the core covers. The core is from a different well, 42-173-37530, 11 miles from one and 17 from the other, so this checks the level, not foot by foot. At {s.grain.toFixed(2)} g/cc our estimate comes out {P.mean(cline.map(function (c) { return P.porosity(c.r, Object.assign({}, s, { toc: toc })); })) < core ? "below" : "above"} the core, so the method is not proven here. The printed density log lands near the core because two errors cancel: organic matter makes it read high, and minerals heavier than limestone make it read low. That will not hold everywhere. Core data: M. Al Saif, Texas A&amp;M thesis, 2024.</p>
    </section>
    <section style={ST.card}>
      <h2 style={ST.h}>What this says</h2>
      <p style={ST.p}>A neutron log on its own overstates Wolfcamp porosity two to four times, because it counts the water locked in clay. Do not use neutron-only scans for porosity.</p>
      <p style={Object.assign({}, ST.p, { marginTop: 8 })}>A density log gets close, but only core can fix the mineral density, and each 0.05 g/cc moves the answer by 2 to 3 points.</p>
      <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>Published Midland Wolfcamp porosity: 7.6% on average, give or take 3.0 (Smye and others, 2019); 2% to 12%, averaging 6% (U.S. Energy Information Administration, 2020).</p>
    </section>
  </>;
}

function Appalachia(props) {
  var all = props.d.marcellus, ss = useState({ grain: 2.76, toc: 3.1, kerogen: 1.3, fluid: 1 }), s = ss[0], drawn = all.filter(function (w) { return w.log; }), is = useState(drawn[0].api), w = drawn.find(function (q) { return q.api === is[0]; });
  var mine = function (q) { return Object.assign({}, s, { toc: q.toc === null ? s.toc : q.toc }); }, est = function (q) { return P.porosity(q.rhob, mine(q)); };
  var checked = all.filter(function (q) { return q.phie !== null; }), gaps = checked.map(function (q) { return Math.abs(est(q) - q.phie); }).sort(function (a, b) { return a - b; }), raw = checked.map(function (q) { return P.porosity(q.rhob) - q.phie; });
  var typical = (gaps[Math.floor((gaps.length - 1) / 2)] + gaps[Math.ceil((gaps.length - 1) / 2)]) / 2, neut = all.filter(function (q) { return q.nphi !== null; });
  return <>
    <section style={Object.assign({}, ST.card, { gridColumn: "1 / -1" })}>
      <h2 style={ST.h}>Marcellus, 28 West Virginia wells with digital logs</h2>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>{drawn.map(function (q) { return <button key={q.api} onClick={function () { is[1](q.api); }} aria-pressed={q.api === w.api} style={{ background: q.api === w.api ? "#12322b" : "#08090a", border: "1px solid " + (q.api === w.api ? "#34d399" : "#2d3237"), color: "#e4e8ea", borderRadius: 8, padding: "8px 12px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", minHeight: 38 }}>{q.county} County</button>; })}</div>
      <Track inside log={w.log} set={mine(w)} layers={[{ n: "Marcellus", top: w.top, base: w.base }]} />
      <Key items={[[EST, "Estimate"], [RAW, "Density log, limestone scale"], [REF, "Interpreted porosity in the state's file"]]} />
      <p style={Object.assign({}, ST.dim, { marginTop: 8 })}>The estimate uses one organic carbon value for the whole Marcellus in this well, {mine(w).toc.toFixed(1)}%, so it is drawn only there.</p>
    </section>
    <Settings s={s} set={ss[1]} own why="Mineral density 2.76 is the value that best matches the interpreted porosity in ten of these wells, with organic matter at 1.3 g/cc. One published Marcellus study used heavier minerals, 2.81 to 2.91 (Taylan and others, 2025), which would raise the estimates by 2 to 7 points. Organic carbon 3.1% is the average of the ten wells that have it." />
    <section style={ST.card}>
      <h2 style={ST.h}>Check against the interpreted logs</h2>
      <Row k="Wells with an interpreted porosity">{checked.length}</Row>
      <Row k="Estimate, typical gap" c="#34d399">{(typical * 100).toFixed(1)} points</Row>
      <Row k="Density log uncorrected reads high by">{(P.mean(raw) * 100).toFixed(1)} points</Row>
      <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>The interpreted curves are somebody else's calculation, not core, and they leave out water held in clay. The mineral density was picked to fit them, so this shows the method is consistent, not that it is right. No public core porosity was found for these wells.</p>
    </section>
    <section style={ST.card}>
      <h2 style={ST.h}>All 28 wells, Marcellus average</h2>
      <Row k={"Average, " + checked.length + " wells with their own organic carbon"} c="#34d399">{pc(P.mean(checked.map(est)))}</Row>
      <Row k={"Average, " + (all.length - checked.length) + " wells using the slider's value"}>{pc(P.mean(all.filter(function (q) { return q.toc === null; }).map(est)))}</Row>
      {neut.length > 0 && <Row k={"Neutron log, " + neut.length + " wells that have one"}>{pc(P.mean(neut.map(function (q) { return q.nphi; })))}</Row>}
      <details style={{ marginTop: 10 }}><summary style={{ cursor: "pointer", fontSize: 13, color: "#c8ced2" }}>Well by well</summary>
        {all.map(function (q) { return <Row key={q.api} k={<><a href={logUrl(q.api, "WV")} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{apiLabel(q.api, "WV")}</a>{", " + q.county + ", " + n0(q.top) + " to " + n0(q.base) + " ft" + (q.toc === null ? ", no organic carbon log" : "")}</>}>{est(q) < 0 ? "below zero" : pc(est(q))}</Row>; })}
      </details>
      <p style={Object.assign({}, ST.dim, { marginTop: 10 })}>Layer picks and logs: West Virginia Geological and Economic Survey. Included: every well with a pick, a density log over at least 90% of the layer, and 20 ft or more of Marcellus. Washed-out hole was not screened. Wells without their own organic carbon curve are much less certain, because one value cannot suit them all. An estimate below zero means these settings do not suit that well.</p>
    </section>
  </>;
}

export default function Porosity() {
  var ds = useState(null), d = ds[0], es = useState(false), ts = useState("mid"), t = ts[0];
  useEffect(function () { fetch("/porosity.json").then(function (r) { if (!r.ok) throw new Error(); return r.json(); }).then(ds[1]).catch(function () { es[1](true); }); }, []);
  if (es[0]) return <p style={ST.p}>The log data could not be loaded. Reload the page to try again.</p>;
  if (!d) return <p style={ST.p}>Loading the logs.</p>;
  return (
    <div>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>{[["mid", "Midland Basin"], ["app", "Marcellus"]].map(function (q) { return <button key={q[0]} onClick={function () { ts[1](q[0]); }} aria-pressed={t === q[0]} style={{ minHeight: 38, padding: "0 14px", borderRadius: 8, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (t === q[0] ? "#34d399" : "#2d3237"), background: t === q[0] ? "#12322b" : "#08090a", color: "#e4e8ea" }}>{q[1]}</button>; })}</div>
      <div style={{ display: "grid", gridTemplateColumns: COLS, gap: 16, alignItems: "start" }}>{t === "mid" ? <Midland d={d} /> : <Appalachia d={d} />}</div>
    </div>
  );
}
