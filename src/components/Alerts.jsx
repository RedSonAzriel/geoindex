import { useState, useEffect } from "react";
import { followQuery, alertItems, companyNames, MAX_FOLLOW } from "../data/alerts";
import { countriesOf } from "../data/report";
import { fmtDay } from "../data/rounds";
import { safeHref } from "./safeUrl";
import CopyLink from "./CopyLink";

var KEY = "geoindex.follow";
var card = { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, minWidth: 0 };
var h = { fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 6 }, p = { fontSize: 13, color: "#9aa3aa", lineHeight: 1.55, marginBottom: 12 };
var field = { width: "100%", background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "10px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit" };
var btn = { display: "inline-flex", alignItems: "center", minHeight: 40, padding: "0 16px", borderRadius: 8, fontSize: 13, fontWeight: 700, textDecoration: "none", border: "1px solid #34d399", background: "#34d399", color: "#06281d", cursor: "pointer", fontFamily: "inherit" };
var quiet = Object.assign({}, btn, { background: "#171a1d", borderColor: "#2d3237", color: "#c8ced2", fontWeight: 600 });

function first(basins, watched) {
  try { var o = JSON.parse(localStorage.getItem(KEY)); if (o && Array.isArray(o.countries) && Array.isArray(o.basins)) return { countries: o.countries, basins: o.basins, companies: Array.isArray(o.companies) ? o.companies : [] }; } catch (e) { /* start from the watchlist */ }
  return { countries: [], basins: basins.filter(function (b) { return watched.indexOf(b.name) >= 0; }).map(function (b) { return b.id; }), companies: [] };
}

export default function Alerts(props) {
  var fs = useState(function () { return first(props.basins, props.watched); }), f = fs[0], qs = useState(""), q = qs[0].toLowerCase();
  var ms = useState(false), es = useState(""), rs = useState(null), busy = useState(false);
  useEffect(function () { var dead = false; fetch("/api/alerts").then(function (r) { return r.json(); }).then(function (j) { if (!dead) ms[1](!!j.email); }).catch(function () {}); return function () { dead = true; }; }, []);
  function flip(k, v) {
    var o = { countries: f.countries, basins: f.basins, companies: f.companies }; o[k] = o[k].indexOf(v) >= 0 ? o[k].filter(function (x) { return x !== v; }) : o[k].concat(v).slice(0, MAX_FOLLOW);
    fs[1](o); try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* not kept */ }
  }
  var n = f.countries.length + f.basins.length + f.companies.length, query = followQuery(f), items = n ? alertItems(f) : [];
  var rows = countriesOf(props.basins).map(function (c) { return { k: "countries", v: c, name: c, sub: "Whole country" }; }).concat(props.basins.map(function (b) { return { k: "basins", v: b.id, name: b.name, sub: b.country }; }), companyNames().map(function (c) { return { k: "companies", v: c, name: c, sub: "Company" }; }));
  var on = function (r) { return f[r.k].indexOf(r.v) >= 0; };
  var shown = rows.filter(function (r) { return on(r) || !q || (r.name + " " + r.sub).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return on(b) - on(a); });
  function ask(e) {
    e.preventDefault(); busy[1](true); rs[1](null);
    fetch("/api/alerts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: es[0], countries: f.countries, basins: f.basins, companies: f.companies }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, text: r.ok ? "Check your email and open the link to start. It works for 48 hours." : r.status === 429 ? "Too many tries. Please wait an hour." : j.error }; }); })
      .catch(function () { return { ok: false, text: "That did not go through. Check your connection and try again." }; })
      .then(function (r) { rs[1](r); busy[1](false); });
  }
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={card}>
        <h2 style={h}>What to follow</h2>
        <p style={p}>{n ? n + " chosen. Kept in this browser." : "Choose countries, basins or companies. Following a company covers the projects it owns, runs or supplies. Basins on your watchlist are added for you."}</p>
        <input aria-label="Find a country, basin or company" value={qs[0]} onChange={function (e) { qs[1](e.target.value); }} placeholder="Find a country, basin or company" style={field} />
        <div style={{ maxHeight: 380, overflowY: "auto", marginTop: 8 }}>{shown.map(function (r) { return <label key={r.k + r.v} style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 36, fontSize: 13, color: "#c8ced2", cursor: "pointer" }}><input type="checkbox" checked={on(r)} onChange={function () { flip(r.k, r.v); }} />{r.name}<span style={{ color: "#9aa3aa", fontSize: 12 }}>{r.sub}</span></label>; })}</div>
      </section>
      <div style={{ display: "grid", gap: 16, minWidth: 0 }}>
        {ms[0] && <section style={card}>
          <h2 style={h}>By email</h2>
          <p style={p}>At most one a day: 14, 7 and 1 days before a bid date, and when a project or licensing round changes. We keep your address and what you follow, and delete both when you stop.</p>
          <form onSubmit={ask} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input type="email" required aria-label="Your email" autoComplete="email" value={es[0]} onChange={function (e) { es[1](e.target.value); }} placeholder="you@company.com" style={Object.assign({}, field, { flex: "1 1 200px", width: "auto" })} />
            <button style={Object.assign({}, btn, { opacity: n && !busy[0] ? 1 : 0.5 })} disabled={!n || busy[0]}>{busy[0] ? "Sending" : "Email me"}</button>
          </form>
          {rs[0] && <p role="status" style={Object.assign({}, p, { margin: "10px 0 0", color: rs[0].ok ? "#34d399" : "#f87171" })}>{rs[0].text}</p>}
        </section>}
        <section style={card}>
          <h2 style={h}>In your calendar or news reader</h2>
          <p style={p}>No account needed. {n ? "Paste a link into your app and it keeps itself up to date." : "Choose something to follow first."}</p>
          {n > 0 && <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><a style={btn} href={"/calendar.ics?" + query}>Add licensing dates</a><CopyLink path={"/calendar.ics?" + query} style={quiet} /></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><a style={quiet} href={"/alerts.xml?" + query}>News feed (RSS)</a><CopyLink path={"/alerts.xml?" + query} style={quiet} /></div>
          </div>}
        </section>
        {n > 0 && <section style={card}>
          <h2 style={h}>What you would get today</h2>
          {items.length === 0 ? <p style={p}>Nothing in the last three weeks, and no bid date in the next 14 days.</p> : items.map(function (x) { return <div key={x.key} style={{ borderTop: "1px solid #24282c", padding: "10px 0", fontSize: 13, lineHeight: 1.5, color: "#c8ced2" }}><b style={{ color: x.due ? "#fbbf24" : "#e4e8ea" }}>{x.title}</b><div style={{ color: "#9aa3aa" }}>{x.due ? "" : fmtDay(x.date) + ". "}{x.text} {x.url && <a href={safeHref(x.url)} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{x.source}</a>}</div></div>; })}
        </section>}
      </div>
    </div>
  );
}
