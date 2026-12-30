import React, { useState, useMemo } from "react";
import { forecastBasin, matchRule } from "../forecast/match";
import { estOf } from "../data/estimates";
import { useIsMobile } from "../components/useIsMobile";
import { atDepth, bgTable, NORMAL } from "../forecast/gas";
import { defaultsFor, chanceFor, gasDepth, MODEL_NOTE } from "../forecast/assumptions";

var card = { background: "#0c1322", border: "1px solid #1a2338", borderRadius: 10, padding: 16 };
var lbl = { fontSize: 11, color: "#94a3b8", marginBottom: 4, display: "block" };
var inp = { width: 70, background: "#080e1a", border: "1px solid #1a2338", color: "#e2e8f0", borderRadius: 5, padding: "4px 6px", fontSize: 12 };

function fmt(v, unit) {
  if (v === undefined || v === null || isNaN(v)) return "-";
  if (unit === "Tcf") return v >= 10 ? v.toFixed(1) : v.toFixed(2);
  return v >= 100 ? Math.round(v).toLocaleString() : v.toFixed(1);
}

function Kpi(props) {
  return (
    <div style={Object.assign({}, card, { padding: 12, flex: 1, minWidth: 110 })}>
      <div style={{ fontSize: 10, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5 }}>{props.label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color: props.color || "#e2e8f0", marginTop: 4 }}>{props.value}</div>
      <div style={{ fontSize: 10, color: "#94a3b8", marginTop: 2 }}>{props.sub}</div>
    </div>
  );
}

