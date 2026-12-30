import { useState, lazy, Suspense } from "react";
import WellPlanner from "./WellPlanner";
var PlanGuide = lazy(function () { return import("./PlanGuide"); });
var DevPlanner = lazy(function () { return import("./DevPlanner"); });
var WellDiagram = lazy(function () { return import("./WellDiagram"); });
var CrossSection = lazy(function () { return import("./CrossSection"); });
var Midland3D = lazy(function () { return import("./Midland3D"); });
var MarcellusGas = lazy(function () { return import("./MarcellusGas"); });
var Porosity = lazy(function () { return import("./Porosity"); });
var Correlation = lazy(function () { return import("./Correlation"); });

// Work in progress, reachable at /lab but not in the menu. Move a tab into NAV_ITEMS once it has been reviewed.
var TABS = [["well", "Well planner (Midland test)"], ["draw", "Well diagram"], ["cut", "Cross-section (Texas, Marcellus)"], ["three", "Midland in 3D"], ["gas", "Marcellus and Utica gas wells"], ["por", "Porosity from logs"], ["dev", "Development plans"], ["plan", "Plan outlines"], ["corr", "Log correlation (Lokichar)"]];

export default function Lab(props) {
  var st = useState("well"), tab = st[0];
  return (
    <div>
      <div style={{ background: "#0c1322", border: "1px solid #1a2338", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#cbd5e1", lineHeight: 1.5 }}>Experimental and not reviewed by an engineer. Do not use for drilling, equipment or investment decisions.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
        {TABS.map(function (t) { var on = tab === t[0]; return <button key={t[0]} aria-pressed={on} onClick={function () { st[1](t[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 12, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#1e2d45"), background: on ? "#34d399" : "#111b2e", color: on ? "#06281d" : "#cbd5e1" }}>{t[1]}</button>; })}
      </div>
      <Suspense fallback={<p style={{ color: "#94a3b8" }}>Loading.</p>}>{tab === "well" ? <WellPlanner /> : tab === "draw" ? <WellDiagram /> : tab === "cut" ? <CrossSection /> : tab === "three" ? <Midland3D /> : tab === "gas" ? <MarcellusGas /> : tab === "por" ? <Porosity /> : tab === "dev" ? <DevPlanner /> : tab === "plan" ? <PlanGuide basins={props.basins} /> : <Correlation basins={props.basins} />}</Suspense>
    </div>
  );
}
