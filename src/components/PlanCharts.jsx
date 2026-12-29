// Charts and controls shared by the development plan pages.
import { useState, useEffect, useRef } from "react";

export var n0 = function (v) { return Math.round(v).toLocaleString(); };
export var sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
export var pct = function (v) { return (v >= 0 ? "+" : "") + Math.round(v * 100) + "%"; };
export var COLS = "repeat(auto-fit,minmax(min(100%,400px),1fr))";

// Stacked yearly bars, barrels a day. parts: [{name, color, values}], line: optional {name, values}.
export function Bars(props) {
  // Drawn at the real width so labels stay 12 px on a phone and on a desktop.
  var box = useRef(null), ws = useState(700);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var years = props.years, W = ws[0], H = W < 500 ? 220 : 320, l = 44, b = 22, t = 10, w = (W - l) / years.length;
  var tops = years.map(function (y, i) { return Math.max(sum(props.parts.map(function (p) { return p.values[i] || 0; })), props.line && props.line.values[i] || 0); });
  var max = Math.max.apply(null, tops.concat([1])), p10 = Math.pow(10, Math.floor(Math.log10(max))), step = [1, 2, 5, 10].map(function (k) { return k * p10 / 4; }).find(function (s) { return max / s <= 5; }) || p10 * 2.5;
  var top = Math.ceil(max / step) * step, Y = function (v) { return t + (H - t - b) * (1 - v / top); }, every = Math.ceil(years.length / Math.max(4, Math.min(13, Math.floor((W - l) / 50)))), ticks = [];
  for (var v = 0; v <= top + 1; v += step) ticks.push(v);
  return (
    <div ref={box}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginBottom: 8 }}>
        {props.parts.map(function (p) { return <span key={p.name} style={{ fontSize: 12, color: "#cbd5e1" }}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: p.color, marginRight: 6 }} />{p.name}</span>; })}
        {props.line && <span style={{ fontSize: 12, color: "#cbd5e1" }}><i style={{ display: "inline-block", width: 14, height: 3, background: "#fff", marginRight: 6, verticalAlign: "middle" }} />{props.line.name}</span>}
      </div>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={props.label} style={{ width: "100%", height: "auto", display: "block" }}>
        {ticks.map(function (v) { return <g key={v}><line x1={l} x2={W} y1={Y(v)} y2={Y(v)} stroke="#1a2338" /><text x={l - 6} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">{v >= 1000 ? (v / 1000).toLocaleString() + "k" : v}</text></g>; })}
        {years.map(function (y, i) {
          var at = 0;
          return <g key={y}><title>{y + ": " + n0(sum(props.parts.map(function (p) { return p.values[i] || 0; }))) + " barrels a day"}</title>
            {props.parts.map(function (p) { var q = p.values[i] || 0, y1 = Y(at + q), h = Y(at) - y1; at += q; return h > 0 ? <rect key={p.name} x={l + i * w + 1.5} y={y1} width={Math.max(1, w - 3)} height={h} fill={p.color} /> : null; })}
            {props.line && props.line.values[i] ? <line x1={l + i * w} x2={l + (i + 1) * w} y1={Y(props.line.values[i])} y2={Y(props.line.values[i])} stroke="#fff" strokeWidth="3" /> : null}
            {i % every === 0 && <text x={l + (i + 0.5) * w} y={H - 6} textAnchor="middle" fontSize="12" fill="#94a3b8">{y}</text>}
          </g>;
        })}
      </svg>
    </div>
  );
}

export function Table(props) {
  return (
    <details style={{ marginTop: 12 }}>
      <summary style={{ cursor: "pointer", fontSize: 13, color: "#cbd5e1" }}>Year by year</summary>
      <div style={{ overflowX: "auto" }}><table style={{ width: "100%", borderCollapse: "collapse", marginTop: 8, fontSize: 12, color: "#cbd5e1" }}>
        <thead><tr style={{ color: "#94a3b8" }}>{props.head.map(function (h, i) { return <th key={h} style={{ textAlign: i ? "right" : "left", padding: "4px 6px 4px 0" }}>{h}</th>; })}</tr></thead>
        <tbody>{props.rows.map(function (r) { return <tr key={r[0]} style={{ borderTop: "1px solid #111a2c" }}>{r.map(function (c, i) { return <td key={i} style={{ textAlign: i ? "right" : "left", padding: "4px 6px 4px 0" }}>{c}</td>; })}</tr>; })}</tbody>
      </table></div>
    </details>
  );
}

export function Slide(props) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <span style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "#94a3b8" }}><span>{props.label}</span><b style={{ color: "#e2e8f0" }}>{props.show}</b></span>
      <input type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={function (e) { props.set(+e.target.value); }} style={{ width: "100%", accentColor: "#34d399", minHeight: 28 }} />
    </label>
  );
}