function TriRow(props) {
  var s = props.spec;
  function set(k, raw) {
    var n = parseFloat(raw);
    if (isNaN(n) || n < 0) return;
    var next = Object.assign({}, s); next[k] = n;
    props.onChange(next);
  }
  var pct = props.pct;
  var shown = function (v) { return pct ? +(v * 100).toFixed(3) : v; };
  var back = function (v) { return pct ? v / 100 : v; };
  return (
    <div style={{ marginBottom: 10 }}>
      <span style={lbl}>{props.label}{pct ? " (%)" : ""}</span>
      <div className="g-tri" style={{ display: "flex", gap: 6, alignItems: "center" }}>
        {s.kind === "logn" ? (
          <>
            <input style={inp} type="number" value={s.p90} onChange={function (e) { set("p90", e.target.value); }} />
            <span style={{ fontSize: 10, color: "#94a3b8" }}>P90 low</span>
            <input style={inp} type="number" value={s.p10} onChange={function (e) { set("p10", e.target.value); }} />
            <span style={{ fontSize: 10, color: "#94a3b8" }}>P10 high</span>
          </>
        ) : (
          <>
            {["min", "mode", "max"].map(function (k) {
              return (
                <React.Fragment key={k}>
                  <input style={inp} type="number" step="any" value={shown(s[k])} onChange={function (e) { set(k, back(parseFloat(e.target.value))); }} />
                  <span style={{ fontSize: 10, color: "#94a3b8" }}>{k}</span>
                </React.Fragment>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

function Histogram(props) {
  var r = props.result;
  var h = r.histogram;
  // A narrower drawing on phones keeps the axis text readable, with the P-labels staggered so they do not collide.
  var mobile = useIsMobile();
  var W = mobile ? 340 : 640, H = 220, pad = mobile ? 12 : 28, step = 11;
  var max = Math.max.apply(null, h.counts);
  var bw = (W - pad * 2) / h.counts.length;
  var x = function (v) { return pad + ((v - h.min) / (h.max - h.min || 1)) * (W - pad * 2); };
  var lines = [["P90", r.p90, "#f87171"], ["P50", r.p50, "#fbbf24"], ["P10", r.p10, "#34d399"]];
  return (
    <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto" }} role="img" aria-label="Distribution of simulated recoverable volume">
      {h.counts.map(function (c, i) {
        var bh = (c / max) * (H - 60 - step * 2);
        return <rect key={i} x={pad + i * bw + 1} y={H - 30 - bh} width={bw - 2} height={bh} fill="#1e3a5f" />;
      })}
      <line x1={pad} y1={H - 30} x2={W - pad} y2={H - 30} stroke="#1a2338" />
      {lines.map(function (l, li) {
        return (
          <g key={l[0]}>
            <line x1={x(l[1])} x2={x(l[1])} y1={14 + li * step} y2={H - 30} stroke={l[2]} strokeDasharray="4 3" />
            <text x={x(l[1])} y={10 + li * step} fontSize="10" fill={l[2]} textAnchor={x(l[1]) < 40 ? "start" : x(l[1]) > W - 40 ? "end" : "middle"}>{l[0]} {fmt(l[1], r.unit)}</text>
          </g>
        );
      })}
      <text x={pad} y={H - 12} fontSize="10" fill="#94a3b8">{fmt(h.min, r.unit)}</text>
      <text x={W - pad} y={H - 12} fontSize="10" fill="#94a3b8" textAnchor="end">{fmt(h.max, r.unit)} {r.unit} recoverable</text>
    </svg>
  );
}

function Tornado(props) {
  return (
    <div>
      {props.items.map(function (s) {
        var w = Math.abs(s.r) * 100;
        return (
          <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, fontSize: 11 }}>
            <div className="g-tlabel" style={{ width: 150, color: "#94a3b8" }}>{s.label}</div>
            <div style={{ flex: 1, background: "#080e1a", height: 10, borderRadius: 3 }}>
              <div style={{ width: w + "%", height: 10, borderRadius: 3, background: s.r >= 0 ? "#34d399" : "#f87171" }} />
            </div>
            <div style={{ width: 44, textAlign: "right", color: "#94a3b8" }}>{(s.r >= 0 ? "+" : "") + s.r.toFixed(2)}</div>
          </div>
        );
      })}
    </div>
  );
}

export default function Forecasts(props) {
  var basins = props.basins || [];
  var _a = useState(basins.length ? basins[0].id : null), id = _a[0], setId = _a[1];
  var _b = useState("oil"), fluid = _b[0], setFluid = _b[1];
  var _c = useState(null), over = _c[0], setOver = _c[1];
  var _d = useState(null), calibrate = _d[0], setCalibrate = _d[1];
  var _e = useState(0.4), rho = _e[0], setRho = _e[1];
  var _f = useState(12345), seed = _f[0], setSeed = _f[1];

  var _g = useState(NORMAL.heat), heat = _g[0], setHeat = _g[1];
  var _h = useState(NORMAL.grad), grad = _h[0], setGrad = _h[1];

  // For a basin with nothing published: true once the visitor asks to use their own numbers.
  var _m = useState(false), mine = _m[0], setMine = _m[1];

  var basin = basins.filter(function (b) { return b.id === id; })[0] || basins[0];
  var d = basin ? defaultsFor(basin.type) : null;

  var inputs = useMemo(function () {
    if (!d) return null;
    var base = {
      area_fraction: d.area_fraction, net_pay_m: d.net_pay_m, porosity: d.porosity, water_sat: d.water_sat,
      recovery: fluid === "gas" ? d.recovery_gas : d.recovery_oil, fvf: fluid === "gas" ? d.bg : d.bo
    };
    if (fluid === "gas") base.depth_m = gasDepth(basin);
    return Object.assign({}, base, over || {});
  }, [d, fluid, over, basin]);
  var gas = fluid === "gas" && inputs && inputs.depth_m && inputs.depth_m.min < inputs.depth_m.max ? { heat: heat, grad: grad } : null;

  var lib = basin ? (fluid === "gas" ? basin.estimated_gas_tcf : basin.estimated_oil_mmbo) : null;
  var chance = basin ? chanceFor(basin.status) : null;

  var run = useMemo(function () {
    if (!basin || !inputs) return null;
    var used = gas ? Object.assign({}, inputs, { bgAt: bgTable(inputs.depth_m.min, inputs.depth_m.max, gas) }) : inputs;
    var params = { fluid: fluid, basin_area_km2: basin.area_km2, inputs: used, chance: chance, trials: 10000, seed: seed, correlation: rho };
    return forecastBasin(params, basin.est, lib, calibrate);
  }, [basin, inputs, fluid, chance, rho, seed, calibrate, lib, heat, grad]);

  if (!basin) return <div style={card}>No basins loaded.</div>;

  // Say so when inputs cannot be right, instead of quietly charting them.
  var bad = [];
  [["area_fraction", "Area fraction", 1], ["net_pay_m", "Net pay", Infinity], ["porosity", "Porosity", 1], ["water_sat", "Water saturation", 1], ["recovery", "Recovery factor", 1]].concat(fluid === "gas" ? [["depth_m", "Reservoir depth", 10000]] : []).forEach(function (d3) {
    var v = inputs[d3[0]];
    if (v.kind === "logn") { if (!(v.p90 > 0 && v.p90 < v.p10)) bad.push(d3[1] + ": the P90 low must be above 0 and below the P10 high."); }
    else if (!(v.min <= v.mode && v.mode <= v.max && v.min < v.max)) bad.push(d3[1] + ": needs min \u2264 mode \u2264 max.");
    else if (v.max > d3[2]) bad.push(d3[1] + ": cannot be above " + (d3[0] === "area_fraction" ? "100%." : d3[0] === "depth_m" ? "10,000 m." : "1."));
  });

  function setInput(k, v) { var o = Object.assign({}, over || {}); o[k] = v; setOver(o); }
  function pick(v) {
    setId(v); setOver(null); setCalibrate(null); setMine(false);
    // Gas-only basins (no oil estimate, e.g. Karoo shale gas, Kalahari CBM) open on gas.
    var nb = basins.filter(function (x) { return x.id === v; })[0];
    if (nb && !nb.estimated_oil_mmbo.p50 && nb.estimated_gas_tcf.p50) setFluid("gas"); // gas-only basin
  }
  var u = run.unit, given = !!(over && over.area_fraction && over.net_pay_m), own = !run.backed && mine && given, show = run.backed || own;
  var rule = matchRule(basin.est, lib), usgs = basin.est === "undiscovered", figure = usgs ? "USGS figure" : "published figure";
  var times = run.ratio === null ? "" : run.ratio >= 1 ? "about " + (run.ratio >= 10 ? Math.round(run.ratio) : run.ratio.toFixed(1)) + " times the " + figure : "only " + (run.ratio * 100).toFixed(0) + "% of the " + figure;
  var warning = run.far
    ? (run.matched ? "Treat this one with extra care. Before matching, the inputs gave " + times + " for the middle case, so they do not describe this basin well." : "Do not rely on this result. It is " + times + " for the middle case. Tick the match box to bring it into line.")
    : null;
  var why = lib && lib.p50 ? (basin.est === "in_place" ? "The published figure is gas in place, and this forecast is of gas that can be recovered." : "The range we hold for this basin has no published source.") : "No published low, middle and high range exists for " + fluid + " in this basin.";
  var other = fluid === "gas" ? "oil" : "gas", otherOk = matchRule(basin.est, other === "gas" ? basin.estimated_gas_tcf : basin.estimated_oil_mmbo);
  var impliedPct = run.median_area_fraction * 100;

  return (
    <div>
      <div style={{ background: "#2a1f0a", border: "1px solid #5b4510", color: "#fbbf24", borderRadius: 8, padding: "10px 14px", fontSize: 12, marginBottom: 14 }}>
        {MODEL_NOTE} Defaults come from basin type; adjust them as real data arrives.
      </div>

      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "flex-start" }}>
        <div className="g-full" style={Object.assign({}, card, { width: 340, flexShrink: 0 })}>
          <span style={lbl}>Basin</span>
          <select value={basin.id} onChange={function (e) { pick(e.target.value); }} style={Object.assign({}, inp, { width: "100%", marginBottom: 10 })}>
            {basins.map(function (b) { return <option key={b.id} value={b.id}>{b.name} ({b.country})</option>; })}
          </select>
          <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 12 }}>
            {basin.type} · {basin.status} · {basin.area_km2.toLocaleString()} km² · {basin.wells_drilled == null ? "well count n/a" : basin.wells_drilled + " wells drilled"}
          </div>

          <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
            {["oil", "gas"].map(function (f) {
              return <button key={f} onClick={function () { setFluid(f); setOver(null); setCalibrate(null); setMine(false); }} style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: "1px solid #1a2338", cursor: "pointer", fontSize: 12, background: fluid === f ? "#34d399" : "#080e1a", color: fluid === f ? "#04120c" : "#94a3b8" }}>{f === "oil" ? "Oil (MMbbl)" : "Gas (Tcf)"}</button>;
            })}
          </div>

          <TriRow label="Prospective area fraction of basin" pct spec={inputs.area_fraction} onChange={function (v) { setInput("area_fraction", v); }} />
          <TriRow label="Net pay (m)" spec={inputs.net_pay_m} onChange={function (v) { setInput("net_pay_m", v); }} />
          <TriRow label="Porosity" spec={inputs.porosity} onChange={function (v) { setInput("porosity", v); }} />
          <TriRow label="Water saturation" spec={inputs.water_sat} onChange={function (v) { setInput("water_sat", v); }} />
          <TriRow label="Recovery factor" spec={inputs.recovery} onChange={function (v) { setInput("recovery", v); }} />

          {fluid === "gas" ? <>
            <TriRow label="Reservoir depth (m)" spec={inputs.depth_m} onChange={function (v) { setInput("depth_m", v); }} />
            <span style={lbl}>Warming with depth: {heat} °C per km</span>
            <input aria-label="Warming with depth" type="range" min="15" max="60" step="1" value={heat} onChange={function (e) { setHeat(+e.target.value); }} style={{ width: "100%", marginBottom: 8 }} />
            <span style={lbl}>Pressure gradient: {grad.toFixed(3)} psi per foot{grad > 0.5 ? " (overpressured)" : ""}</span>
            <input aria-label="Pressure gradient" type="range" min="0.4" max="0.9" step="0.005" value={grad} onChange={function (e) { setGrad(+e.target.value); }} style={{ width: "100%", marginBottom: 8 }} />
            <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.5, marginBottom: 10 }}>{(function () { var g = atDepth(inputs.depth_m.mode, { heat: heat, grad: grad }); return g.bg ? "At " + inputs.depth_m.mode.toLocaleString("en-US") + " m: " + Math.round(g.psia).toLocaleString("en-US") + " psi, " + Math.round((g.tempF - 32) / 1.8) + " °C, and gas takes up 1/" + Math.round(1 / g.bg) + " of its surface volume." : "The gas equation does not reach these conditions."; })()}</div>
          </> : <>
          <span style={lbl}>Bo (rb/stb)</span>
          <input style={Object.assign({}, inp, { marginBottom: 10 })} type="number" step="any" value={inputs.fvf} onChange={function (e) { var n = parseFloat(e.target.value); if (n > 0) setInput("fvf", n); }} />
          </>}

          <span style={lbl}>Reservoir-quality correlation: {rho.toFixed(2)}</span>
          <input type="range" min="0" max="0.8" step="0.05" value={rho} onChange={function (e) { setRho(parseFloat(e.target.value)); }} style={{ width: "100%", marginBottom: 10 }} />

          <label style={{ fontSize: 12, color: rule ? "#cbd5e1" : "#94a3b8", display: "flex", gap: 8, alignItems: "center", marginBottom: 10 }}>
            <input type="checkbox" checked={run.matched} disabled={!rule} onChange={function (e) { setCalibrate(e.target.checked); }} />
            {rule ? "Match the middle case to the " + figure : "No published figure to match"}
          </label>
          {run.matched ? <div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.5, marginBottom: 10 }}>While matched, changing the inputs changes the spread, not the middle case.</div> : null}

          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={function () { setOver(null); setCalibrate(null); setMine(false); setRho(0.4); setHeat(NORMAL.heat); setGrad(NORMAL.grad); }} style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: "1px solid #1a2338", background: "#080e1a", color: "#94a3b8", cursor: "pointer", fontSize: 12 }}>Reset inputs</button>
            <button onClick={function () { setSeed(Math.floor(Math.random() * 1e6)); }} style={{ flex: 1, padding: "6px 0", borderRadius: 6, border: "1px solid #1a2338", background: "#080e1a", color: "#94a3b8", cursor: "pointer", fontSize: 12 }}>New random seed</button>
          </div>
        </div>

        {bad.length > 0 ? (
          <div role="alert" className="g-full" style={Object.assign({}, card, { flex: 1, minWidth: 320, borderColor: "#f8717160" })}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#f87171", marginBottom: 8 }}>These inputs cannot be simulated</div>
            {bad.map(function (m) { return <div key={m} style={{ fontSize: 12, color: "#cbd5e1", lineHeight: 1.6 }}>{m}</div>; })}
          </div>
        ) : (
        <div className="g-full" style={{ flex: 1, minWidth: 320 }}>
          {warning ? <div role="note" style={{ background: run.far ? "#2a1015" : "#2a1f0a", border: "1px solid " + (run.far ? "#7f1d1d" : "#5b4510"), color: run.far ? "#fca5a5" : "#fbbf24", borderRadius: 8, padding: "10px 14px", fontSize: 12, lineHeight: 1.5, marginBottom: 14 }}>{warning}</div> : null}
          {!run.backed && mine && !given ? <div role="status" style={Object.assign({}, card, { marginBottom: 14, borderColor: "#6d5bd0" })}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "#a78bfa", marginBottom: 8 }}>Enter your own numbers</h2>
            <p style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.6 }}>Change these two, which matter most: {[["area_fraction", "prospective area"], ["net_pay_m", "net pay"]].map(function (k) { return (over && over[k[0]] ? "\u2713 " : "") + k[1]; }).join(" and ")}. The volume appears once both are yours. Change the others too if you can: they still hold our defaults for this type of basin.</p>
            <button type="button" onClick={function () { setMine(false); setOver(null); }} style={{ marginTop: 10, padding: "8px 12px", borderRadius: 6, border: "1px solid #1a2338", background: "#111b2e", color: "#cbd5e1", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Cancel</button>
          </div> : !show ? <div role="note" style={Object.assign({}, card, { marginBottom: 14, borderColor: "#5b4510" })}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "#fbbf24", marginBottom: 8 }}>No volume shown for {fluid}</h2>
            <p style={{ fontSize: 13, color: "#cbd5e1", lineHeight: 1.6 }}>{why} With nothing to check against, a volume here would be a guess. Where a published figure does exist, these inputs often come out much too high.</p>
            <p style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.6, marginTop: 8 }}>The chart below still shows which unknown matters most.</p>
            <button type="button" onClick={function () { setOver(null); setMine(true); }} style={{ marginTop: 10, marginRight: 8, padding: "8px 12px", borderRadius: 6, border: "1px solid #6d5bd0", background: "#111b2e", color: "#c4b5fd", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>Use my own numbers</button>
            {otherOk ? <button type="button" onClick={function () { setFluid(other); setOver(null); setCalibrate(null); }} style={{ marginTop: 10, padding: "8px 12px", borderRadius: 6, border: "1px solid #1a2338", background: "#111b2e", color: "#cbd5e1", cursor: "pointer", fontSize: 12, fontFamily: "inherit" }}>See the {other} forecast</button> : null}
          </div> : <>
            {own ? <div role="note" style={{ background: "#1a1533", border: "1px solid #6d5bd0", color: "#c4b5fd", borderRadius: 8, padding: "10px 14px", fontSize: 12, lineHeight: 1.5, marginBottom: 14 }}><b>Your estimate, not ours.</b> It rests on the numbers you entered, plus our defaults for anything you left alone. {why} We cannot check this result.</div> : null}
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <Kpi label="P90 (low)" value={fmt(run.p90, u)} sub={u} color="#f87171" />
            <Kpi label="P50 (median)" value={fmt(run.p50, u)} sub={u} color="#fbbf24" />
            <Kpi label="P10 (high)" value={fmt(run.p10, u)} sub={u} color="#34d399" />
            <Kpi label="Mean" value={fmt(run.mean, u)} sub={run.riskDone ? u : u + " before risk"} />
            {run.riskDone ? <Kpi label="Risk" value="Included" sub="no further cut applied" /> : <Kpi label="Chance of success" value={(run.cos * 100).toFixed(0) + "%"} sub={"risked mean " + fmt(run.risked_mean, u) + " " + u} />}
          </div>

          <div style={Object.assign({}, card, { marginBottom: 14 })}>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8 }}>{own ? "Your estimate of recoverable " : "Simulated recoverable "}{fluid} · {run.trials.toLocaleString()} trials</div>
            <Histogram result={run} />
            <div style={{ fontSize: 11, color: "#94a3b8" }}>The chart leaves out the largest 5% of trials, which run on to {fmt(run.largest, run.unit)} {run.unit}.</div>
          </div>
          </>}

          <div style={{ display: "flex", gap: 14, flexWrap: "wrap" }}>
            <div style={Object.assign({}, card, { flex: 1, minWidth: 280 })}>
              <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>What drives the result (correlation with output)</div>
              <Tornado items={run.sensitivity} />
            </div>
            <div style={Object.assign({}, card, { flex: 1, minWidth: 280 })}>
              <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>{run.backed ? "Against the " + figure : "What we hold"}</div>
              {lib && lib.p50 ? (
                <table style={{ width: "100%", fontSize: 12, color: "#cbd5e1", borderCollapse: "collapse" }}>
                  <tbody>
                    <tr><td style={{ color: "#94a3b8" }}></td><td>P90</td><td>P50</td><td>P10</td></tr>
                    <tr><td style={{ color: "#94a3b8" }}>{estOf(basin).label}</td><td>{fmt(lib.p90, u)}</td><td>{fmt(lib.p50, u)}</td><td>{fmt(lib.p10, u)}</td></tr>
                    {show && <tr><td style={{ color: "#94a3b8" }}>Model</td><td>{fmt(run.p90, u)}</td><td>{fmt(run.p50, u)}</td><td>{fmt(run.p10, u)}</td></tr>}
                  </tbody>
                </table>
              ) : <div style={{ fontSize: 12, color: "#94a3b8" }}>No published estimate is loaded for this basin and fluid.</div>}
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 10, lineHeight: 1.5 }}>
                Median prospective area implied by these inputs: {impliedPct.toFixed(3)}% of basin
                ({Math.round(basin.area_km2 * run.median_area_fraction).toLocaleString()} km²).
                {run.matched ? " Matched: the area fraction is multiplied by " + (run.scale < 0.1 ? run.scale.toFixed(3) : run.scale.toFixed(2)) + " so the middle cases agree. The low and high cases are the model's own and are usually wider." : ""}
              </div>
              <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 8, lineHeight: 1.5 }}>
                {run.riskDone ? "No chance of success is applied, because " + run.riskDone + "." : <>Chance of success = source {chance.source} × reservoir {chance.reservoir} × trap {chance.trap} × seal {chance.seal}, set by basin status ({basin.status}).</>}
              </div>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
