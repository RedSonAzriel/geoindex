import { useState, useMemo } from "react";
import { ROCKS, SURE, CURVES, matchCurves, toUnits, parseForest, features, classify, beds } from "../lib/litho";
import { lengthUnit } from "../lib/holevolume";
import score from "../data/litho-score.json";
import { saveCsv } from "./csv";

var LABEL = { GR: "Gamma ray", RHOB: "Density", NPHI: "Neutron", DTC: "Sonic", RDEP: "Deep resistivity", PEF: "Photoelectric" };
var lab = { display: "grid", gap: 4, fontSize: 12, color: "#94a3b8" }, inp = { background: "#111b2e", border: "1px solid #1e2d45", color: "#e2e8f0", padding: "9px 10px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", width: "100%", minWidth: 0 }, dim = { fontSize: 12, color: "#94a3b8", lineHeight: 1.6 };
var pct = function (x) { return Math.round(x * 100) + "%"; }, cache = null;
function model() { if (!cache) cache = fetch("/litho.bin").then(function (r) { if (!r.ok) throw new Error("The rock-type model did not load."); return r.arrayBuffer(); }).then(parseForest).catch(function (e) { cache = null; throw e; }); return cache; }

// Shown under a log. The model file is only fetched when asked for; the log itself never leaves the browser.
export default function RockType(props) {
  var l = props.log, list = l.curves.slice(1), auto = useMemo(function () { return matchCurves(list); }, [l]);
  var ms = useState(auto), rs = useState(null), es = useState(""), bs = useState(false), ds = useState(""), pick = ms[0], unit = lengthUnit(l.depth.unit) || lengthUnit(ds[0]);
  var okay = pick.GR !== undefined && (pick.RHOB !== undefined || pick.NPHI !== undefined || pick.DTC !== undefined);
  function run() {
    bs[1](true); es[1]("");
    model().then(function (f) { setTimeout(function () { try {
      var depth = l.depth.data.map(function (d) { return d * unit; }), x = {}; CURVES.forEach(function (k) { if (pick[k] !== undefined) x[k] = toUnits(k, list[pick[k]].data, list[pick[k]].unit); });
      var r = classify(f, features(depth, x)); rs[1]({ r: r, beds: beds(depth, r), depth: depth });
    } catch (e) { es[1](e.message); } bs[1](false); }, 30); }).catch(function (e) { es[1](e.message); bs[1](false); });
  }
  var o = rs[0], share = null, total = 0;
  if (o) { share = {}; o.r.rock.forEach(function (c, i) { if (c < 0) return; total++; var k = o.r.sure[i] < SURE ? -2 : c; share[k] = (share[k] || 0) + 1; }); }
  var H = 460, W = 760, top = o && o.beds[0].from, end = o && o.beds[o.beds.length - 1].to, y = function (z) { return 10 + (z - top) / Math.max(end - top, 1e-9) * (H - 20); }, color = function (c) { return c === -1 ? "#080e1a" : c === -2 ? "url(#unsure)" : ROCKS[c][1]; };
  var grLine = ""; if (o && total) { var g = toUnits("GR", list[pick.GR].data, ""), step = Math.max(1, Math.floor(g.length / 700)), up = true; for (var i = 0; i < g.length; i += step) { if (g[i] === null) { up = true; continue; } grLine += (up ? "M" : "L") + (170 + Math.min(200, Math.max(0, g[i])) / 200 * 240).toFixed(1) + " " + y(o.depth[i]).toFixed(1); up = false; } }
  var ticks = []; if (o) for (var t = 0; t <= 6; t++) ticks.push(top + (end - top) * t / 6);
  return (
    <div style={{ marginTop: 20, borderTop: "1px solid #26365a", paddingTop: 16 }}>
      <h3 style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }}>Rock type</h3>
      <p style={Object.assign({}, dim, { marginBottom: 12 })}>A Random Forest model names the rock at each depth. It needs gamma ray and at least one of density, neutron or sonic. More curves help.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 10, marginBottom: 12 }}>
        {CURVES.map(function (k) { return <label key={k} style={lab}>{LABEL[k]}<select style={inp} value={pick[k] === undefined ? "" : pick[k]} onChange={function (e) { var n = Object.assign({}, pick); if (e.target.value === "") delete n[k]; else n[k] = +e.target.value; ms[1](n); rs[1](null); }}><option value="">none</option>{list.map(function (c, i) { return <option key={i} value={i}>{c.name}</option>; })}</select></label>; })}
        {!lengthUnit(l.depth.unit) && <label style={lab}>Depth unit<select style={inp} value={ds[0]} onChange={function (e) { ds[1](e.target.value); rs[1](null); }}><option value="">Choose</option><option value="ft">feet</option><option value="m">metres</option></select></label>}
      </div>
      <button type="button" onClick={run} disabled={!okay || !unit || bs[0]} style={{ background: "#34d399", border: 0, color: "#06281d", fontWeight: 700, borderRadius: 8, padding: "10px 16px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", opacity: !okay || !unit || bs[0] ? 0.5 : 1 }}>{bs[0] ? "Reading the log" : "Name the rocks"}</button>
      {!okay ? <span role="status" style={{ fontSize: 12, color: "#fbbf24", marginLeft: 10 }}>Choose a gamma ray curve and one of density, neutron or sonic.</span> : !unit ? <span role="status" style={{ fontSize: 12, color: "#fbbf24", marginLeft: 10 }}>Choose the depth unit. The file does not say.</span> : null}
      {es[0] && <p role="alert" style={{ fontSize: 13, color: "#f87171", marginTop: 10 }}>{es[0]}</p>}
      {o && (total === 0 ? <p role="status" style={{ fontSize: 13, color: "#fbbf24", marginTop: 12 }}>No depth has both gamma ray and one of the other curves.</p> : <>
        <div style={{ display: "flex", gap: "6px 16px", flexWrap: "wrap", margin: "16px 0 10px", fontSize: 12, color: "#cbd5e1" }}>{ROCKS.map(function (r, c) { return share[c] ? <span key={r[0]}><span style={{ display: "inline-block", width: 10, height: 10, background: r[1], borderRadius: 2, marginRight: 6 }} />{r[0]} {pct(share[c] / total)}</span> : null; })}{share[-2] ? <span><span style={{ display: "inline-block", width: 10, height: 10, background: "repeating-linear-gradient(45deg,#475569 0 2px,#0c1322 2px 4px)", borderRadius: 2, marginRight: 6 }} />Not sure {pct(share[-2] / total)}</span> : null}</div>
        <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto", background: "#080e1a", borderRadius: 8 }} role="img" aria-label="Rock type by depth beside the gamma ray curve">
          <defs><pattern id="unsure" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#0c1322" /><rect width="2.5" height="6" fill="#475569" /></pattern></defs>
          {ticks.map(function (z) { return <g key={z}><line x1="64" x2={W - 10} y1={y(z)} y2={y(z)} stroke="#16213a" /><text x="58" y={y(z) + 4} fontSize="12" fill="#94a3b8" textAnchor="end">{Math.round(z / unit).toLocaleString("en-US")}</text></g>; })}
          {o.beds.map(function (b, i) { return <rect key={i} x="70" width="80" y={y(b.from)} height={Math.max(0.6, y(b.to) - y(b.from) + 0.3)} fill={color(b.c)} />; })}
          <path d={grLine} fill="none" stroke="#4ade80" strokeWidth="1" /><text x={W - 14} y="24" fontSize="12" fill="#4ade80" textAnchor="end">Green line: gamma ray, 0 to 200</text>
          {o.beds.slice().sort(function (a, b) { return b.to - b.from - (a.to - a.from); }).slice(0, 14).sort(function (a, b) { return a.from - b.from; }).reduce(function (acc, b) { var at = (y(b.from) + y(b.to)) / 2 + 4; if (b.c >= 0 && (!acc.length || at - acc[acc.length - 1].at > 18)) acc.push({ b: b, at: at }); return acc; }, []).map(function (q) { return <text key={q.at} x="440" y={q.at} fontSize="12" fill="#e2e8f0">{ROCKS[q.b.c][0]}, {Math.round((q.b.to - q.b.from) / unit).toLocaleString("en-US")} {l.depth.unit || ds[0]}</text>; })}
        </svg>
        <button type="button" onClick={function () { saveCsv("rock-types.csv", ["Depth " + (l.depth.unit || ds[0]), "Rock", "Share of votes"], l.depth.data.map(function (d, i) { var c = o.r.rock[i]; return [d, c < 0 ? "" : ROCKS[c][0], c < 0 ? "" : +o.r.sure[i].toFixed(2)]; })); }} style={{ background: "#111b2e", border: "1px solid #1e2d45", color: "#cbd5e1", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", margin: "12px 0" }}>Export CSV</button>
      </>)}
      <details style={Object.assign({}, dim, { marginTop: 10 })}><summary style={{ cursor: "pointer", color: "#cbd5e1" }}>How good is it? Right {pct(score.accuracy)} of the time on {score.wells_tested} wells it had never seen</summary>
        <p style={{ margin: "8px 0" }}>Calling everything shale would score {pct(score.all_shale)}. Single wells ran from {pct(score.worst_well)} to {pct(score.best_well)}. Where at least half the votes agree, it was right {pct(score.sure[1].accuracy)} of the time; anything less is drawn as "not sure".</p>
        <div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", fontSize: 12, minWidth: 380 }}><thead><tr>{["Rock", "Found, of all there was", "Right, when it said so"].map(function (x) { return <th key={x} style={{ textAlign: "left", padding: "4px 14px 4px 0", color: "#94a3b8" }}>{x}</th>; })}</tr></thead><tbody>{score.classes.map(function (c, i) { return <tr key={c} style={{ borderTop: "1px solid #1a2338" }}><td style={{ padding: "4px 14px 4px 0", color: "#e2e8f0" }}>{c}</td><td>{pct(score.found[i])}</td><td>{pct(score.right[i])}</td></tr>; })}</tbody></table></div>
        <p style={{ margin: "8px 0" }}><b style={{ color: "#fbbf24" }}>All {score.wells_trained + score.wells_tested} wells are offshore Norway.</b> It has not been tested in Africa and may do worse there. Shaly sandstone and marl are often missed. It does not know granite, basalt or volcanic flows and will call them something else. Check it against cuttings or core.</p>
        <p>Data: FORCE 2020 competition (Bormann, Aursand, Dilib, Dischington and Manral), CC BY 4.0. Logs from the Norwegian government, NLOD 2.0.</p></details>
    </div>
  );
}
