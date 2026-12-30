import { useState, lazy, Suspense } from "react";
var Separator = lazy(function () { return import("./Separator"); });
var WellDiagram = lazy(function () { return import("./WellDiagram"); });
var TABS = [["sep", "Separator sizing"], ["well", "Well diagram"]];

export default function Tools() {
  var st = useState("sep"), tab = st[0];
  return (
    <div>
      <div style={{ background: "#0c1322", border: "1px solid #1a2338", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#cbd5e1", lineHeight: 1.5 }}>First-pass answers for early planning. No engineer has reviewed these tools yet. A qualified engineer must check anything that will be built or run.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>{TABS.map(function (t) { var on = tab === t[0]; return <button key={t[0]} type="button" aria-pressed={on} onClick={function () { st[1](t[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 12, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: on ? "#34d39920" : "#0c1322", color: on ? "#34d399" : "#94a3b8" }}>{t[1]}</button>; })}</div>
      <Suspense fallback={<p style={{ color: "#94a3b8" }}>Loading.</p>}>{tab === "sep" ? <Separator /> : <WellDiagram />}</Suspense>
    </div>
  );
}
