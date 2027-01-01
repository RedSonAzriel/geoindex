// Walks the ontology: pick any object and see everything joined to it. Also shows what goes together, and the tested forecast.
import { useState, useEffect, useMemo } from "react";
import { ST } from "./WellPlanner";
import * as O from "../model/ontology";
import S from "../data/ontologyScores.json";
import { BASINS } from "../data/basins";
import { useIsMobile } from "./useIsMobile";

var inp = { height: 42, width: "100%", background: "#0b0c0e", border: "1px solid #2d3237", borderRadius: 8, color: "#e4e8ea", padding: "0 12px", fontFamily: "inherit", fontSize: 14 };
var BTN = { minHeight: 38, padding: "0 14px", borderRadius: 8, border: "1px solid #2d3237", background: "#171a1d", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };
var dot = function (t) { return <i aria-hidden="true" style={{ display: "inline-block", width: 9, height: 9, borderRadius: 5, background: O.TYPES[t].color, marginRight: 8, flexShrink: 0 }} />; };
var FIRST = ["company:totalenergies", "licence:mz_area1", "company:saipem", "basin:lower_congo", "project:moz_lng", "country:nigeria"], SHOW = 8;
var cut = function (s, n) { return s.length > n ? s.slice(0, n - 1).trim() + "…" : s; };

