import { useState, useEffect, useMemo } from "react";
import { countryIndex, countryPage, countryPath, fromSlug, slug } from "../data/countries";
import { STATUS, fmtDay } from "../data/rounds";
import { STAGE, startText, wellsText } from "../data/leads";
import { num } from "../data/estimates";
import { damFacts } from "../data/dams";
import { publishedFor, KIND } from "../data/published";
import { reportPath } from "../data/report";
import { safeHref } from "./safeUrl";
import Fresh from "./Fresh";

var card = { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, minWidth: 0 }, h = { fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 10 }, dim = { fontSize: 12, color: "#9aa3aa", lineHeight: 1.6 };
var part = Object.assign({}, card, { breakInside: "avoid", marginBottom: 14 }), rough = function (v) { return num(Number(v.toPrecision(v < 1000 ? 3 : 4))); };
var link = { color: "#60a5fa" }, item = { borderTop: "1px solid #24282c", padding: "10px 0" }, name = { fontSize: 13, fontWeight: 600, color: "#e4e8ea" }, txt = { fontSize: 13, color: "#c8ced2", lineHeight: 1.55 };
var btn = { display: "inline-block", background: "#171a1d", border: "1px solid #2d3237", color: "#c8ced2", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontFamily: "inherit", cursor: "pointer", textDecoration: "none" };
var many = function (n, one, more) { return n + " " + (n === 1 ? one : more || one + "s"); };
function Src(props) { return <span style={dim}>{props.list.map(function (s, i) { var a = Array.isArray(s) ? s : [s.label, s.url]; return <span key={a[1] + i}>{i ? " · " : "Sources: "}<a href={safeHref(a[1])} target="_blank" rel="noopener noreferrer" style={link}>{a[0]}</a></span>; })}</span>; }
function Goto(props) { return <a href={countryPath(props.to)} style={props.style} onClick={function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); props.onLand(slug(props.to)); }}>{props.children}</a>; }

function Index(props) {
  var q = useState(""), rows = useMemo(function () { return countryIndex(props.basins); }, [props.basins]), shown = rows.filter(function (c) { return slug(c.name).replace(/-/g, " ").indexOf(slug(q[0]).replace(/-/g, " ")) >= 0; });
  return <div>
    <input aria-label="Find a country" placeholder="Find a country" value={q[0]} onChange={function (e) { q[1](e.target.value); }} style={{ width: "100%", maxWidth: 360, background: "#0f1113", border: "1px solid #2d3237", color: "#e4e8ea", borderRadius: 8, padding: "11px 13px", fontSize: 14, fontFamily: "inherit", marginBottom: 14 }} />
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,230px),1fr))", gap: 10 }}>{shown.map(function (c) { var more = [c.producing && "Producing", c.open && many(c.open, "round") + " open", c.planned && many(c.planned, "round") + " planned", c.projects && many(c.projects, "major project"), c.work && many(c.work, "service lead")].filter(Boolean); return <Goto key={c.name} to={c.name} onLand={props.onLand} style={Object.assign({}, card, { padding: "13px 15px", textDecoration: "none", display: "block" })}><b style={{ display: "block", fontSize: 14, color: "#e4e8ea" }}>{c.name}</b><span style={dim}>{many(c.basins, "basin")}</span>{more.length > 0 && <span style={{ display: "block", fontSize: 12, color: "#34d399", lineHeight: 1.5 }}>{more.join(", ")}</span>}</Goto>; })}</div>
    {!shown.length && <p style={txt}>No country matches. GeoIndex covers the {rows.length} African countries that its basins reach into.</p>}
  </div>;
}

