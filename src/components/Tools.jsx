import { useState, lazy, Suspense } from "react";
var Separator = lazy(function () { return import("./Separator"); });
var WellDiagram = lazy(function () { return import("./WellDiagram"); });
var Plant3D = lazy(function () { return import("./Plant3D"); });
var TABS = [["sep", "Separator sizing"], ["plant", "Plant in 3D"], ["well", "Well diagram"]];

export default function Tools() {
  var st = useState("sep"), tab = st[0];
  return (
    <div>
      <div style={{ background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#c8ced2", lineHeight: 1.5 }}>First-pass answers for early planning. No engineer has reviewed these tools yet. A qualified engineer must check anything that will be built or run.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>{TABS.map(function (t) { var on = tab === t[0]; return <button key={t[0]} type="button" aria-pressed={on} onClick={function () { st[1](t[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 12, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#2d3237"), background: on ? "#34d39920" : "#0f1113", color: on ? "#34d399" : "#9aa3aa" }}>{t[1]}</button>; })}</div>
      <Suspense fallback={<p style={{ color: "#9aa3aa" }}>Loading.</p>}>{tab === "sep" ? <Separator /> : tab === "plant" ? <Plant3D /> : <WellDiagram />}</Suspense>
    </div>
  );
}
