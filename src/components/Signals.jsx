import { useState, useEffect } from "react";

// Fetches per-basin news signals computed by the server from the live feed.
export function useFieldSignals() {
  var st = useState({ signals: {}, items: [], windowDays: 120, ready: false });
  var data = st[0];
  var setData = st[1];
  useEffect(function () {
    var dead = false;
    var timer = null;
    function load(tries) {
    fetch("/api/field-intel")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        // Empty right after a server restart: the first refresh takes a few seconds, so try again.
        if (!dead && !(j.items || []).length && tries > 0) timer = setTimeout(function () { load(tries - 1); }, 6000);
        if (!dead) setData({ signals: j.signals || {}, items: j.items || [], windowDays: j.windowDays || 120, ready: true });
      })
      .catch(function () {});
    }
    load(5);
    return function () { dead = true; clearTimeout(timer); };
  }, []);
  return data;
}

// A feed tag such as "Orange Basin" covers every basin whose name starts with it, and a basin can match both a
// general tag and its own ("Orange Basin (Namibia)"). Counts from all matching tags are added together.
export function signalFor(basin, signals) {
  var hits = Object.keys(signals || {}).filter(function (t) { return basin.name.indexOf(t) === 0; });
  if (!hits.length) return null;
  if (hits.length === 1) return { tag: hits[0], s: signals[hits[0]] };
  var order = ["none", "quiet", "steady", "surge"];
  var m = hits.map(function (t) { return signals[t]; }).reduce(function (a, b) {
    var newer = !b.last || (a.last && a.last >= b.last) ? a : b;
    return { n7: a.n7 + b.n7, n30: a.n30 + b.n30, prev30: a.prev30 + b.prev30, total: a.total + b.total, last: newer.last, daysSince: newer.daysSince,
      status: order.indexOf(a.status) >= order.indexOf(b.status) ? a.status : b.status };
  });
  return { tag: hits[0], s: m };
}

var CLR = { surge: "#f59e0b", quiet: "#9aa3aa", steady: "#34d399", none: "#9aa3aa" };

function describe(s, windowDays) {
  if (s.status === "surge") return s.n7 >= 3 ? s.n7 + " stories this week" : s.n30 + " stories in 30 days";
  if (s.status === "quiet") return "Quiet " + s.daysSince + "d";
  if (s.status === "steady") return s.n30 + " in 30d";
  return "No coverage " + windowDays + "d";
}

export function SignalBadge(props) {
  var found = signalFor(props.basin, props.data.signals);
  if (!props.data.ready) return null;
  if (!found) return <span style={{ color: "#9aa3aa", fontSize: 10 }}>{"—"}</span>;
  var s = found.s;
  var c = CLR[s.status];
  var label = (s.status === "surge" ? "▲ " : "") + describe(s, props.data.windowDays);
  return (
    <span title={"Last story: " + (s.last || "none") + " · " + s.n7 + " in 7d, " + s.n30 + " in 30d, " + s.prev30 + " in prior 30d"}
      style={{ fontSize: 10, fontWeight: 600, padding: "2px 7px", borderRadius: 10, color: c, background: c + "15", border: "1px solid " + c + "30", whiteSpace: "nowrap" }}>
      {label}
    </span>
  );
}

export function SignalPanel(props) {
  var found = signalFor(props.basin, props.data.signals);
  if (!props.data.ready || !found) return null;
  var s = found.s;
  var c = CLR[s.status];
  var note = s.status === "surge" ? "Coverage is above its recent pace."
    : s.status === "quiet" ? "Nothing new in over 60 days."
    : s.status === "steady" ? "Coverage is at a normal pace."
    : "No stories matched this basin in the feed window.";
  return (
    <div style={{ marginBottom: 18, padding: "10px 12px", background: "#0f1113", border: "1px solid #24282c", borderRadius: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: "#9aa3aa" }}>News signal</span>
        <SignalBadge basin={props.basin} data={props.data} />
      </div>
      <div style={{ fontSize: 11, color: "#9aa3aa" }}>{note}</div>
      <div style={{ fontSize: 10, color: "#9aa3aa", marginTop: 4 }}>
        {s.n7} in 7d {"·"} {s.n30} in 30d {"·"} {s.prev30} in prior 30d{s.last ? " · last " + s.last : ""}
      </div>
    </div>
  );
}
