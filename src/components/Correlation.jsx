import { useState, useMemo } from "react";
import { WELL_LOCATIONS, LOCATIONS_SOURCE } from "../data/wellLocations";
import { DIGITIZED_WELLS } from "../data/realWellLogs";
import { LOG_RESULTS, RATING_RESULTS } from "../data/correlationResults";
import { rateLocation, prepareLog, alignLogs, matchReservoirs } from "../lib/correlate";
import { safeHref } from "./safeUrl";

var ST = {
  banner: { background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#c8ced2", lineHeight: 1.5 },
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 16, marginTop: 16 },
  h2: { fontSize: 16, fontWeight: 700, color: "#f4f6f7" },
  text: { fontSize: 13, color: "#c8ced2", lineHeight: 1.55 },
  small: { fontSize: 12, color: "#9aa3aa", lineHeight: 1.5 },
  label: { display: "block", fontSize: 12, color: "#9aa3aa", marginBottom: 4 },
  input: { width: "100%", boxSizing: "border-box", background: "#08090a", border: "1px solid #2d3237", color: "#e4e8ea", borderRadius: 8, padding: "9px 10px", fontSize: 14, fontFamily: "inherit" },
  cols: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(300px,100%),1fr))", gap: 20, marginTop: 14 },
  cell: { padding: "7px 10px 7px 0", borderBottom: "1px solid #24282c", textAlign: "left", fontSize: 12, color: "#c8ced2", fontWeight: 400 }
};

var FOUND = "#34d399", NOT = "#f87171";
// Every well has one basin's worth of positions, so the map frame is fixed.
var MAP = { w: 360, h: 560, lat0: 2.0, lat1: 2.7, lng0: 35.56, lng1: 36.01 };
function mapX(lng) { return (lng - MAP.lng0) / (MAP.lng1 - MAP.lng0) * MAP.w; }
function mapY(lat) { return (MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0) * MAP.h; }

// Nearest 5%: the evidence does not support anything finer.
function pct(x) { return Math.round(x * 20) * 5 + "%"; }
function num(s) { return String(s).trim() === "" ? undefined : Number(s); }

function WellMap(props) {
  var placed = WELL_LOCATIONS.filter(function (w) { return w.lat !== null; });
  function pick(e) {
    var r = e.currentTarget.getBoundingClientRect();
    props.onPick(MAP.lat1 - (e.clientY - r.top) / r.height * (MAP.lat1 - MAP.lat0), MAP.lng0 + (e.clientX - r.left) / r.width * (MAP.lng1 - MAP.lng0));
  }
  var inside = props.lat > MAP.lat0 && props.lat < MAP.lat1 && props.lng > MAP.lng0 && props.lng < MAP.lng1;
  var km10 = 10 / 111.2 / (MAP.lng1 - MAP.lng0) * MAP.w;
  return (
    <div style={{ maxWidth: 380 }}>
      <svg viewBox={"0 0 " + MAP.w + " " + MAP.h} onClick={pick} role="img" aria-label="Map of South Lokichar wells. Click to choose a location, or type it in the form." style={{ width: "100%", height: "auto", display: "block", background: "#08090a", border: "1px solid #24282c", borderRadius: 8, cursor: "crosshair" }}>
        {placed.filter(function (w) { return w.kind === "Appraisal"; }).map(function (w) {
          return <circle key={w.name} cx={mapX(w.lng)} cy={mapY(w.lat)} r="2.5" fill="#9aa3aa"><title>{w.name + ", appraisal: " + w.result}</title></circle>;
        })}
        {placed.filter(function (w) { return w.kind === "Exploration"; }).map(function (w) {
          var x = mapX(w.lng), y = mapY(w.lat), left = ["Etiir-1", "Emong-1", "Etuko-1"].indexOf(w.name) >= 0;
          return (
            <g key={w.name}>
              {w.success ? <circle cx={x} cy={y} r="5" fill={FOUND} /> : <path d={"M" + (x - 5) + " " + (y - 5) + "l10 10m0 -10l-10 10"} stroke={NOT} strokeWidth="2.5" />}
              <text x={left ? x - 9 : x + 9} y={y + 4} textAnchor={left ? "end" : "start"} fontSize="12" fill="#c8ced2">{w.name}</text>
              <title>{w.name + ": " + w.result + (w.note ? ". " + w.note : "")}</title>
            </g>
          );
        })}
        {inside && <g stroke="#fbbf24" fill="none" strokeWidth="2"><circle cx={mapX(props.lng)} cy={mapY(props.lat)} r="8" /><path d={"M" + mapX(props.lng) + " " + (mapY(props.lat) - 14) + "v28m-14 -14h28"} /></g>}
        <g stroke="#9aa3aa"><path d={"M12 " + (MAP.h - 14) + "h" + km10} strokeWidth="2" /></g>
        <text x="12" y={MAP.h - 20} fontSize="12" fill="#9aa3aa">10 km</text>
      </svg>
      <div style={Object.assign({}, ST.small, { marginTop: 6 })}>
        <span style={{ color: FOUND }}>●</span> exploration find, <span style={{ color: NOT }}>✕</span> no find, <span>•</span> appraisal well (not counted). Click to move the yellow marker.
      </div>
    </div>
  );
}

