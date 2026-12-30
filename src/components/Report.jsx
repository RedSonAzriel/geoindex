import { useState, useEffect } from "react";
import { useBasins } from "../data/useBasins";
import { cases, num } from "../data/estimates";
import { STATUS, fmtDay } from "../data/rounds";
import { LEADS_CHECKED, STAGE, startText, wellsText } from "../data/leads";
import { flareSummary } from "../data/flares";
import { PROJECTS_CHECKED } from "../data/projects";
import { buildReport, readReport, reportPath } from "../data/report";
import { useFieldSignals } from "./Signals";
import { BasinSheet, Locator, todayIso } from "./Brief";
import { safeHref } from "./safeUrl";
import CopyLink from "./CopyLink";
import "../brief.css";

// What the reader typed and their logo stay in this browser: they are never sent anywhere or put in the link.
var KEY = "geoindex.report";
function saved() { try { return JSON.parse(window.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }

function Links(props) {
  return <>{props.list.map(function (s, i) { return <span key={s[1]}>{i ? "; " : ""}<a href={safeHref(s[1])}>{s[0]}</a></span>; })}</>;
}

function size(p) { return p.output ? (p.kind === "lng" ? p.output + " million t of LNG a year" : num(p.output) + " barrels a day") : "Not published"; }

export default function Report() {
  var basins = useBasins();
  var sig = useFieldSignals();
  var what = readReport(window.location.search);
  var r = buildReport(basins, what);
  var day = todayIso();
  var st = useState(saved), own = st[0];
  var ps = useState(true), pages = ps[0];
  var fs = useState(null);
  useEffect(function () { if (!what.country) return undefined; var dead = false; fetch("/flares.json").then(function (x) { return x.json(); }).then(function (j) { if (!dead) fs[1](flareSummary(j.sites, what.country)); }).catch(function () {}); return function () { dead = true; }; }, []);
  var fl = fs[0];
  function set(k, v) { var o = Object.assign({}, own); o[k] = v; st[1](o); try { window.localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* logo too big or storage off: it still prints */ } }
  function logo(e) {
    var f = e.target.files[0];
    if (!f) return set("logo", "");
    var rd = new FileReader();
    rd.onload = function () { set("logo", rd.result); };
    rd.readAsDataURL(f);
  }
  useEffect(function () { document.title = r ? r.title + " - GeoIndex report " + day : "Report not found - GeoIndex"; }, [r && r.title]);

  if (!r) return <div className="b-page"><div className="b-sheet"><h1>Report not found</h1><p>No basin matches this address. <a href="/reports">Choose a country or basins</a>.</p></div></div>;
  var news = what.country ? sig.items.filter(function (n) { return n.country === what.country; }).slice(0, 8) : [];

  return (
    <div className="b-page">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      <div className="b-bar">
        <button type="button" className="b-main" onClick={function () { window.print(); }}>Save as PDF</button>
        <CopyLink path={reportPath(what)} />
        <a href="/reports">Choose another</a>
      </div>
      <div className="b-bar b-own">
        <label>Prepared for <input value={own.client || ""} maxLength={80} onChange={function (e) { set("client", e.target.value); }} placeholder="Client name" /></label>
        <label>Prepared by <input value={own.by || ""} maxLength={80} onChange={function (e) { set("by", e.target.value); }} placeholder="Your company" /></label>
        <label>Logo <input type="file" accept="image/png,image/jpeg,image/svg+xml" onChange={logo} /></label>
        {own.logo ? <button type="button" onClick={function () { set("logo", ""); }}>Remove logo</button> : null}
        <label className="b-check"><input type="checkbox" checked={pages} onChange={function (e) { ps[1](e.target.checked); }} /> Add a page for each basin</label>
        <span className="b-dim">Names and logo stay in this browser.</span>
      </div>

      <article className="b-sheet">
        <header className="b-head">
          <div>
            <div className="b-kicker">{r.subtitle}</div>
            <h1>{r.title}</h1>
            <div className="b-sub">{r.names ? r.names.join(", ") : "Every basin that lies in or reaches into " + r.country}</div>
          </div>
          <div className="b-meta">
            {own.logo ? <img className="b-logo" src={own.logo} alt="" /> : null}
            {fmtDay(day)}{own.client ? <><br />Prepared for <b>{own.client}</b></> : null}{own.by ? <><br />Prepared by <b>{own.by}</b></> : null}
          </div>
        </header>

        <div className="b-top">
          <section>
            <h2>At a glance</h2>
            <ul className="b-points">{r.points.map(function (p) { return <li key={p}>{p}</li>; })}</ul>
          </section>
          <Locator basins={r.basins} />
        </div>

        <section className="b-long">
          <h2>Basins</h2>
          <table className="b-list">
            <thead><tr><th>Basin</th><th>Stage</th><th>Oil, mid case (MMbbl)</th><th>Gas, mid case (Tcf)</th><th>What the figure is</th><th>Readiness</th></tr></thead>
            <tbody>{r.rows.map(function (x) {
              return <tr key={x.b.id}><th scope="row">{x.b.name}</th><td>{x.b.status}</td><td className="b-n">{num(x.b.estimated_oil_mmbo.p50)}</td><td className="b-n">{num(x.b.estimated_gas_tcf.p50)}</td><td>{x.est.label}{x.b.est === "none" ? "" : ", " + cases(x.b)[1]}</td><td className="b-n">{x.ready}/100</td></tr>;
            })}</tbody>
          </table>
          <p className="b-dim">A dash means no published figure, not zero. Figures of different kinds must not be added together. Readiness runs from 0 to 100 by straight-line distance to a port, pipeline, power line, road and airport; the weights are GeoIndex's own.</p>
        </section>

        <section className="b-long">
          <h2>Projects</h2>
          {r.projects.length === 0 ? <p className="b-dim">None of the 11 major projects GeoIndex follows is here. Smaller projects are not covered.</p> :
            <table className="b-list">
              <thead><tr><th>Project</th><th>Stage</th><th>First output</th><th>Size at full output</th><th>Cost ($ billion)</th></tr></thead>
              <tbody>{r.projects.map(function (p) {
                return [<tr key={p.id}><th scope="row">{p.name}</th><td>{p.stage}</td><td>{p.start || "Not published"}</td><td>{size(p)}</td><td className="b-n">{p.capex || "Not published"}</td></tr>,
                  <tr key={p.id + "n"} className="b-note"><td colSpan="5">{p.note} <span className="b-dim">Sources: <Links list={p.sources} />.</span></td></tr>];
              })}</tbody>
            </table>}
          {r.projects.length > 0 && <p className="b-dim">Checked {fmtDay(PROJECTS_CHECKED)}. Costs and dates are the companies' or governments' own, as reported.</p>}
        </section>

        {r.leads.length > 0 && <section className="b-long">
          <h2>Drilling and service work</h2>
          <table className="b-list">
            <thead><tr><th>Work</th><th>Operator</th><th>Stage</th><th>Start</th><th>Wells</th><th>Already awarded</th></tr></thead>
            <tbody>{r.leads.map(function (l) { return <tr key={l.id}><th scope="row">{l.name}</th><td>{l.operator}</td><td>{STAGE[l.stage].label}</td><td>{startText(l.start)}</td><td>{wellsText(l)}</td><td>{l.won.length ? l.won.map(function (w) { return w[0] + " (" + w[1] + ")"; }).join("; ") : "None found"}</td></tr>; })}</tbody>
          </table>
          <p className="b-dim">Checked {fmtDay(LEADS_CHECKED)} from public announcements, so some awards may be missing. Sources are listed at {window.location.host}/leads.</p>
        </section>}

        {fl && fl.count > 0 && <section className="b-long">
          <h2>Gas flaring on land</h2>
          <p>NASA satellites saw {fl.count} {fl.count === 1 ? "flare" : "flares"} beside mapped oil and gas sites in 2025. {fl.nearLine} {fl.nearLine === 1 ? "is" : "are"} within 10 km of a power line. Offshore flares are not included{fl.cloudy ? ", and cloud hides many nights here" : ""}. The strongest:</p>
          <table className="b-list">
            <thead><tr><th>Position</th><th>Average heat (MW)</th><th>Nights seen</th><th>Power line</th><th>Nearest town of 50,000+</th></tr></thead>
            <tbody>{fl.top.map(function (s) { return <tr key={s.id}><th scope="row">{s.lat.toFixed(2)}, {s.lng.toFixed(2)}{s.name ? " (" + s.name + ")" : ""}</th><td>{s.mw25}</td><td>{s.n25}</td><td>{s.line < 1 ? "Under 1 km" : Math.round(s.line) + " km"}</td><td>{s.town}, {s.townKm} km</td></tr>; })}</tbody>
          </table>
          <p className="b-dim">Heat is not a gas volume. Sources: NASA FIRMS; OpenStreetMap contributors through Overture Maps; GeoNames.</p>
        </section>}

        {r.terms.length > 0 && <section className="b-long">
          <h2>Contract terms</h2>
          <ul className="b-points">{r.terms.map(function (t) { return <li key={t.project.id}><b>{t.project.name}.</b> {t.terms.label} ({t.match.toLowerCase()}). Costs can be repaid from up to {Math.round(t.terms.costLimit * 100)}% of a year's income. {t.terms.note} <span className="b-dim">Sources: <Links list={t.terms.sources} />.</span></li>; })}</ul>
        </section>}

        <section className="b-long">
          <h2>Licensing</h2>
          {r.rounds.length === 0 ? <p className="b-dim">No current round was found. Check with the regulator.</p> :
            <ul className="b-points">{r.rounds.map(function (x) {
              return <li key={x.id}><b>{x.name}</b> ({x.agency}). {STATUS[x.status].label}{x.next ? ": " + x.next.label.toLowerCase() + " " + fmtDay(x.next.date) : x.when ? ": " + x.when : ""}. {x.offer}{x.terms.length ? " Terms: " + x.terms.join("; ") + "." : ""} <span className="b-dim">Checked {fmtDay(x.checked)}. Source: <a href={safeHref(x.sources[0].url)}>{x.sources[0].label}</a>.</span></li>;
            })}</ul>}
        </section>

        {what.country && <section>
          <h2>Recent news</h2>
          {!sig.ready ? <p className="b-dim">News is loading.</p> : news.length === 0 ? <p className="b-dim">No matching stories in the last {sig.windowDays} days.</p> :
            <ul className="b-news">{news.map(function (n) { return <li key={n.id}><a href={safeHref(n.url)} target="_blank" rel="noopener noreferrer">{n.title}</a> <span className="b-dim">{n.source}, {fmtDay(n.date)}</span></li>; })}</ul>}
        </section>}

        <footer>
          <p>Screening summary from public sources, not a site assessment, a reserves estimate or investment advice. No GeoIndex forecast is used in this report. Confirm licensing dates with the regulator. Map: USGS OFR 97-470A geologic provinces; dots are approximate basin centres.</p>
          <p className="b-link">{window.location.host + reportPath(what)}</p>
        </footer>
      </article>

      {pages && r.basins.map(function (b) { return <BasinSheet key={b.id} basin={b} sig={sig} />; })}
    </div>
  );
}
