import { useEffect, useState } from "react";
import { MIN_MAG, summary, when } from "../data/quakes";

export var QUAKE_CLR = "#f87171";

// The list while the layer is on, asked for again every five minutes. { list, at, down }
export function useQuakes(on) {
  var st = useState({}), set = st[1];
  useEffect(function () {
    if (!on) return undefined;
    var gone = false;
    function ask() {
      fetch("/api/quakes").then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
        .then(function (j) { if (!gone) set({ list: j.data, at: j.at }); })
        .catch(function () { if (!gone) set(function (old) { return { list: old.list, at: old.at, down: true }; }); });
    }
    ask();
    var t = setInterval(ask, 5 * 60e3);
    return function () { gone = true; clearInterval(t); };
  }, [on]);
  return st[0];
}

function Ring(props) {
  return <span style={{ display: "flex", alignItems: "center", gap: 5 }}><svg width="12" height="12" aria-hidden="true"><circle cx="6" cy="6" r="4.5" fill={QUAKE_CLR} fillOpacity={props.fill} stroke={QUAKE_CLR} strokeOpacity={props.line} strokeWidth="1.5" /></svg>{props.children}</span>;
}

export default function QuakeKey(props) {
  var q = props.quakes, now = Date.now(), s = q.list && summary(q.list, now);
  // The server keeps the last good list if USGS stops answering, so its age is what matters.
  var late = s && (q.down || now - Date.parse(q.at) > 3600e3);
  return (
    <div style={{ padding: "8px 18px", borderTop: "1px solid #24282c", fontSize: 11, color: "#9aa3aa", lineHeight: 1.6 }}>
      {!s && <span role="status">{q.down ? "USGS earthquake data did not load. It will be tried again in five minutes." : "Loading earthquakes."}</span>}
      {s && <>
        <div style={{ display: "flex", gap: "2px 14px", flexWrap: "wrap", color: "#c8ced2" }}><Ring fill={0.9} line={1}>Past week</Ring><Ring fill={0.35} line={0.9}>Past 30 days</Ring><Ring fill={0.06} line={0.6}>Past year</Ring><span>Larger means stronger</span></div>
        <div>{s.year} earthquakes of magnitude {MIN_MAG} or more in the past year, {s.month} in the past 30 days.{s.top ? " Strongest: " + s.top.mag.toFixed(1) + ", " + s.top.place + ", " + when(s.top.time) + "." : ""}</div>
        <div>Smaller ones are mostly missing here. Not a hazard assessment. <span style={late ? { color: "#fbbf24" } : undefined}>{late ? "USGS is not answering. Last update " : "Updated "}{new Date(q.at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}.</span></div>
      </>}
    </div>
  );
}
