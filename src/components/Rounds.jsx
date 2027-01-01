import { useState, useMemo } from "react";
import { STATUS, sortedRounds, daysTo, fmtDay, isStale, toIcs } from "../data/rounds";
import { safeHref } from "./safeUrl";

var ST = {
  banner: { background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#9aa3aa", lineHeight: 1.5 },
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 16 },
  label: { fontSize: 11, fontWeight: 600, color: "#9aa3aa", margin: "14px 0 6px" },
  text: { fontSize: 13, color: "#c8ced2", lineHeight: 1.55 },
  link: { color: "#60a5fa", fontSize: 12 },
  btn: { background: "#171a1d", border: "1px solid #2d3237", color: "#c8ced2", padding: "8px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }
};

function saveIcs(rounds, name) {
  var url = URL.createObjectURL(new Blob([toIcs(rounds)], { type: "text/calendar" }));
  var a = document.createElement("a");
  a.href = url;
  a.download = name + ".ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
}

function left(date) {
  var d = daysTo(date);
  return d === 0 ? "today" : d === 1 ? "tomorrow" : d + " days";
}

function urgency(date) {
  var d = daysTo(date);
  return d <= 14 ? "#f87171" : d <= 45 ? "#fbbf24" : "#34d399";
}

function Pill(props) {
  return <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 6, whiteSpace: "nowrap", color: props.color, background: props.color + "15", border: "1px solid " + props.color + "35" }}>{props.children}</span>;
}

