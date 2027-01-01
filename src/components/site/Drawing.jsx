// The piping and instrument drawing of one separator, with live readings. Also lets a reader put a picture of their own drawing in its place.
import { useState, useEffect } from "react";
import { TAGS, IDS } from "../../sim/vessel";
import { C, BTN, CLR } from "./ui";

var PIN = "geoindex.pins";
function Valve(props) {
  var k = props.k, l = props.s.loops[k], x = props.x, y = props.y, on = props.sel === k, gap = Math.abs(l.op - l.pos), c = props.hot ? "#f87171" : "#e4e8ea";
  return (
    <g role="button" tabIndex={0} aria-label={TAGS[k].name + " " + TAGS[k].valve + ", " + Math.round(l.pos) + "% open"} onClick={function () { props.pick(k); }} onKeyDown={function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); props.pick(k); } }} style={{ cursor: "pointer" }}>
      <rect x={x - 44} y={y - 56} width="88" height="104" rx="8" fill={on ? "#34d39922" : "transparent"} stroke={on ? "#34d399" : "transparent"} />
      <path d={"M" + (x - 18) + " " + (y - 11) + "L" + (x + 18) + " " + (y + 11) + "V" + (y - 11) + "L" + (x - 18) + " " + (y + 11) + "Z"} fill="#0f1113" stroke={c} strokeWidth="2" /><path d={"M" + x + " " + y + "V" + (y - 26) + "M" + (x - 15) + " " + (y - 26) + "A15 13 0 0 1 " + (x + 15) + " " + (y - 26) + "Z"} fill="#0f1113" stroke={c} strokeWidth="2" />
      <text x={x} y={y + 28} textAnchor="middle" fontSize="13" fontWeight="700" fill="#f4f6f7">{TAGS[k].valve}</text><text x={x} y={y + 43} textAnchor="middle" fontSize="12" fill={gap > 4 && !l.isolated ? "#f87171" : "#9aa3aa"}>{l.isolated ? "isolated" : Math.round(l.pos) + "% open"}</text>
    </g>
  );
}
function Loop(props) {
  var k = props.k, s = props.s, x = props.x, y = props.y, v = s.pv[k];
  return <g><circle cx={x} cy={y} r="23" fill="#0f1113" stroke="#9aa3aa" strokeWidth="1.5" /><path d={"M" + (x - 23) + " " + y + "H" + (x + 23)} stroke="#9aa3aa" /><text x={x} y={y - 6} textAnchor="middle" fontSize="11" fill="#e4e8ea">{TAGS[k].loop.split("-")[0]}</text><text x={x} y={y + 14} textAnchor="middle" fontSize="11" fill="#e4e8ea">{TAGS[k].loop.split("-")[1]}</text><text x={x + props.dx} y={y + props.dy} textAnchor="middle" fontSize="14" fontWeight="700" fill={k === "gas" ? CLR[k] : "#f4f6f7"}>{v.toFixed(k === "gas" ? 1 : 0) + (k === "gas" ? " bar" : "%")}</text></g>;
}
export default function Drawing(props) {
  var s = props.s, hot = function (k) { return s.alarms.some(function (a) { return a[0] === k; }); }, own = useState(null), pins = useState(function () { try { return JSON.parse(localStorage.getItem(PIN)) || {}; } catch (e) { return {}; } }), put = useState(null);
  useEffect(function () { return function () { if (own[0]) URL.revokeObjectURL(own[0]); }; }, [own[0]]);
  var hw = Math.min(1, s.pv.water / 200), ht = Math.max(hw, Math.min(1, s.pv.oil / 100)), T = 190, H = 130, pipe = function (d, c) { return <path d={d} fill="none" stroke={c} strokeWidth="4" strokeLinejoin="round" />; }, sig = function (d) { return <path d={d} fill="none" stroke="#9aa3aa" strokeWidth="1.5" strokeDasharray="5 5" />; };
  var place = function (e) { if (!put[0]) return; var b = e.currentTarget.getBoundingClientRect(), n = Object.assign({}, pins[0]); n[put[0]] = [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; pins[1](n); put[1](null); try { localStorage.setItem(PIN, JSON.stringify(n)); } catch (x) { /* kept for this visit only */ } };
  return (
    <div>
      {own[0] ? <div style={{ position: "relative", background: "#fff", borderRadius: 8, overflow: "hidden", cursor: put[0] ? "crosshair" : "default" }} onClick={place}>
        <img src={own[0]} alt="Your own drawing" style={{ display: "block", width: "100%" }} />
        {IDS.filter(function (k) { return pins[0][k]; }).map(function (k) { return <button key={k} type="button" onClick={function (e) { if (put[0]) return; e.stopPropagation(); props.pick(k); }} style={{ position: "absolute", left: pins[0][k][0] * 100 + "%", top: pins[0][k][1] * 100 + "%", transform: "translate(-50%,-50%)", minHeight: 34, padding: "4px 10px", borderRadius: 999, border: "2px solid " + (hot(k) ? "#f87171" : CLR[k]), background: "#0b0c0e", color: "#f4f6f7", fontFamily: "inherit", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{TAGS[k].name} {Math.round(s.loops[k].pos)}%</button>; })}
      </div> : <div style={{ overflowX: "auto" }}><svg viewBox="0 0 900 480" style={{ width: "100%", minWidth: 620, display: "block" }} role="group" aria-label="Piping and instrument drawing of the separator">
        {pipe("M20 235H190", CLR.mixed)}{pipe("M590 190V90H880", CLR.gas)}{pipe("M420 320V400H880", CLR.water)}{pipe("M610 320V330H640V300H880", CLR.oil)}{pipe("M330 190V60H200V30", CLR.gas)}
        {sig("M520 117V40H720V52")}{sig("M560 200V160H740V262")}{sig("M390 300V350H600V362")}{sig("M590 140H543")}
        <clipPath id="ves"><rect x="190" y={T} width="460" height={H} rx="60" /></clipPath><g clipPath="url(#ves)"><rect x="190" y={T} width="460" height={H} fill="#1c2023" /><rect x="190" y={T + H * (1 - ht)} width="460" height={H} fill="#5b4320" /><rect x="190" y={T + H * (1 - hw)} width={370} height={H} fill="#2563a8" /></g><rect x="190" y={T} width="460" height={H} rx="60" fill="none" stroke="#e4e8ea" strokeWidth="2.5" /><path d="M562 320V238" stroke="#e4e8ea" strokeWidth="3" />
        <text x="250" y={T + 30} fontSize="12" fill="#9aa3aa">V-101</text><text x="22" y="222" fontSize="13" fill="#c8ced2">From the wells</text><text x="878" y="80" textAnchor="end" fontSize="13" fill="#c8ced2">Gas to compressor</text><text x="878" y="290" textAnchor="end" fontSize="13" fill="#c8ced2">Oil to treating</text><text x="878" y="390" textAnchor="end" fontSize="13" fill="#c8ced2">Water to treating</text>
        <path d="M150 224L174 246V224L150 246Z" fill="#0f1113" stroke={s.tripped ? "#f87171" : "#e4e8ea"} strokeWidth="2" /><text x="162" y="266" textAnchor="middle" fontSize="12" fill={s.tripped ? "#f87171" : "#9aa3aa"}>{s.tripped ? "SDV-100 shut" : "SDV-100"}</text>
        <path d="M318 130L342 130L330 110Z M330 110V96" fill="#0f1113" stroke={s.flare ? "#f87171" : "#e4e8ea"} strokeWidth="2" /><text x="350" y="124" fontSize="12" fill={s.flare ? "#f87171" : "#9aa3aa"}>PSV-104 {s.flare ? "open" : "relief"}</text><text x="200" y="22" textAnchor="middle" fontSize="12" fill="#c8ced2">To flare</text>
        <Valve k="gas" s={s} x={720} y={90} sel={props.sel} hot={hot("gas")} pick={props.pick} /><Valve k="oil" s={s} x={740} y={300} sel={props.sel} hot={hot("oil")} pick={props.pick} /><Valve k="water" s={s} x={600} y={400} sel={props.sel} hot={hot("water")} pick={props.pick} />
        <Loop k="gas" s={s} x={520} y={140} dx={-56} dy={5} /><Loop k="oil" s={s} x={560} y={222} dx={-52} dy={-6} /><Loop k="water" s={s} x={390} y={278} dx={-54} dy={5} />
      </svg></div>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12, alignItems: "center" }}>
        <label style={Object.assign({}, BTN, { display: "inline-flex", alignItems: "center", position: "relative" })}>{own[0] ? "Choose another drawing" : "Use my own drawing"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={function (e) { var f = e.target.files[0]; if (f) own[1](URL.createObjectURL(f)); e.target.value = ""; }} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer" }} /></label>
        {own[0] && <>{IDS.map(function (k) { return <button key={k} type="button" aria-pressed={put[0] === k} style={Object.assign({}, BTN, put[0] === k ? { borderColor: "#34d399", color: "#34d399" } : {})} onClick={function () { put[1](put[0] === k ? null : k); }}>{put[0] === k ? "Now click its place" : "Pin " + TAGS[k].name.toLowerCase()}</button>; })}<button type="button" style={BTN} onClick={function () { own[1](null); }}>Back to this drawing</button></>}
      </div>
      <p style={Object.assign({}, C.dim, { marginTop: 8 })}>{own[0] ? "The picture stays in this browser. Nothing is uploaded." : "Select a valve to open it. Solid lines are pipes, dashed lines are signals. Your own drawing can be a PNG or JPEG, and never leaves this browser."}</p>
    </div>
  );
}
