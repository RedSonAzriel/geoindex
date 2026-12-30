import { useState, useMemo } from "react";
import { analyse, parseTable, monthly, dateOrder, monthName, rate, exampleCsv } from "../lib/decline";
import { MAX_BYTES } from "../lib/las";
import { useIsMobile } from "./useIsMobile";

var lab = { display: "grid", gap: 4, fontSize: 12, color: "#94a3b8" }, p = { fontSize: 13, color: "#94a3b8", lineHeight: 1.55, marginBottom: 12 };
var inp = { background: "#111b2e", border: "1px solid #1e2d45", color: "#e2e8f0", padding: "10px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", width: "100%", minWidth: 0 };
var btn = Object.assign({}, inp, { width: "auto", minHeight: 40, cursor: "pointer" });
// Three figures are plenty for a forecast.
var r3 = function (v) { var e = Math.pow(10, Math.max(0, Math.floor(Math.log10(v || 1)) - 2)); return (Math.round(v / e) * e).toLocaleString("en-US"); };

function Chart(props) {
  var m = props.data, a = props.result, mobile = useIsMobile(), W = mobile ? 360 : 820, H = 330, L = 48, B = 26, ahead = a.refuse ? 0 : 36, n = m.q.length + ahead;
  var good = m.q.filter(function (v) { return v > 0; }), lo = Math.min.apply(null, good), hi = Math.max.apply(null, good);
  if (!a.refuse) lo = Math.min(lo, rate(a.qi, a.D, a.b, a.T + ahead) / a.marginLong);
  var e0 = Math.floor(Math.log10(lo) * 2) / 2, e1 = Math.ceil(Math.log10(hi * 1.05) * 2) / 2, x = function (k) { return L + (k + 0.5) / n * (W - L - 8); }, y = function (v) { return 10 + (e1 - Math.log10(v)) / (e1 - e0) * (H - B - 10); };
  var ticks = []; for (var e = Math.floor(e0); e <= e1; e++) [1, 2, 5].forEach(function (d) { var v = d * Math.pow(10, e); if (Math.log10(v) >= e0 - 1e-9 && Math.log10(v) <= e1 + 1e-9 && (d === 1 || e1 - e0 <= 2)) ticks.push(v); });
  var yrs = Math.ceil(n / 12 / (mobile ? 5 : 10)), marks = []; for (var k = (12 - m.first[1]) % 12; k < n; k += 12) if ((m.first[0] + Math.ceil(k / 12)) % yrs === 0) marks.push(k);
  var line = function (g, s, from, to) { var d = ""; for (var k = from; k <= to; k++) d += (d ? "L" : "M") + x(k).toFixed(1) + " " + y(Math.max(Math.pow(10, e0), rate(g.qi, g.D, g.b, k - a.start) * s)).toFixed(1); return d; };
  var last = m.q.length - 1, area = "";
  if (!a.refuse) {
    var edge = function (pick, s) { var o = []; for (var k = last; k <= last + ahead; k++) o.push([k, pick.apply(null, a.near.concat(a).map(function (g) { return rate(g.qi, g.D, g.b, k - a.start); })) * s]); return o; };
    area = edge(Math.max, a.marginLong).concat(edge(Math.min, 1 / a.marginLong).reverse()).map(function (q, i) { return (i ? "L" : "M") + x(q[0]).toFixed(1) + " " + y(Math.min(Math.pow(10, e1), Math.max(Math.pow(10, e0), q[1]))).toFixed(1); }).join("") + "Z";
  }
  return (
    <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", height: "auto", background: "#080e1a", borderRadius: 8 }} role="img" aria-label="Monthly production on a log scale, with the fitted decline">
      {ticks.map(function (v) { return <g key={v}><line x1={L} x2={W - 8} y1={y(v)} y2={y(v)} stroke="#16213a" /><text x={L - 6} y={y(v) + 4} fontSize="11" fill="#94a3b8" textAnchor="end">{v >= 1 ? v.toLocaleString("en-US") : +v.toPrecision(1)}</text></g>; })}
      {marks.map(function (k) { return <text key={k} x={x(k)} y={H - 8} fontSize="11" fill="#94a3b8" textAnchor="middle">{m.first[0] + Math.ceil(k / 12)}</text>; })}
      {area && <path d={area} fill="#34d399" opacity="0.18" />}
      {m.q.map(function (v, k) { return v > 0 ? <circle key={k} cx={x(k)} cy={y(v)} r={mobile ? 2 : 2.6} fill={a.spikes.indexOf(k) >= 0 ? "#f87171" : a.start !== undefined && k >= a.start ? "#60a5fa" : "#64748b"} /> : null; })}
      {!a.refuse && <><path d={line(a, 1, a.start, last)} stroke="#34d399" strokeWidth="2" fill="none" /><path d={line(a, 1, last, last + ahead)} stroke="#34d399" strokeWidth="2" strokeDasharray="5 4" fill="none" /></>}
    </svg>
  );
}