function RoundCard(props) {
  var r = props.round;
  var st = STATUS[r.status];
  var ahead = r.steps.some(function (s) { return s.date.length === 10 && daysTo(s.date) >= 0; });
  return (
    <article style={ST.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
        <div style={{ minWidth: 0 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "#f4f6f7" }}>{r.name}</h2>
          <div style={{ fontSize: 12, color: "#9aa3aa", marginTop: 3 }}>{r.agency}{r.blocks ? " · " + r.blocks + (r.blocksPlus ? "+" : "") + (r.id === "libya-tunisia-2026" ? " packages" : " blocks") : ""}</div>
        </div>
        <Pill color={st.color}>{st.label}</Pill>
      </div>

      {r.next && (
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", margin: "14px 0 2px" }}>
          <span style={{ fontSize: 24, fontWeight: 800, color: urgency(r.next.date) }}>{left(r.next.date)}</span>
          <span style={{ fontSize: 13, color: "#e4e8ea" }}>{r.next.label}: {fmtDay(r.next.date)}{r.next.time ? ", " + r.next.time : ""}</span>
        </div>
      )}
      {r.when && <div style={{ fontSize: 14, fontWeight: 600, color: "#e4e8ea", margin: "12px 0 2px" }}>{r.when}</div>}
      <p style={Object.assign({}, ST.text, { marginTop: 8 })}>{r.offer}</p>

      {r.steps.length > 0 && (
        <div>
          <div style={ST.label}>Timetable</div>
          {r.steps.map(function (s) {
            var past = daysTo(s.date) < 0;
            return (
              <div key={s.date + s.label} style={{ display: "flex", gap: 12, fontSize: 13, padding: "4px 0", color: past ? "#7d8ba1" : "#c8ced2" }}>
                <span style={{ width: 92, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{fmtDay(s.date)}</span>
                <span style={{ fontWeight: s === r.next ? 700 : 400 }}>{s.label}{s.time ? " (" + s.time + ")" : ""}</span>
              </div>
            );
          })}
        </div>
      )}
      {r.terms.length > 0 && (
        <div>
          <div style={ST.label}>Terms</div>
          <ul style={{ paddingLeft: 18 }}>{r.terms.map(function (t) { return <li key={t} style={ST.text}>{t}</li>; })}</ul>
        </div>
      )}
      {r.changes.length > 0 && (
        <div>
          <div style={ST.label}>What changed</div>
          {r.changes.map(function (c) { return <div key={c.text} style={ST.text}><span style={{ color: "#fbbf24" }}>{fmtDay(c.date)}:</span> {c.text}</div>; })}
        </div>
      )}
      {props.onBasin && r.basins.length > 0 && (
        <div>
          <div style={ST.label}>Related basins</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {r.basins.map(function (id) {
              var b = props.basins.filter(function (x) { return x.id === id; })[0];
              return b ? <button key={id} style={ST.btn} onClick={function () { props.onBasin(b); }}>{b.name}</button> : null;
            })}
          </div>
        </div>
      )}

      <div style={{ borderTop: "1px solid #24282c", marginTop: 14, paddingTop: 12, display: "flex", flexWrap: "wrap", gap: "8px 14px", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minWidth: 0 }}>
          {r.sources.map(function (s) {
            return <span key={s.url}><a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer" style={ST.link}>{s.label}</a>{s.official ? <span style={{ fontSize: 11, color: "#34d399" }}> official</span> : null}</span>;
          })}
          <span style={{ fontSize: 11, color: isStale(r) ? "#f87171" : "#9aa3aa" }}>
            Checked {fmtDay(r.checked)}. {isStale(r) ? "This may be out of date." : r.proof === "official" ? "Dates read from the regulator." : "Dates from press reports, not the regulator."}
          </span>
        </div>
        {ahead && <button style={ST.btn} onClick={function () { saveIcs([r], r.id); }}>Add to calendar</button>}
      </div>
    </article>
  );
}

var TABS = [
  { id: "open", label: "Open", has: ["open", "prequalified", "upcoming", "direct"] },
  { id: "planned", label: "Planned", has: ["planned", "unclear"] },
  { id: "closed", label: "Closed", has: ["closed", "past"] },
  { id: "all", label: "All", has: Object.keys(STATUS) }
];

export default function Rounds(props) {
  var all = useMemo(function () { return sortedRounds(); }, []);
  var tabState = useState("open");
  var tab = tabState[0];
  function list(t) { return all.filter(function (r) { return t.has.indexOf(r.status) >= 0; }); }
  var rows = list(TABS.filter(function (t) { return t.id === tab; })[0]);

  return (
    <div>
      <div style={ST.banner}>Deadlines move often. Each round shows when it was last checked and where its dates came from. Confirm with the regulator before you act. A country that is not listed has not been confirmed either way.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0", alignItems: "center" }}>
        {TABS.map(function (t) {
          var on = tab === t.id;
          return <button key={t.id} aria-pressed={on} onClick={function () { tabState[1](t.id); }} style={Object.assign({}, ST.btn, { borderRadius: 999, fontWeight: 600, minHeight: 36 }, on ? { background: "#34d399", borderColor: "#34d399", color: "#06281d" } : {})}>{t.label} ({list(t).length})</button>;
        })}
        {tab === "open" && rows.length > 0 && <button style={Object.assign({}, ST.btn, { minHeight: 36 })} onClick={function () { saveIcs(rows, "africa-licensing-rounds"); }}>Add all to calendar</button>}
      </div>
      <div className="g-cards" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(420px,1fr))", gap: 16, alignItems: "start" }}>
        {rows.map(function (r) { return <RoundCard key={r.id} round={r} basins={props.basins} onBasin={props.onBasin} />; })}
      </div>
      {rows.length === 0 && <div style={{ padding: 30, textAlign: "center", color: "#9aa3aa", fontSize: 13 }}>No rounds here right now.</div>}
    </div>
  );
}

// Compact list for the dashboard and the basin detail view.
export function RoundList(props) {
  return (
    <div>
      {props.rounds.map(function (r) {
        return (
          <button key={r.id} onClick={props.onOpen} style={{ display: "flex", width: "100%", alignItems: "center", gap: 10, padding: "10px 0", background: "none", border: "none", borderBottom: "1px solid #15181a", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#e4e8ea" }}>{r.name}</span>
              <span style={{ display: "block", fontSize: 11, color: "#9aa3aa", marginTop: 2 }}>{r.next ? r.next.label + " " + fmtDay(r.next.date) : r.when || STATUS[r.status].label}</span>
            </span>
            {r.next ? <span style={{ fontSize: 13, fontWeight: 700, whiteSpace: "nowrap", color: urgency(r.next.date) }}>{left(r.next.date)}</span> : <Pill color={STATUS[r.status].color}>{STATUS[r.status].label}</Pill>}
          </button>
        );
      })}
    </div>
  );
}
