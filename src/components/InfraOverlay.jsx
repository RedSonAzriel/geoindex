import { INFRA_LAYERS, readinessScore } from "../data/infrastructure";

function layerDef(id) {
  for (var i = 0; i < INFRA_LAYERS.length; i++) {
    if (INFRA_LAYERS[i].id === id) return INFRA_LAYERS[i];
  }
  return null;
}

var SEL = { background: "#171a1d", border: "1px solid #2d3237", color: "#9aa3aa", padding: "5px 10px", borderRadius: 8, fontSize: 11, fontFamily: "inherit", cursor: "pointer", outline: "none" };

export function InfraSelect(props) {
  return (
    <select value={props.value} onChange={function (e) { props.onChange(e.target.value); }} style={SEL} title="Infrastructure layer">
      <option value="none" style={{ background: "#121416" }}>Infrastructure: none</option>
      <option value="all" style={{ background: "#121416" }}>All infrastructure</option>
      {INFRA_LAYERS.map(function (l) {
        return <option key={l.id} value={l.id} style={{ background: "#121416" }}>{l.label}</option>;
      })}
    </select>
  );
}

export function InfraLegend(props) {
  if (props.activeLayer === "all") {
    return (
      <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "8px 18px", borderTop: "1px solid #24282c", flexWrap: "wrap" }}>
        {INFRA_LAYERS.map(function (l) {
          return (
            <span key={l.id} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "#9aa3aa" }}>
              <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 4, background: l.color }}></span>
              {l.label}
            </span>
          );
        })}
        <span style={{ fontSize: 10, color: "#9aa3aa" }}>dashed = planned or proposed</span>
        <span style={{ fontSize: 10, color: "#9aa3aa", marginLeft: "auto" }}>Approximate and schematic. Verify before use.</span>
      </div>
    );
  }
  var def = layerDef(props.activeLayer);
  if (!def) return null;
  var isLine = props.activeLayer !== "ports" && props.activeLayer !== "airports" && props.activeLayer !== "dams";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 18px", borderTop: "1px solid #24282c", flexWrap: "wrap" }}>
      <span style={{ display: "inline-block", width: isLine ? 18 : 8, height: isLine ? 3 : 8, borderRadius: isLine ? 2 : 4, background: def.color }}></span>
      <span style={{ fontSize: 10, color: "#9aa3aa" }}>{def.label}</span>
      {isLine && <span style={{ fontSize: 10, color: "#9aa3aa" }}>dashed = planned or proposed</span>}
      <span style={{ fontSize: 10, color: "#9aa3aa", marginLeft: "auto" }}>{props.activeLayer === "dams" ? "Bright: makes power, larger means more. Dark: stores water, or its power is not in our data. Global Dam Watch and WRI, CC BY 4.0." : "Approximate and schematic. Verify before use."}</span>
    </div>
  );
}

function scoreColor(s) {
  if (s >= 66) return "#34d399";
  if (s >= 33) return "#fbbf24";
  return "#f87171";
}

export function DevReadiness(props) {
  var b = props.basin;
  if (!b || typeof b.lat !== "number" || typeof b.lng !== "number") return null;
  var r = readinessScore(b.lat, b.lng);
  var col = scoreColor(r.score);
  return (
    <div style={{ background: "#0b0c0e", borderRadius: 10, padding: 16, border: "1px solid #24282c", marginBottom: 18 }}>
      <div style={{ fontSize: 11, fontWeight: 600, color: "#9aa3aa", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 12 }}>Development Readiness</div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginBottom: 8 }}>
        <span style={{ fontSize: 28, fontWeight: 800, color: col }}>{r.score}</span>
        <span style={{ fontSize: 12, color: "#9aa3aa" }}>/ 100</span>
      </div>
      <div style={{ height: 6, background: "#24282c", borderRadius: 3, overflow: "hidden", marginBottom: 14 }}>
        <div style={{ height: "100%", width: r.score + "%", background: col, borderRadius: 3 }}></div>
      </div>
      {r.parts.map(function (p) {
        return (
          <div key={p.key} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 11, marginBottom: 6 }}>
            <span style={{ color: "#9aa3aa" }}>{p.label}: <span style={{ color: "#c8ced2" }}>{p.name}</span></span>
            <span style={{ color: "#9aa3aa", whiteSpace: "nowrap" }}>{p.dist.toLocaleString()} km · {p.pts}/{p.weight}</span>
          </div>
        );
      })}
      {r.parts.filter(function (p) { return p.planned; }).map(function (p) {
        return <div key={p.key} style={{ fontSize: 11, color: "#9aa3aa", marginBottom: 6 }}>Not counted: {p.planned.name}, {p.planned.status}, {p.planned.dist.toLocaleString()} km</div>;
      })}
      <div style={{ fontSize: 10, color: "#9aa3aa", marginTop: 10, lineHeight: 1.5 }}>
        Coarse screening score from the basin centroid to regional infrastructure. Routes still being built or commissioned count half, planned ones do not count. Not a site assessment.
      </div>
    </div>
  );
}
