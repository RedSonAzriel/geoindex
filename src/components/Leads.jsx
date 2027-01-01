import { useState } from "react";
import { LEADS, LEADS_CHECKED, SERVICES, STAGE, findLeads, startText, wellsText, wellsLeft } from "../data/leads";
import { sortedRounds, fmtDay } from "../data/rounds";
import { safeHref } from "./safeUrl";
import { saveCsv } from "./csv";
import Fresh from "./Fresh";
import { asked } from "../route";
import Rigs from "./Rigs";

var S = {
  note: { background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#9aa3aa", lineHeight: 1.55, marginBottom: 14 },
  sel: { background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "8px 12px", borderRadius: 8, fontSize: 12, fontFamily: "inherit", minHeight: 38 },
  card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 16 },
  lab: { fontSize: 11, fontWeight: 600, color: "#9aa3aa", marginBottom: 3 },
  val: { fontSize: 13, color: "#c8ced2", lineHeight: 1.5 }
};
var PLACE = { onshore: "On land", shallow: "Shallow water", deepwater: "Deep water", mixed: "On land and offshore" };

function Fact(props) { return <div style={{ minWidth: 0 }}><div style={S.lab}>{props.label}</div><div style={S.val}>{props.children}</div></div>; }

export default function Leads(props) {
  var v = useState(asked("view", "/leads") === "rigs" ? "rigs" : "work");
  return (
    <div>
      <div role="tablist" aria-label="Service leads" style={{ display: "flex", gap: 8, marginBottom: 14 }}>{[["work", "Upcoming work"], ["rigs", "Rigs"]].map(function (t) { var on = v[0] === t[0]; return <button key={t[0]} type="button" role="tab" aria-selected={on} onClick={function () { v[1](t[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#2d3237"), background: on ? "#34d399" : "#171a1d", color: on ? "#06281d" : "#c8ced2" }}>{t[1]}</button>; })}</div>
      {v[0] === "rigs" ? <Rigs /> : <Work {...props} />}
    </div>
  );
}

function Work(props) {
  var cs = useState(props.country || "All"), ss = useState("All"), gs = useState("All");
  var rows = findLeads({ country: cs[0], service: ss[0], stage: gs[0] });
  var lands = [...new Set(LEADS.map(function (l) { return l.country; }))].sort();
  var left = rows.reduce(function (t, l) { return t + (wellsLeft(l) || 0); }, 0);
  var dates = sortedRounds().filter(function (r) { return r.next && (cs[0] === "All" || r.countries.indexOf(cs[0]) >= 0); });
  function save() {
    saveCsv("geoindex-service-leads.csv", ["Project", "Country", "Operator", "Setting", "Stage", "Start", "Wells", "Awarded", "Still open", "Notes", "Checked", "Sources"], rows.map(function (l) {
      return [l.name, l.country, l.operator, PLACE[l.place], STAGE[l.stage].label, startText(l.start), wellsText(l), l.won.map(function (w) { return w[0] + ": " + w[1]; }).join("; "), l.open, l.note, LEADS_CHECKED, l.sources.map(function (s) { return s[1]; }).join(" ")];
    }));
  }
  return (
    <div>
      <div style={S.note}><Fresh of="leads" /> From public sources. "Not found as awarded" means we saw no announcement, not that the work is free: many contracts are never made public. Confirm with the operator before you bid.</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 12 }}>
        <select aria-label="Country" style={S.sel} value={cs[0]} onChange={function (e) { cs[1](e.target.value); }}><option value="All">All countries</option>{lands.map(function (c) { return <option key={c}>{c}</option>; })}</select>
        <select aria-label="What you supply" style={S.sel} value={ss[0]} onChange={function (e) { ss[1](e.target.value); }}><option value="All">All services</option>{Object.keys(SERVICES).map(function (k) { return <option key={k} value={k}>{SERVICES[k]}</option>; })}</select>
        <select aria-label="Stage" style={S.sel} value={gs[0]} onChange={function (e) { gs[1](e.target.value); }}><option value="All">Any stage</option>{Object.keys(STAGE).map(function (k) { return <option key={k} value={k}>{STAGE[k].label}</option>; })}</select>
        <button type="button" style={Object.assign({}, S.sel, { cursor: "pointer" })} onClick={save} disabled={!rows.length}>Export CSV</button>
        <span style={{ fontSize: 12, color: "#9aa3aa" }}>{rows.length} {rows.length === 1 ? "lead" : "leads"}{left ? ", at least " + left.toLocaleString("en-US") + " wells still to drill where both counts are published" : ""}</span>
      </div>
      {rows.length === 0 && <div style={Object.assign({}, S.card, { color: "#9aa3aa", fontSize: 13 })}>Nothing matches these filters.</div>}
      <div style={{ display: "grid", gap: 12 }}>
        {rows.map(function (l) {
          var st = STAGE[l.stage];
          return (
            <article key={l.id} style={S.card}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
                <div>
                  <h2 style={{ fontSize: 15, fontWeight: 700, color: "#f4f6f7" }}>{l.name}</h2>
                  <div style={{ fontSize: 12, color: "#9aa3aa", marginTop: 2 }}>{l.country} · {l.operator} · {PLACE[l.place]}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 9px", borderRadius: 6, color: st.color, background: st.color + "15", border: "1px solid " + st.color + "30" }}>{st.label}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: "12px 20px", margin: "12px 0" }}>
                <Fact label="Start">{startText(l.start)}</Fact>
                <Fact label="Wells">{wellsText(l)}</Fact>
                <Fact label="Already awarded">{l.won.length ? l.won.map(function (w) { return <div key={w[0]}><b style={{ color: "#e4e8ea" }}>{w[0]}</b>: {w[1]}</div>; }) : "None found"}</Fact>
                <Fact label="What may still be open">{l.open}</Fact>
              </div>
              <p style={S.val}>{l.note}</p>
              <div style={{ fontSize: 12, color: "#9aa3aa", marginTop: 8 }}>
                <button type="button" onClick={function () { props.onBasin(l.basin); }} style={{ background: "none", border: 0, padding: 0, color: "#34d399", font: "inherit", cursor: "pointer" }}>Open the basin</button>
                {l.sources.map(function (s) { return <span key={s[1]}> · <a href={safeHref(s[1])} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{s[0]}</a></span>; })}
              </div>
            </article>
          );
        })}
      </div>
      {dates.length > 0 && <section style={Object.assign({}, S.card, { marginTop: 14 })}>
        <h2 style={{ fontSize: 14, fontWeight: 700, color: "#f4f6f7", marginBottom: 6 }}>Later work: licensing rounds now open</h2>
        <p style={Object.assign({}, S.val, { color: "#9aa3aa", marginBottom: 8 })}>New licences usually bring seismic surveys first and wells some years later.</p>
        {dates.map(function (r) { return <div key={r.id} style={Object.assign({}, S.val, { padding: "3px 0" })}><b style={{ color: "#e4e8ea" }}>{r.name}</b>: {r.next.label.toLowerCase()} {fmtDay(r.next.date)}</div>; })}
      </section>}
    </div>
  );
}