function One(props) {
  var ex = useState({}), p = useMemo(function () { return countryPage(props.name, props.basins, ex[0]); }, [props.name, props.basins, ex[0]]);
  useEffect(function () { var dead = false; Promise.all(["/flares.json", "/dams.json"].map(function (u) { return fetch(u).then(function (r) { return r.json(); }).then(function (j) { return j.sites; }).catch(function () { return null; }); })).then(function (m) { if (!dead) ex[1]({ flares: m[0], dams: m[1] }); }); return function () { dead = true; }; }, []);
  var feed = (props.sig && props.sig.items || []).filter(function (n) { return n.country === props.name; }).slice(0, 6);
  return <div>
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}><a href="/countries" style={btn} onClick={function (e) { e.preventDefault(); props.onLand(null); }}>All countries</a><a href={reportPath({ country: p.name })} target="_blank" rel="noopener" style={Object.assign({}, btn, { color: "#34d399" })}>Report to save as PDF</a></div>
    <section style={Object.assign({}, card, { marginBottom: 14 })}><h2 style={h}>At a glance</h2><ul style={{ margin: 0, paddingLeft: 18 }}>{p.points.map(function (t) { return <li key={t} style={Object.assign({}, txt, { fontSize: 14, marginBottom: 6 })}>{t}</li>; })}</ul></section>
    <div style={{ columns: "340px 2", columnGap: 14 }}>
      <section style={part}><h2 style={h}>{many(p.basins.length, "basin")}</h2>{p.ranks.map(function (x) { var b = x.b, v = [b.estimated_oil_mmbo.p50 !== null && rough(b.estimated_oil_mmbo.p50) + " million barrels of oil", b.estimated_gas_tcf.p50 !== null && rough(b.estimated_gas_tcf.p50) + " Tcf of gas"].filter(Boolean), est = p.rows.find(function (r) { return r.b.id === b.id; }).est; return <div key={b.id} style={item}><button type="button" onClick={function () { props.onBasin(b.id); }} style={Object.assign({}, name, { background: "none", border: 0, padding: 0, fontFamily: "inherit", cursor: "pointer", textAlign: "left", color: "#60a5fa" })}>{b.name}</button><div style={txt}>{b.status} stage{(b.also || []).length ? ", shared with " + [b.country].concat(b.also).filter(function (c) { return c !== p.name; }).join(", ") : ""}. {v.length ? est.label + ", middle case: " + v.join(" and ") + "." : publishedFor(b.id).length ? "No basin-wide range. " + publishedFor(b.id).map(function (f) { return f.what + ": " + f.figure + " (" + KIND[f.kind].label.toLowerCase() + ", " + f.date.slice(0, 4) + ")."; }).join(" ") : "No published volume range."}</div><div style={dim}>Venture screen: {x.rank} of {p.ranked}</div></div>; })}</section>
      <section style={part}><h2 style={h}>Licensing</h2>{p.rounds.length ? p.rounds.map(function (r) { return <div key={r.id} style={item}><div style={name}>{r.name} <span style={{ color: STATUS[r.status].color, fontWeight: 600 }}>{STATUS[r.status].label}</span></div><div style={txt}>{r.offer}{r.next ? " Next: " + r.next.label.toLowerCase() + ", " + fmtDay(r.next.date) + "." : ""}</div><div style={dim}><Fresh of="rounds" date={r.checked} /> <Src list={r.sources} /></div></div>; }) : <p style={txt}>No current licensing round was found.</p>}</section>
      <section style={part}><h2 style={h}>Projects</h2>{p.projects.length ? p.projects.map(function (x) { return <div key={x.id} style={item}><div style={name}>{x.name}</div><div style={txt}>{x.stage}. Start: {x.start || "not published"}. Cost: {x.capex ? "$" + x.capex + " billion" : "not published"}. {x.note}</div><Src list={x.sources} /></div>; }) : <p style={txt}>None of the large projects GeoIndex follows is here. Smaller ones are not covered.</p>}{p.projects.length > 0 && <p style={Object.assign({}, dim, { marginTop: 8 })}><Fresh of="projects" /></p>}</section>
      {p.terms.length > 0 && <section style={part}><h2 style={h}>Contract terms</h2>{p.terms.map(function (x) { var t = x.terms; return <div key={x.project.id} style={item}><div style={name}>{x.project.name}</div><div style={txt}>From {t.label}. {t.costLimit ? "Up to " + Math.round(t.costLimit * 100) + "% of yearly income can go to paying back costs. " : ""}{t.tax && t.tax.rate ? "Tax " + Math.round(t.tax.rate * 100) + "%. " : ""}{t.stake} {t.note}</div><Src list={t.sources} /></div>; })}<p style={Object.assign({}, dim, { marginTop: 8 })}><Fresh of="terms" /></p></section>}
      {p.leads.length > 0 && <section style={part}><h2 style={h}>Work for service companies</h2>{p.leads.map(function (l) { return <div key={l.id} style={item}><div style={name}>{l.name}, {l.operator}</div><div style={txt}>{STAGE[l.stage].label}. {startText(l.start)}. Wells: {wellsText(l)}. {l.open}</div><Src list={l.sources} /></div>; })}<p style={Object.assign({}, dim, { marginTop: 8 })}><Fresh of="leads" /></p></section>}
      <section style={part}><h2 style={h}>Ports, power and flares</h2>
        <div style={txt}>{p.ports.length ? "Ports on our map: " + p.ports.join(", ") + "." : "No port is on our map for this country."}</div>
        {p.dams.length > 0 && <div style={item}><div style={name}>Largest hydropower plants</div>{p.dams.map(function (d) { return <div key={d.n} style={txt}>{d.n}: {damFacts(d)}</div>; })}{p.damCount > p.dams.length && <div style={dim}>{p.damCount - p.dams.length} smaller ones are on the map.</div>}</div>}
        {ex[0].flares && <div style={item}><div style={name}>{p.flares.length ? many(p.flares.length, "gas flare") + " seen on land in 2025" : "No gas flare on land was confirmed in 2025"}</div>{p.flares.length > 0 && <div style={txt}>{p.flares.filter(function (f) { return f.line <= 10; }).length} within 10 km of a power line. <button type="button" onClick={function () { props.onNav("flares"); }} style={{ background: "none", border: 0, padding: 0, font: "inherit", color: "#60a5fa", cursor: "pointer" }}>See the flares</button></div>}</div>}
      </section>
      {(p.news.length > 0 || feed.length > 0) && <section style={part}><h2 style={h}>Recent news</h2>{p.news.map(function (e) { return <div key={e.date + e.title} style={item}><div style={dim}>{fmtDay(e.date)}</div><div style={name}>{e.title}</div><div style={txt}>{e.text}</div><Src list={[[e.source, e.url]]} /></div>; })}{feed.length > 0 && <div style={item}><div style={name}>Headlines from the live feed, not checked by us</div>{feed.map(function (n, i) { return <div key={i} style={Object.assign({}, txt, { marginTop: 5 })}><a href={safeHref(n.url || n.link)} target="_blank" rel="noopener noreferrer" style={link}>{n.title}</a></div>; })}</div>}</section>}
    </div>
  </div>;
}

export default function Countries(props) {
  var name = props.land && fromSlug(props.land, props.basins);
  return name ? <One key={name} {...props} name={name} /> : <>{props.land && <p role="alert" style={{ color: "#fbbf24", fontSize: 14, marginBottom: 12 }}>GeoIndex has no page at that address. Choose a country.</p>}<Index basins={props.basins} onLand={props.onLand} /></>;
}
