// The nation's timeline. Nations with a finished sand story get the hourglass, the rest get the list.
import { lazy, Suspense } from "react";

export var SAND = { CMR: lazy(function () { return Promise.all([import("../sand/SandStory"), import("../sand/cameroon")]).then(function (m) { var S = m[0].default; return { default: function (p) { return <S {...p} story={m[1].default} />; } }; }); }) };

var txt = { fontSize: 14, color: "#c8ced2", lineHeight: 1.6 }, dim = { fontSize: 12, color: "#9aa3aa", lineHeight: 1.6 };

export default function History(props) {
  var Tale = SAND[props.code];
  return Tale ? <Suspense fallback={<p style={txt}>Loading the history.</p>}><Tale name={props.n.name} shape={props.shape} /></Suspense> : <section style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, marginBottom: 14 }}><h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 10 }}>Timeline</h2><ol style={{ listStyle: "none", margin: 0, padding: 0, borderLeft: "2px solid #2d3237" }}>{props.n.then.map(function (e) { return <li key={e[0] + e[1]} style={{ position: "relative", padding: "0 0 14px 18px" }}><i aria-hidden="true" style={{ position: "absolute", left: -6, top: 6, width: 10, height: 10, borderRadius: 5, background: "#34d399" }} /><b className="g-num" style={{ color: "#f4f6f7", fontSize: 13 }}>{e[0]}</b><div style={txt}>{e[1]}</div></li>; })}</ol><p style={dim}>A short list, not a full history. Most dates were checked against Wikipedia. Early dates are approximate.</p></section>;
}