function Picture(props) {
  // Up to 14, or 8 on a phone, neighbours, a few from every group so that one busy group does not fill the ring.
  var small = useIsMobile(), most = small ? 8 : 14, pick = [], g = props.groups, k = 0;
  while (pick.length < most && g.some(function (x) { return x.items[k]; })) { g.forEach(function (x) { if (x.items[k] && pick.length < most) pick.push([x, x.items[k]]); }); k++; }
  pick.sort(function (a, b) { return g.indexOf(a[0]) - g.indexOf(b[0]); });
  var W = small ? 380 : 640, H = small ? 360 : 400, rx = small ? 125 : 165, ry = small ? 135 : 150, at = pick.map(function (p, i) { var a = -Math.PI / 2 + 2 * Math.PI * (i + 0.5) / pick.length; return [W / 2 + rx * Math.cos(a), H / 2 + ry * Math.sin(a), a]; });
  return (
    <svg viewBox={"0 0 " + W + " " + H} style={{ width: "100%", display: "block" }} role="img" aria-label={props.node.name + " and " + pick.length + " objects joined to it. The same links are listed below."}>
      {pick.map(function (p, i) { return <line key={i} x1={W / 2} y1={H / 2} x2={at[i][0]} y2={at[i][1]} stroke="#2d3237" strokeWidth="1.5" />; })}
      {pick.map(function (p, i) { var n = p[1].node, right = !small && Math.cos(at[i][2]) > 0.25, left = !small && Math.cos(at[i][2]) < -0.25; return <g key={n.id} onClick={function () { props.onPick(n.id); }} style={{ cursor: "pointer" }}><circle cx={at[i][0]} cy={at[i][1]} r="8" fill={O.TYPES[n.type].color} /><text x={at[i][0] + (right ? 14 : left ? -14 : 0)} y={at[i][1] + (right || left ? 4 : Math.sin(at[i][2]) < 0 ? -14 : 24)} textAnchor={right ? "start" : left ? "end" : "middle"} fill="#c8ced2" fontSize="12">{cut(n.name, small ? 17 : 21)}</text></g>; })}
      <circle cx={W / 2} cy={H / 2} r="15" fill={O.TYPES[props.node.type].color} stroke="#08090a" strokeWidth="4" /><text x={W / 2} y={H / 2 + 34} textAnchor="middle" fill="#f4f6f7" fontSize="14" fontWeight="700" stroke="#0f1113" strokeWidth="5" paintOrder="stroke">{cut(props.node.name, 34)}</text>
    </svg>
  );
}
function Pick(props) {
  var s = useState(""), hits = O.find(props.g, s[0]);
  return (
    <div>
      <input aria-label={props.label} placeholder={props.label} value={s[0]} onChange={function (e) { s[1](e.target.value); }} style={inp} />
      {s[0].trim() && <div style={{ border: "1px solid #24282c", borderRadius: 8, marginTop: 6, overflow: "hidden" }}>
        {hits.length ? hits.map(function (n) { return <button key={n.id} type="button" onClick={function () { s[1](""); props.onPick(n.id); }} style={{ display: "flex", alignItems: "center", width: "100%", minHeight: 40, textAlign: "left", background: "#0f1113", border: 0, borderBottom: "1px solid #1c2023", color: "#e4e8ea", padding: "6px 12px", fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}>{dot(n.type)}<span style={{ flex: 1 }}>{n.name}</span><span style={{ color: "#9aa3aa", fontSize: 12 }}>{O.TYPES[n.type].one}</span></button>; }) : <p style={{ padding: 12, fontSize: 13, color: "#9aa3aa" }}>Nothing by that name.</p>}
      </div>}
    </div>
  );
}
// Where a group of links comes from: a source, a calculation, or our own sorting.
function Basis(props) {
  var l = props.link, src = l.how === "reported" ? l.src[0] : null;
  return <p style={{ fontSize: 12, color: "#9aa3aa", marginTop: 4 }}>{src ? <>Reported, for example by <a href={src[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{cut(src[0], 44)}</a>{l.as ? " (" + l.as + ")" : ""}</> : O.HOW[l.how].label + ". " + O.HOW[l.how].text}</p>;
}
function Group(props) {
  var s = useState(false), x = props.x, list = s[0] ? x.items : x.items.slice(0, SHOW);
  return (
    <section style={{ borderTop: "1px solid #24282c", padding: "12px 0" }}>
      <h3 style={{ fontSize: 13, fontWeight: 600, color: "#9aa3aa", marginBottom: 6 }}>{x.title} <span className="g-num">{x.items.length}</span></h3>
      {list.map(function (i) { return <button key={i.node.id} type="button" onClick={function () { props.onPick(i.node.id); }} style={{ display: "flex", alignItems: "baseline", width: "100%", minHeight: 34, textAlign: "left", background: "none", border: 0, color: "#e4e8ea", padding: "5px 0", fontFamily: "inherit", fontSize: 13, lineHeight: 1.45, cursor: "pointer" }}>{dot(i.node.type)}<span>{i.node.name}{i.notes.length > 0 && <span style={{ color: "#9aa3aa" }}>: {i.notes.join("; ")}</span>}</span></button>; })}
      {list[0] && <Basis link={list[0].link} />}
      {x.items.length > SHOW && <button type="button" onClick={function () { s[1](!s[0]); }} style={{ background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, padding: "6px 0", cursor: "pointer" }}>{s[0] ? "Show fewer" : "Show all " + x.items.length}</button>}
    </section>
  );
}
// How this record has changed since GeoIndex began keeping dates. Nothing is shown for kinds that are not tracked.
function Past(props) {
  var s = useState(null), id = props.id;
  useEffect(function () { s[1](null); if (!/^(basin|project|work|round|licence|rig):/.test(id)) return undefined; var gone = false; fetch("/api/history?id=" + encodeURIComponent(id)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { if (!gone) s[1](j); }).catch(function () {}); return function () { gone = true; }; }, [id]);
  if (!s[0]) return null;
  return <div style={{ marginTop: 16 }}><h3 style={Object.assign({}, ST.h, { fontSize: 13 })}>How this record has changed</h3>{s[0].changes.length ? s[0].changes.slice(0, 12).map(function (c, i) { return <p key={i} style={{ fontSize: 13, color: "#c8ced2", lineHeight: 1.5, marginBottom: 3 }}><span className="g-num" style={{ color: "#9aa3aa" }}>{c.day} </span>{c.text}</p>; }) : <p style={{ fontSize: 13, color: "#9aa3aa" }}>No change since {s[0].since}, when dates began to be kept.</p>}</div>;
}
function Explore(props) {
  var g = props.g, id = g.nodes.has(props.item) ? props.item : null, n = id && g.nodes.get(id), groups = id ? O.around(g, id) : [], to = useState(null), chain = id && to[0] ? O.path(g, id, to[0]) : null, c = O.counts(g);
  useEffect(function () { to[1](null); }, [id]);
  if (!id) return (
    <div style={{ display: "grid", gap: 16 }}>
      <section style={ST.card}><h2 style={ST.h}>Find anything and see what it is joined to</h2><p style={Object.assign({}, ST.p, { marginBottom: 12 })}>Every basin, company, licence, field, project, rig and well in GeoIndex, and the links between them.</p><Pick g={g} label="Company, basin, project, country or well" onPick={props.onPick} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>{FIRST.filter(function (f) { return g.nodes.has(f); }).map(function (f) { return <button key={f} type="button" onClick={function () { props.onPick(f); }} style={Object.assign({}, BTN, { minHeight: 38 })}>{g.nodes.get(f).name}</button>; })}</div></section>
      <section style={ST.card}><h2 style={ST.h}>Companies with the most links</h2>{[...g.nodes.values()].filter(function (x) { return x.type === "company"; }).sort(function (a, b) { return O.degree(g, b.id) - O.degree(g, a.id); }).slice(0, 12).map(function (x) { return <button key={x.id} type="button" onClick={function () { props.onPick(x.id); }} style={{ display: "flex", justifyContent: "space-between", width: "100%", minHeight: 36, alignItems: "center", background: "none", border: 0, borderBottom: "1px solid #1c2023", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, cursor: "pointer" }}><span>{x.name}</span><span className="g-num" style={{ color: "#9aa3aa" }}>{O.degree(g, x.id)}</span></button>; })}</section>
      <section style={ST.card}><h2 style={ST.h}>What the model holds</h2><div style={{ display: "flex", flexWrap: "wrap", gap: "6px 18px" }}>{Object.keys(c).map(function (t) { return <span key={t} style={{ fontSize: 13, color: "#c8ced2" }}>{dot(t)}{O.TYPES[t].many} <b className="g-num">{c[t]}</b></span>; })}</div>
        <p style={Object.assign({}, ST.dim, { margin: "12px 0" })}>It is rebuilt from the site's own records each time this page opens, so it cannot fall behind them.</p>
        <button type="button" style={BTN} onClick={function () { var u = URL.createObjectURL(new Blob([JSON.stringify(O.toJson(g, new Date().toISOString().slice(0, 10)))], { type: "application/json" })), a = document.createElement("a"); a.href = u; a.download = "geoindex-ontology.json"; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }}>Download the model (JSON)</button></section>
    </div>
  );
  return (
    <div className="g-two" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={ST.card}>
        <button type="button" onClick={function () { props.onPick(null); }} style={{ background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, padding: "0 0 8px", cursor: "pointer" }}>Back to search</button>
        <div style={{ fontSize: 12, color: "#9aa3aa" }}>{dot(n.type)}{O.TYPES[n.type].one}</div>
        <h2 style={{ fontSize: 19, fontWeight: 700, color: "#f4f6f7", margin: "4px 0 10px", lineHeight: 1.35 }}>{n.name}</h2>
        {n.facts.map(function (f) { return <p key={f[0]} style={{ fontSize: 13, color: "#c8ced2", lineHeight: 1.5, marginBottom: 3 }}><span style={{ color: "#9aa3aa" }}>{f[0]}: </span>{f[1]}</p>; })}
        <p style={{ fontSize: 13, marginTop: 8, display: "flex", flexWrap: "wrap", gap: "4px 16px" }}>{n.open && <a href={n.open} style={{ color: "#34d399" }}>Open its page</a>}{n.source && n.source[1] && <a href={n.source[1]} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{cut(n.source[0], 60)}</a>}</p>
        <div style={{ marginTop: 8 }}><Picture node={n} groups={groups} onPick={props.onPick} /></div>
        <h3 style={Object.assign({}, ST.h, { fontSize: 14, marginTop: 10 })}>How is it connected to something else?</h3>
        <Pick g={g} label="Find a second company, basin or project" onPick={to[1]} />
        {to[0] && <div aria-live="polite" style={{ marginTop: 10, fontSize: 13, lineHeight: 1.6, color: "#e4e8ea" }}>{chain ? chain.map(function (s, i) { return <div key={s.node.id} style={{ paddingLeft: i ? 14 : 0, borderLeft: i ? "2px solid #2d3237" : 0 }}>{s.via && <span style={{ color: "#9aa3aa" }}>{O.RELS[s.via.rel][s.way === "out" ? 2 : 3]}: </span>}<button type="button" onClick={function () { props.onPick(s.node.id); }} style={{ background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, padding: "4px 0", cursor: "pointer", textAlign: "left" }}>{s.node.name}</button></div>; }) : "No chain of links joins them, other than being in the same country or the same type of basin."}</div>}
      <Past id={id} />
      </section>
      <section style={ST.card}><h2 style={ST.h}>Joined to</h2>{groups.map(function (x) { return <Group key={id + x.rel + x.way} x={x} onPick={props.onPick} />; })}</section>
    </div>
  );
}
function Together() {
  return (
    <section style={ST.card}>
      <h2 style={ST.h}>What goes with larger volumes still to find</h2>
      <p style={Object.assign({}, ST.p, { marginBottom: 14 })}>{S.basins} basins with a US Geological Survey range, compared with what the model knows about each. A bar to the right means more of it goes with more oil and gas. To the left, with less.</p>
      {S.correlations.map(function (c) { var w = Math.abs(c.r) * 50; return <div key={c.id} style={{ marginBottom: 12, opacity: c.holds ? 1 : 0.62 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: "#e4e8ea", marginBottom: 4 }}><span>{c.label}{c.set === "links" && <span style={{ color: "#9aa3aa" }}> (from links)</span>}</span><span className="g-num">{c.holds ? (c.r > 0 ? "+" : "−") + Math.abs(c.r).toFixed(2) : "could be chance"}</span></div><div style={{ position: "relative", height: 8, background: "#171a1d", borderRadius: 4 }}><div style={{ position: "absolute", top: 0, bottom: 0, left: c.r > 0 ? "50%" : 50 - w + "%", width: w + "%", background: c.holds ? (c.r > 0 ? "#34d399" : "#fb923c") : "#5b646b", borderRadius: 4 }} /></div></div>; })}
      <p style={Object.assign({}, ST.dim, { marginTop: 14 })}>Going together is not cause. Ports do not make oil: coasts have ports, and the coastal basins are the larger ones. Projects follow discoveries. Each result allows for {S.correlations.length} things having been tried at once.</p>
    </section>
  );
}
function Forecast(props) {
  var ids = S.forecasts.map(function (f) { return f.id; }), s = useState(ids[0]), f = S.forecasts.find(function (x) { return x.id === s[0]; }), nm = function (id) { return BASINS.find(function (b) { return b.id === id; }).name; }, n = function (x) { return x.toLocaleString("en-US"); }, rule = S.methods.find(function (m) { return m.id === "type"; }), used = S.methods.find(function (m) { return m.id === S.use; }), top = Math.max.apply(null, S.methods.map(function (m) { return m.error; }));
  return (
    <div className="g-two" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,420px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={ST.card}>
        <h2 style={ST.h}>Basins nobody has sized</h2>
        <p style={Object.assign({}, ST.p, { marginBottom: 12 })}>No one has published a range for these {S.forecasts.length} basins. This shows what the survey found in basins like them. It is a guess from similar places, not a measurement, and it is kept out of every total on this site.</p>
        <select aria-label="Basin" value={s[0]} onChange={function (e) { s[1](e.target.value); }} style={inp}>{ids.slice().sort(function (a, b) { return nm(a).localeCompare(nm(b)); }).map(function (id) { return <option key={id} value={id}>{nm(id)}</option>; })}</select>
        <div aria-live="polite" style={{ margin: "16px 0" }}><div className="g-num" style={{ fontSize: 24, fontWeight: 700, color: "#fbbf24" }}>{n(f.low)} to {n(f.high)}</div><p style={ST.p}>million barrels of oil and gas combined, as oil. Middle: {n(f.mid)}.</p></div>
        <p style={Object.assign({}, ST.dim, { marginBottom: 6 })}>When we hid basins that do have a range, one built this way held the published figure {Math.round(S.cover * 100)}% of the time. Basins the survey has not sized are often the less promising ones, so read these as on the high side.</p>
        <h3 style={Object.assign({}, ST.h, { fontSize: 14, marginTop: 14 })}>Most alike, among those with a range</h3>
        {f.alike.map(function (id) { return <button key={id} type="button" onClick={function () { props.onPick("basin:" + id); }} style={{ display: "block", background: "none", border: 0, color: "#60a5fa", fontFamily: "inherit", fontSize: 13, padding: "6px 0", cursor: "pointer" }}>{nm(id)}</button>; })}
      </section>
      <section style={ST.card}>
        <h2 style={ST.h}>Which method earns its place</h2>
        <p style={Object.assign({}, ST.p, { marginBottom: 14 })}>Each method guessed {S.basins} basins it had not seen, with every basin from the same study hidden too. Shorter is better.</p>
        {S.methods.map(function (m) { return <div key={m.id} style={{ marginBottom: 14 }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: "#e4e8ea", marginBottom: 4 }}><b style={{ fontWeight: m.id === S.use ? 700 : 400 }}>{m.label}{m.id === S.use ? " (in use)" : ""}</b><span className="g-num">{m.error.toFixed(2)}</span></div><div style={{ height: 8, borderRadius: 4, width: m.error / top * 100 + "%", background: m.id === S.use ? "#34d399" : "#3b4a55" }} /><p style={Object.assign({}, ST.dim, { marginTop: 4 })}>{m.beatsRule === null ? "The simple rule every other method has to beat" : "Beats the simple rule in " + Math.round(m.beatsRule * 100) + " of 100 re-draws"}. Half its guesses are within {m.factor.toFixed(1)} times.</p></div>; })}
        <p style={ST.dim}>A method takes over only when it beats the simple rule in {Math.round(S.need * 100)} of 100 re-draws. {used.id === rule.id ? "None does yet, so the simple rule is used. " : ""}The links do carry information: with the links shuffled between basins, only {S.shuffled.asGood} of {S.shuffled.runs} tries did as well as the real ones. More assessed basins would settle it.</p>
      </section>
    </div>
  );
}
var TABS = [["explore", "Explore"], ["together", "What goes together"], ["forecast", "Basins nobody has sized"]];
export default function Connections(props) {
  var t = useState("explore"), fl = useState(null);
  useEffect(function () { var dead = false; fetch("/flares.json").then(function (r) { return r.json(); }).then(function (j) { if (!dead) fl[1](j.sites); }).catch(function () {}); return function () { dead = true; }; }, []);
  var g = useMemo(function () { return O.build({ flares: fl[0] }); }, [fl[0]]), pick = function (id) { t[1]("explore"); props.onItem(id); };
  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>{TABS.map(function (x) { var on = t[0] === x[0]; return <button key={x[0]} type="button" aria-pressed={on} onClick={function () { t[1](x[0]); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 13, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (on ? "#34d399" : "#2d3237"), background: on ? "#34d399" : "#171a1d", color: on ? "#06281d" : "#c8ced2" }}>{x[1]}</button>; })}</div>
      {t[0] !== "explore" && <div style={{ background: "#0f1113", border: "1px solid #24282c", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 12, color: "#c8ced2", lineHeight: 1.5, marginBottom: 14 }}>Experimental and not reviewed by an engineer. Do not use for investment decisions.</div>}
      {t[0] === "explore" ? <Explore g={g} item={props.item} onPick={pick} /> : t[0] === "together" ? <Together /> : <Forecast onPick={pick} />}
    </div>
  );
}