function Figure(props) {
  return (
    <div style={{ flex: "1 1 130px", background: "#08090a", border: "1px solid #24282c", borderRadius: 8, padding: 12 }}>
      <div style={{ fontSize: 24, fontWeight: 700, color: "#f4f6f7" }}>{props.value}</div>
      <div style={ST.small}>{props.label}</div>
    </div>
  );
}

function RatingResult(props) {
  var r = props.result, near = r.nearest || [], R = RATING_RESULTS;
  return (
    <div aria-live="polite">
      {!r.ok && <div style={Object.assign({}, ST.banner, { marginTop: 14 })}>{r.reason}</div>}
      {r.ok && (
        <div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
            <Figure value={pct(r.low) + " to " + pct(r.high)} label="range for the share of similar exploration wells that find oil (80% range)" />
            <Figure value={"about " + pct(r.rate)} label="estimate weighted to nearby wells" />
            <Figure value={"about " + pct(r.base)} label="plain average for the whole basin" />
          </div>
          <div style={Object.assign({}, ST.banner, { marginTop: 10 })}>
            <b>Distance has not been shown to help.</b> In tests that hid one field at a time, the nearby figure did worse than the plain average
            (error {R.brier.toFixed(2)} against {R.brierBase.toFixed(2)}, lower is better). Give it no more trust than the average.
            Only {R.n} exploration wells in {R.fields} fields stand behind it, {R.successes} of them finds.
          </div>
          <p style={Object.assign({}, ST.text, { marginTop: 10 })}>
            Evidence here is worth about {r.evidence.toFixed(1)} nearby wells, from exploration wells in {r.fieldsNear} fields within 20 km.
            {r.beside ? " This point is within 3 km of a successful well in the " + r.beside + " field, so a well here would be appraisal, and this exploration rate does not describe it." : ""}
            {r.appraisalNear ? " " + r.appraisalNear + " appraisal wells within 10 km are left out, because they were drilled where oil was already known." : ""}
            {props.depth ? " The evidence is cut back because only " + r.inReach + " of the fields within 20 km have an exploration well that reached " + props.depth + " m. This step has not been tested." : ""}
          </p>
        </div>
      )}
      {near.length > 0 && (
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8 }}>
            <caption style={Object.assign({}, ST.small, { textAlign: "left", paddingBottom: 4 })}>Nearest known wells</caption>
            <thead><tr>{["Well", "Distance", "Type", "Result", "Depth"].map(function (h) { return <th key={h} scope="col" style={Object.assign({}, ST.cell, { color: "#9aa3aa" })}>{h}</th>; })}</tr></thead>
            <tbody>
              {near.map(function (w) {
                return <tr key={w.name}><td style={ST.cell}>{w.name}</td><td style={ST.cell}>{w.km.toFixed(1)} km</td><td style={ST.cell}>{w.kind}</td><td style={ST.cell}>{w.result}{w.disputed ? " (disputed, not counted as a find)" : ""}</td><td style={ST.cell}>{w.tvd_m.toLocaleString()} m</td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function verdict(x) {
  if (x.pAdjusted <= 0.05) return { color: FOUND, text: "Better than chance" };
  if (x.p <= 0.05) return { color: "#fbbf24", text: "Weak hint only" };
  return { color: "#9aa3aa", text: "No better than chance" };
}

function Tracks(props) {
  var a = props.a, b = props.b, W = 360, H = 460, T = 26, tw = 120, bx = W - tw - 40;
  var scale = (H - T - 8) / Math.max(a.n, b.n);
  function y(i) { return T + i * scale; }
  function curve(log, x0) {
    var d = "", pen = false;
    log.raw.VSH.forEach(function (v, i) {
      if (v === null) { pen = false; return; }
      d += (pen ? "L" : "M") + (x0 + v * tw).toFixed(1) + " " + y(i).toFixed(1);
      pen = true;
    });
    return <path d={d} fill="none" stroke="#c8ced2" strokeWidth="1.2" />;
  }
  function track(log, x0, sands, labelLeft) {
    var ticks = [];
    for (var m = Math.ceil(log.depth[0] / 50) * 50; m <= log.depth[log.n - 1]; m += 50) ticks.push(m);
    return (
      <g>
        <text x={x0 + tw / 2} y="15" textAnchor="middle" fontSize="13" fontWeight="600" fill="#f4f6f7">{log.well}</text>
        <rect x={x0} y={T} width={tw} height={log.n * scale} fill="#08090a" stroke="#24282c" />
        {sands.map(function (s) { return <rect key={s.top} x={x0} y={y(s.i0)} width={tw} height={s.thick * scale} fill={FOUND} opacity="0.3" />; })}
        {curve(log, x0)}
        {ticks.map(function (m2) { return <text key={m2} x={labelLeft ? x0 - 4 : x0 + tw + 4} y={y(m2 - log.depth[0]) + 4} textAnchor={labelLeft ? "end" : "start"} fontSize="11" fill="#9aa3aa">{m2}</text>; })}
      </g>
    );
  }
  var ax = 40, ties = props.path.filter(function (p, i) { return i % 25 === 0; });
  return (
    <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={"Shale curves of " + a.well + " and " + b.well + " with the best alignment drawn between them"} style={{ width: "100%", maxWidth: 440, height: "auto", display: "block" }}>
      {ties.map(function (p, i) { return <line key={i} x1={ax + tw} y1={y(p[0])} x2={bx} y2={y(p[1])} stroke="#9aa3aa" strokeDasharray="3 3" />; })}
      {track(a, ax, props.sands.a, true)}
      {track(b, bx, props.sands.b, false)}
    </svg>
  );
}

function LogMatch() {
  var st = useState(3), at = st[0], x = LOG_RESULTS[at], v = verdict(x);
  var view = useMemo(function () {
    function log(name) { return prepareLog(DIGITIZED_WELLS.filter(function (w) { return w.well === name; })[0]); }
    var a = log(x.a), b = log(x.b), al = alignLogs(a, b);
    return { a: a, b: b, path: al.path, sands: matchReservoirs(a, b, al.path) };
  }, [x]);
  return (
    <section style={ST.card}>
      <h2 style={ST.h2}>Log correlation between wells</h2>
      <p style={Object.assign({}, ST.text, { marginTop: 6 })}>Slides and gently stretches one well against another until the curves fit best, then asks whether scrambled logs fit just as well.</p>
      <div style={Object.assign({}, ST.banner, { marginTop: 10 })}>
        <b>No pair passes the test.</b> Etom-1 and Emekuya-1, two wells in the same field, give a weak hint. The other pairs fit no better than scrambled logs.
        The lines show the best fit found, not proven layers. The curves were traced from low-resolution figures, and the wells may cover different rock units.
      </div>
      <div style={ST.cols}>
        <div>
          <label style={ST.label} htmlFor="corr-pair">Well pair</label>
          <select id="corr-pair" value={at} onChange={function (e) { st[1](Number(e.target.value)); }} style={ST.input}>
            {LOG_RESULTS.map(function (r, i) { return <option key={i} value={i}>{r.a + " and " + r.b + " (" + r.km.toFixed(0) + " km apart)"}</option>; })}
          </select>
          <div style={{ fontSize: 18, fontWeight: 700, color: v.color, marginTop: 14 }}>{v.text}</div>
          <p style={Object.assign({}, ST.text, { marginTop: 6 })}>
            Fit score {x.score.toFixed(2)}. Scrambled logs typically reach {x.nullMedian.toFixed(2)}, and 1 in 20 reaches {x.null95.toFixed(2)}.
            {x.p < 0.995 ? " About " + (x.p * 100).toFixed(0) + " in 100 scrambled logs fit at least this well." : " Nearly every scrambled log fits at least this well."}
          </p>
          <p style={Object.assign({}, ST.text, { marginTop: 6 })}>
            Sands at least 3 m thick: {view.sands.a.length} in {x.a}, {view.sands.b.length} in {x.b}. {view.sands.matches.length} line up in this fit.
            {x.reservoirP <= 0.05 ? " That count is more than scrambling usually gives, but the fit itself does not pass, so do not read it as matching sands." : " Scrambled logs often do as well."}
          </p>
          <p style={Object.assign({}, ST.small, { marginTop: 10 })}>Curves: shale share, 0 at left to 1 at right, by measured depth in metres. Green bands: shale under 35% and porosity over 15%, the plan's cutoffs for Etom and Emekuya, applied to every well here.</p>
        </div>
        <Tracks a={view.a} b={view.b} path={view.path} sands={view.sands} />
      </div>
    </section>
  );
}

export default function Correlation(props) {
  var basins = props.basins || [];
  var f = useState({ basin: "lokichar", lat: "2.30", lng: "35.78", depth: "" }), form = f[0];
  function set(k, v) { f[1](function (o) { var n = Object.assign({}, o); n[k] = v; return n; }); }
  var lat = num(form.lat), lng = num(form.lng), depth = num(form.depth);
  var result = useMemo(function () {
    return rateLocation({ lat: lat, lng: lng, depth_m: depth, basin: form.basin }, WELL_LOCATIONS);
  }, [lat, lng, depth, form.basin]);
  function field(k, label, step) {
    return (
      <div style={{ flex: "1 1 110px" }}>
        <label style={ST.label} htmlFor={"corr-" + k}>{label}</label>
        <input id={"corr-" + k} type="number" step={step} value={form[k]} onChange={function (e) { set(k, e.target.value); }} style={ST.input} />
      </div>
    );
  }
  return (
    <div>
      <div style={ST.banner}>
        <b>Experimental.</b> This is not a drilling recommendation or a chance of commercial success. A "find" means oil was reported, not that it would pay.
        It covers one basin, South Lokichar in Kenya, and knows nothing about seismic, traps or cost.
      </div>
      <section style={ST.card}>
        <h2 style={ST.h2}>What nearby wells found</h2>
        <div style={ST.cols}>
          <div>
            <label style={ST.label} htmlFor="corr-basin">Basin</label>
            <select id="corr-basin" value={form.basin} onChange={function (e) { set("basin", e.target.value); }} style={ST.input}>
              {!basins.some(function (b) { return b.id === "lokichar"; }) && <option value="lokichar">Lokichar Basin</option>}
              {basins.map(function (b) { return <option key={b.id} value={b.id}>{b.name}</option>; })}
            </select>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
              {field("lat", "Latitude", "0.01")}
              {field("lng", "Longitude", "0.01")}
              {field("depth", "Target depth, m (optional)", "100")}
            </div>
            <RatingResult result={result} depth={depth} />
          </div>
          <WellMap lat={lat} lng={lng} onPick={function (la, ln) { f[1](function (o) { return Object.assign({}, o, { basin: "lokichar", lat: la.toFixed(3), lng: ln.toFixed(3) }); }); }} />
        </div>
        <p style={Object.assign({}, ST.small, { marginTop: 12 })}>
          Positions and results: <a href={safeHref(LOCATIONS_SOURCE.url)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{LOCATIONS_SOURCE.name}</a>, page {LOCATIONS_SOURCE.page}. Surface positions only. Loperot-1 (1992) is missing because the plan gives no coordinates for it.
        </p>
      </section>
      <LogMatch />
    </div>
  );
}