export var bn = function (v) { var a = Math.abs(v); return (v < 0 ? "-$" : "$") + (a >= 1e9 ? (a / 1e9).toFixed(2) + " billion" : Math.round(a / 1e6) + " million"); };
export var RED = "#f87171", GREEN = "#34d399";

// Yearly money, side by side, above and below a zero line. parts: [{name, color, values in dollars}].
export function Cash(props) {
  var box = useRef(null), ws = useState(700);
  useEffect(function () { var o = new ResizeObserver(function (e) { ws[1](Math.max(240, Math.round(e[0].contentRect.width))); }); o.observe(box.current); return function () { o.disconnect(); }; }, []);
  var W = ws[0], H = W < 500 ? 220 : 280, l = 52, b = 22, t = 10, n = props.years.length, w = (W - l) / n, all = props.parts.reduce(function (a, p) { return a.concat(p.values); }, [0]).map(function (v) { return v / 1e6; });
  var hi = Math.max.apply(null, all), lo = Math.min.apply(null, all), span = Math.max(1, hi - lo), p10 = Math.pow(10, Math.floor(Math.log10(span))), step = [0.2, 0.5, 1, 2, 5].map(function (k) { return k * p10; }).find(function (s) { return span / s <= 6; }) || p10;
  var top = Math.ceil(hi / step) * step, bot = Math.floor(lo / step) * step; if (top === bot) top += step;
  var Y = function (v) { return t + (H - t - b) * (top - v) / (top - bot); }, every = Math.ceil(n / Math.max(4, Math.min(13, Math.floor((W - l) / 50)))), ticks = [], bw = Math.max(1, (w - 3) / props.parts.length);
  for (var v = bot; v <= top + step / 2; v += step) ticks.push(v);
  return (
    <div ref={box}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", marginBottom: 8 }}>{props.parts.map(function (p) { return <span key={p.name} style={{ fontSize: 12, color: "#cbd5e1" }}><i style={{ display: "inline-block", width: 10, height: 10, borderRadius: 2, background: p.color, marginRight: 6 }} />{p.name}</span>; })}</div>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label={props.label} style={{ width: "100%", height: "auto", display: "block" }}>
        {ticks.map(function (v) { var zero = Math.abs(v) < step / 1000; return <g key={v}><line x1={l} x2={W} y1={Y(v)} y2={Y(v)} stroke={zero ? "#94a3b8" : "#1a2338"} /><text x={l - 6} y={Y(v) + 4} textAnchor="end" fontSize="12" fill="#94a3b8">{zero ? "0" : Number(v.toFixed(6)).toLocaleString()}</text></g>; })}
        {props.years.map(function (y, i) {
          return <g key={y}><title>{y + ": " + props.parts.map(function (p) { return p.name + " " + bn(p.values[i]); }).join(", ")}</title>
            {props.parts.map(function (p, j) { var q = p.values[i] / 1e6; return <rect key={p.name} x={l + i * w + 1.5 + j * bw} y={Y(Math.max(q, 0))} width={bw} height={Math.abs(Y(0) - Y(q))} fill={p.color} />; })}
            {i % every === 0 && <text x={l + (i + 0.5) * w} y={H - 6} textAnchor="middle" fontSize="12" fill="#94a3b8">{y}</text>}
          </g>;
        })}
      </svg>
    </div>
  );
}
