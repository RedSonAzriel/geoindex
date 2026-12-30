import { useState, useEffect, useMemo, useRef } from "react";
import { AGENTS, factsFor } from "../data/specialists";
import { PARTS, EQUAL, screen } from "../data/ventures";
import { safeHref } from "./safeUrl";
import { saveCsv } from "./csv";

var card = { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 18, minWidth: 0 }, h = { fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 8 }, dim = { fontSize: 12, color: "#9aa3aa", lineHeight: 1.6 };
var btn = { background: "#171a1d", border: "1px solid #2d3237", color: "#c8ced2", borderRadius: 8, padding: "9px 14px", fontSize: 13, fontFamily: "inherit", cursor: "pointer" };

function Fact(props) {
  var f = props.f, href = f.url && safeHref(f.url);
  return <li id={"fact-" + f.n} style={{ display: "grid", gridTemplateColumns: "28px minmax(0,1fr)", gap: 4, padding: "10px 0", borderTop: "1px solid #24282c" }}><b style={{ color: props.on ? "#34d399" : "#9aa3aa", fontSize: 12 }}>{f.n}</b><div style={{ fontSize: 13, color: "#c8ced2", lineHeight: 1.55 }}>{f.text}<div style={{ fontSize: 11, color: "#9aa3aa", marginTop: 3 }}>{href ? <a href={href} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{f.source}</a> : f.source}</div></div></li>;
}
// Plain paragraphs with [3] turned into links to the facts. The model's text is never put in as HTML.
function Prose(props) {
  return props.text.split(/\n+/).filter(Boolean).map(function (line, i) { return <p key={i} style={{ fontSize: 14, color: "#e4e8ea", lineHeight: 1.65, marginBottom: 10 }}>{line.replace(/\*\*|^#+\s*/g, "").split(/(\[[\d, ]+\])/).map(function (s, k) { return /^\[[\d, ]+\]$/.test(s) ? <span key={k}>{s.slice(1, -1).split(",").map(function (n) { return <a key={n} href={"#fact-" + n.trim()} onClick={function (e) { e.preventDefault(); var el = document.getElementById("fact-" + n.trim()); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); }} aria-label={"Fact " + n.trim()} style={{ color: "#34d399", fontSize: 11, textDecoration: "none", verticalAlign: "super", marginLeft: 2 }}>{n.trim()}</a>; })}</span> : s; })}</p>; });
}

function Venture(props) {
  var ws = useState(EQUAL), all = useState(false), rows = useMemo(function () { return screen(props.basins, ws[0]); }, [props.basins, ws[0]]), shown = all[0] ? rows : rows.slice(0, 12), CL = ["#34d399", "#60a5fa", "#fbbf24", "#a78bfa", "#fb923c"];
  var total = PARTS.reduce(function (s, p) { return s + ws[0][p[0]]; }, 0);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,300px),1fr))", gap: 16, alignItems: "start" }}>
      <section style={card}>
        <h2 style={h}>What matters to you</h2>
        {PARTS.map(function (p, i) { return <label key={p[0]} style={{ display: "block", marginBottom: 14, fontSize: 13, color: "#c8ced2" }}><span style={{ display: "inline-block", width: 9, height: 9, borderRadius: 2, background: CL[i], marginRight: 7 }} />{p[1]}: <b>{["does not count", "a little", "some", "a lot", "most"][ws[0][p[0]]]}</b><input type="range" min="0" max="4" value={ws[0][p[0]]} onChange={function (e) { ws[1](Object.assign({}, ws[0], { [p[0]]: +e.target.value })); }} style={{ width: "100%", display: "block", margin: "4px 0" }} /><span style={dim}>{p[2]}</span></label>; })}
        <button type="button" style={btn} onClick={function () { ws[1](EQUAL); }}>Reset</button>
      </section>
      <section style={Object.assign({}, card, { gridColumn: "span 1" })}>
        <h2 style={h}>Basins to look at first</h2>
        <p style={Object.assign({}, dim, { marginBottom: 12 })}>This ranks what is already known. It does not predict a discovery, and it leaves out security, politics, contract terms and who holds the land.</p>
        {total === 0 ? <p style={{ color: "#fbbf24", fontSize: 13 }}>Give at least one thing some weight.</p> : <>{shown.map(function (r, i) { return <div key={r.b.id} style={{ borderTop: "1px solid #24282c", padding: "10px 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}><button type="button" onClick={function () { props.onBasin(r.b.id); }} style={{ background: "none", border: 0, padding: 0, color: "#e4e8ea", fontSize: 13, fontWeight: 600, fontFamily: "inherit", textAlign: "left", cursor: "pointer" }}>{i + 1}. {r.b.name} <span style={{ color: "#9aa3aa", fontWeight: 400 }}>{r.b.country}</span></button><b style={{ color: "#f4f6f7", fontSize: 14 }}>{r.score}</b></div>
          <div style={{ display: "flex", height: 6, borderRadius: 3, overflow: "hidden", background: "#1c2023", margin: "6px 0" }}>{PARTS.map(function (p, k) { return <span key={p[0]} style={{ width: r.parts[p[0]] * ws[0][p[0]] / total * 100 + "%", background: CL[k] }} />; })}</div>
          <div style={dim}>{r.why.join(". ")}.</div></div>; })}
          <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}><button type="button" style={btn} onClick={function () { all[1](!all[0]); }}>{all[0] ? "Show the first 12" : "Show all " + rows.length}</button><button type="button" style={btn} onClick={function () { saveCsv("geoindex-venture-screen.csv", ["Rank", "Basin", "Country", "Score"].concat(PARTS.map(function (p) { return p[1] + " (0 to 1)"; }), ["Why"]), rows.map(function (r, i) { return [i + 1, r.b.name, r.b.country, r.score].concat(PARTS.map(function (p) { return +r.parts[p[0]].toFixed(2); }), [r.why.join(". ")]); })); }}>Export CSV</button></div></>}
      </section>
    </div>
  );
}

export default function Ask(props) {
  var ts = useState("ask"), as = useState("ventures"), qs = useState(""), rs = useState(null), bs = useState(false), on = useState(null), xs = useState({}), turn = useRef(0), a = AGENTS.find(function (x) { return x.id === as[0]; });
  useEffect(function () {
    var dead = false; fetch("/api/ask").then(function (r) { return r.json(); }).then(function (j) { if (!dead) on[1](!!j.on); }).catch(function () { if (!dead) on[1](false); });
    Promise.all(["/flares.json", "/dams.json"].map(function (u) { return fetch(u).then(function (r) { return r.json(); }).then(function (j) { return j.sites; }).catch(function () { return null; }); })).then(function (m) { if (!dead) xs[1]({ flares: m[0], dams: m[1] }); });
    return function () { dead = true; turn.current++; };
  }, []);
  function ask(text, id) {
    var q = text.trim(), who = id || as[0]; if (q.length < 5 || bs[0]) return;
    var local = factsFor(q, who, props.basins, xs[0]); rs[1]({ q: q, facts: local.facts }); if (!on[0]) return;
    bs[1](true); var mine = ++turn.current, stop = Date.now() + 200000;
    var read = function (x) { return x.json().then(function (j) { if (!x.ok) throw new Error(j.error); return j; }); };
    var look = function (key) { return new Promise(function (ok) { setTimeout(ok, 2000); }).then(function () { if (mine !== turn.current) return null; if (Date.now() > stop) throw new Error("The answer took too long. Try again in a minute."); return fetch("/api/ask/" + key).then(read).then(function (j) { return j.state === "done" ? j : look(key); }); }); };
    fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q, agent: who }) }).then(read).then(function (j) { return look(j.id); })
      .then(function (j) { if (j) rs[1](Object.assign({ q: q }, j)); }).catch(function (e) { if (mine === turn.current) rs[1]({ q: q, facts: local.facts, error: e.message || "The answer did not come back." }); }).finally(function () { if (mine === turn.current) bs[1](false); });
  }
  var r = rs[0], tab = function (id, t) { var o = ts[0] === id; return <button key={id} type="button" aria-pressed={o} onClick={function () { ts[1](id); }} style={{ minHeight: 38, padding: "0 14px", borderRadius: 999, fontSize: 12, fontWeight: 600, fontFamily: "inherit", cursor: "pointer", border: "1px solid " + (o ? "#34d399" : "#2d3237"), background: o ? "#34d39920" : "#0f1113", color: o ? "#34d399" : "#9aa3aa" }}>{t}</button>; };
  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>{tab("ask", "Ask a specialist")}{tab("rank", "New venture screen")}</div>
      {ts[0] === "rank" ? <Venture basins={props.basins} onBasin={props.onBasin} /> : <>
        <div role="group" aria-label="Specialists" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,210px),1fr))", gap: 10, marginBottom: 14 }}>
          {AGENTS.map(function (x) { var o = x.id === as[0]; return <button key={x.id} type="button" aria-pressed={o} onClick={function () { as[1](x.id); rs[1](null); }} style={{ textAlign: "left", background: o ? "#1c2023" : "#0f1113", border: "1px solid " + (o ? "#34d399" : "#24282c"), borderRadius: 10, padding: "11px 13px", cursor: "pointer", fontFamily: "inherit" }}><b style={{ display: "block", fontSize: 13, color: o ? "#34d399" : "#e4e8ea" }}>{x.name}</b><span style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.45 }}>{x.does}</span></button>; })}
        </div>
        <section style={card}>
          <form onSubmit={function (e) { e.preventDefault(); ask(qs[0]); }} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input aria-label={"Question for " + a.name} value={qs[0]} maxLength={500} onChange={function (e) { qs[1](e.target.value); }} placeholder={"Ask about a country, basin or project"} style={{ flex: "1 1 260px", minWidth: 0, background: "#08090a", border: "1px solid #2d3237", color: "#e4e8ea", borderRadius: 8, padding: "11px 13px", fontSize: 14, fontFamily: "inherit" }} />
            <button type="submit" disabled={bs[0] || qs[0].trim().length < 5} style={Object.assign({}, btn, { background: "#34d399", borderColor: "#34d399", color: "#06281d", fontWeight: 700, opacity: bs[0] || qs[0].trim().length < 5 ? 0.5 : 1 })}>{bs[0] ? "Working" : on[0] ? "Ask" : "Find the facts"}</button>
          </form>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>{a.ask.map(function (q) { return <button key={q} type="button" onClick={function () { qs[1](q); ask(q); }} style={Object.assign({}, btn, { fontSize: 12, padding: "6px 10px", textAlign: "left" })}>{q}</button>; })}</div>
          <p style={Object.assign({}, dim, { marginTop: 12 })}>{on[0] ? "An AI model that we run ourselves writes the answer from the numbered facts below it. Your question is not sent to any AI company, and we do not keep it. The answer can be wrong, so check the facts." : on[0] === false ? "Written answers are off right now. This still finds what GeoIndex holds on your question, with sources." : ""}</p>
        </section>
        {r && <section style={Object.assign({}, card, { marginTop: 14 })} aria-live="polite">
          <h2 style={h}>{r.q}</h2>
          {bs[0] && <p style={dim}>Reading {r.facts.length} facts and writing the answer. This can take a minute or two.</p>}
          {r.error && <p role="alert" style={{ color: "#fbbf24", fontSize: 13, marginBottom: 10 }}>{r.error}</p>}
          {r.main && <><Prose text={r.main} />{r.general && <div style={{ borderLeft: "3px solid #fbbf24", paddingLeft: 12, margin: "14px 0" }}><b style={{ fontSize: 12, color: "#fbbf24" }}>General practice, not from GeoIndex</b><Prose text={r.general} /></div>}</>}
          {r.facts.length ? <><h3 style={Object.assign({}, h, { fontSize: 13, margin: "14px 0 4px" })}>What GeoIndex holds</h3><ol style={{ listStyle: "none", padding: 0, margin: 0 }}>{r.facts.map(function (f) { return <Fact key={f.n} f={f} on={r.cited && r.cited.indexOf(f.n) >= 0} />; })}</ol></>
            : <p style={{ fontSize: 14, color: "#c8ced2", lineHeight: 1.6 }}>GeoIndex holds no facts on this. {on[0] ? "Any answer above is general practice." : "Name a country, basin or project, or ask which or where."}</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>{a.tools.map(function (t) { return <button key={t} type="button" style={Object.assign({}, btn, { fontSize: 12 })} onClick={function () { props.onNav(t); }}>Open {props.name(t)}</button>; })}</div>
        </section>}
      </>}
    </div>
  );
}