export default function DeclineFit() {
  var ts = useState(null), es = useState(""), cs = useState(null), ss = useState(null), lim = useState(""), us = useState("barrels"), ex = useState(false), t = ts[0], c = cs[0];
  function load(text, example) {
    es[1](""); ss[1](null); ex[1](!!example);
    try { var x = parseTable(text), d = x.dates[0]; ts[1](x); cs[1]({ date: d, value: x.value, kind: example ? "volume" : "", order: dateOrder(x.rows.map(function (r) { return r[d] || ""; })) || "" }); if (example) us[1]("barrels"); } catch (e) { ts[1](null); es[1](e.message); }
  }
  function open(file) { if (!file) return; if (file.size > MAX_BYTES) return es[1]("This file is larger than 10 MB."); file.text().then(load); }
  function set(k, v) { var o = Object.assign({}, c, { [k]: v }); if (k === "date") o.order = dateOrder(t.rows.map(function (r) { return r[v] || ""; })) || ""; ss[1](null); cs[1](o); }
  var ready = t && c.kind && c.order, unsure = t && dateOrder(t.rows.map(function (r) { return r[c.date] || ""; })) === null;
  var got = useMemo(function () { if (!ready) return null; try { return { m: monthly(t, c) }; } catch (e) { return { error: e.message }; } }, [t, c]);
  var limit = +lim[0] > 0 ? +lim[0] : 0;
  var a = useMemo(function () { return got && got.m ? analyse(got.m.q, { limit: limit, start: ss[0] }) : null; }, [got, limit, ss[0]]);
  var stat = function (k, v, n) { return <div style={{ background: "#111b2e", borderRadius: 8, padding: 12, minWidth: 0 }}><div style={{ fontSize: 11, color: "#94a3b8" }}>{k}</div><div style={{ fontSize: 18, fontWeight: 700, color: "#f1f5f9", margin: "3px 0" }}>{v}</div><div style={{ fontSize: 11, color: "#94a3b8", lineHeight: 1.45 }}>{n}</div></div>; };
  return (
    <section style={{ background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 18, minWidth: 0 }} onDragOver={function (e) { e.preventDefault(); }} onDrop={function (e) { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
      <h2 style={{ fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }}>Forecast a well from its own production</h2>
      <p style={p}>Choose a CSV file for one well, with one row a month: a date and a production figure. It is read inside your browser and never sent to us.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <label style={Object.assign({}, btn, { background: "#34d399", borderColor: "#34d399", color: "#06281d", fontWeight: 700, position: "relative" })}>Choose a CSV file<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={function (e) { open(e.target.files[0]); e.target.value = ""; }} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>
        <button type="button" style={btn} onClick={function () { load(exampleCsv(), true); }}>Try a made-up well</button>
      </div>
      {es[0] && <p role="alert" style={Object.assign({}, p, { color: "#f87171", margin: "10px 0 0" })}>{es[0]}</p>}
      {t && <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, margin: "16px 0" }}>
        {t.dates.length > 1 && <label style={lab}>Date column<select style={inp} value={c.date} onChange={function (e) { set("date", +e.target.value); }}>{t.dates.map(function (i) { return <option key={i} value={i}>{t.head[i]}</option>; })}</select></label>}
        <label style={lab}>Production column<select style={inp} value={c.value} onChange={function (e) { set("value", +e.target.value); }}>{t.numbers.map(function (i) { return <option key={i} value={i}>{t.head[i]}</option>; })}</select></label>
        <label style={lab}>Each figure is<select style={inp} value={c.kind} onChange={function (e) { set("kind", e.target.value); }}><option value="">Choose</option><option value="volume">the month's total</option><option value="rate">a daily average</option></select></label>
        {unsure && <label style={lab}>Dates are written<select style={inp} value={c.order} onChange={function (e) { set("order", e.target.value); }}><option value="">Choose</option><option value="mdy">month first</option><option value="dmy">day first</option></select></label>}
        <label style={lab}>Unit<select style={inp} value={us[0]} onChange={function (e) { us[1](e.target.value); }}>{["barrels", "Mcf", "m³"].map(function (u) { return <option key={u}>{u}</option>; })}</select></label>
        <label style={lab}>Stop below, {us[0]} a day<input type="number" min="0" step="any" placeholder="none" style={inp} value={lim[0]} onChange={function (e) { lim[1](e.target.value); }} /></label>
      </div>}
      {t && !ready && <p role="status" style={Object.assign({}, p, { color: "#fbbf24" })}>{!c.kind ? "Choose whether each figure is the month's total or a daily average." : "The dates could be read two ways. Choose which."}</p>}
      {got && got.error && <p role="alert" style={Object.assign({}, p, { color: "#f87171" })}>{got.error}</p>}
      {a && got.m.q.some(function (v) { return v > 0; }) && <>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", marginBottom: 8 }}>{ex[0] ? "Made-up well: " : ""}{us[0]} a day</h3>
        <Chart data={got.m} result={a} />
        <p style={Object.assign({}, p, { margin: "8px 0 12px" })}>Blue points are used in the fit, grey ones come before it{a.spikes.length ? ", and red ones look like errors and are left out" : ""}. The scale is logarithmic. The dashed line and band run three years ahead.</p>
        {got.m.q.length > 14 && <label style={Object.assign({}, lab, { marginBottom: 14 })}><span>Fit from <b style={{ color: "#e2e8f0" }}>{monthName(got.m.first, a.start === undefined ? 0 : a.start)}</b>{ss[0] === null ? ", found automatically" : ""}. This choice changes the answer more than any other.{ss[0] !== null && <button type="button" onClick={function () { ss[1](null); }} style={{ background: "none", border: 0, color: "#60a5fa", cursor: "pointer", font: "inherit" }}>Find it again</button>}</span>
          <input type="range" min="0" max={got.m.q.length - 12} value={Math.min(got.m.q.length - 12, ss[0] === null ? a.start || 0 : ss[0])} onChange={function (e) { ss[1](+e.target.value); }} style={{ width: "100%" }} /></label>}
        {a.refuse ? <p role="status" style={{ fontSize: 14, color: "#fbbf24", lineHeight: 1.55 }}>No forecast. {a.refuse}</p> : <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
            {stat("Next 12 months", r3(a.next12) + " " + us[0], "Range " + r3(a.next12Range[0]) + " to " + r3(a.next12Range[1]))}
            {stat(a.reachesLimit ? "Until it falls to your limit" : "Next 30 years", r3(a.remain) + " " + us[0], "Range " + r3(a.remainRange[0]) + " to " + r3(a.remainRange[1]) + (a.reachesLimit ? ", about " + (a.months / 12).toFixed(1) + " years" : ""))}
            {stat("Fall over the next year", Math.round(a.yearlyDrop * 100) + "%", "Curve shape b = " + a.b.toFixed(2) + (a.capped ? ", the highest allowed" : ""))}
            {stat("Test on the last " + a.hold + " months", Math.abs(a.lookback - 1) < 0.005 ? "Matched" : Math.round(Math.abs(a.lookback - 1) * 100) + "% too " + (a.lookback > 1 ? "high" : "low"), "What this method would have said, against what happened")}
          </div>
          <p style={Object.assign({}, p, { margin: "12px 0 0" })}>We tested this on 2,005 past forecasts for real wells and fields it had not been set up on. The next 12 months landed inside the range 87% of the time in Kansas and 74% in Norway. Beyond two years nothing has been tested.{a.capped ? " The curve sits on its flattest allowed shape, so the long-range total depends on that limit." : ""} The forecast assumes nothing changes at the well. It is not a reserves estimate.</p>
        </>}
      </>}
    </section>
  );
}
