import { useState, useEffect } from "react";
import { useBasins } from "../data/useBasins";
import { estOf, cases, num } from "../data/estimates";
import { readinessScore } from "../data/infrastructure";
import { sortedRounds, STATUS, fmtDay, daysTo } from "../data/rounds";
import { useFieldSignals } from "./Signals";
import { basinPath, briefPath } from "../route";
import { safeHref } from "./safeUrl";
import CopyLink from "./CopyLink";
import "../brief.css";
import { PRODUCTION } from "../data/production";

// One printed page per basin. Lists are capped so the longest basin still fits A4 and US Letter; if you add a
// section, print the longest briefs again before shipping.
var MAX_ROUNDS = 3;
var MAX_NEWS = 4;

// Plain longitude/latitude map of the USGS provinces: enough to show where the basin sits.
// Takes one basin, or a list for a report.
export function Locator(props) {
  var st = useState([]);
  var all = props.basins || [props.basin], b = all[0], provs = all.map(function (x) { return x.prov; });
  useEffect(function () {
    var dead = false;
    fetch("/provinces.geojson").then(function (r) { return r.json(); })
      .then(function (g) { if (!dead) st[1](g.features); }).catch(function () {});
    return function () { dead = true; };
  }, []);
  function d(geom) {
    var polys = geom.type === "Polygon" ? [geom.coordinates] : geom.coordinates;
    return polys.map(function (poly) {
      return poly.map(function (ring) { return "M" + ring.map(function (c) { return c[0].toFixed(1) + " " + (-c[1]).toFixed(1); }).join("L") + "Z"; }).join("");
    }).join("");
  }
  return (
    <svg className="b-map" viewBox="-26 -39 84 76" role="img" aria-label={"Location of " + all.map(function (x) { return x.name; }).join(", ")}>
      {st[0].map(function (f) {
        var on = provs.indexOf(f.properties.code) >= 0;
        return <path key={f.properties.code} d={d(f.geometry)} fill={on ? "#0f766e" : "#e5e9ee"} fillOpacity={on ? 0.75 : 1} stroke="#b6c0cb" strokeWidth="0.25" />;
      })}
      {all.map(function (x) { return <circle key={x.id} cx={x.lng} cy={-x.lat} r={all.length > 1 ? 1.3 : 1.7} fill="#b91c1c" stroke="#fff" strokeWidth="0.6" />; })}
    </svg>
  );
}

function Volume(props) {
  var v = props.v;
  if (v.p50 === null) return <tr><th scope="row">{props.label}</th><td colSpan="4" className="b-dim">No published estimate</td></tr>;
  var at = function (x) { return (v.p10 ? (x / v.p10) * 100 : 0) + "%"; };
  if (v.p90 === null || v.p10 === null) return <tr><th scope="row">{props.label}<small>{props.unit}</small></th><td>{num(null)}</td><td><b>{num(v.p50)}</b></td><td>{num(null)}</td><td className="b-dim">Single figure, no range</td></tr>;
  return (
    <tr>
      <th scope="row">{props.label}<small>{props.unit}</small></th>
      <td>{num(v.p90)}</td><td><b>{num(v.p50)}</b></td><td>{num(v.p10)}</td>
      <td className="b-range"><span className="b-track"><span className="b-span" style={{ left: at(v.p90) }} /><span className="b-mid" style={{ left: at(v.p50) }} /></span></td>
    </tr>
  );
}

function newsFor(b, items) {
  var own = items.filter(function (n) { return n.basin && b.name.indexOf(n.basin) === 0; });
  if (own.length) return { title: "Recent news", rows: own.slice(0, MAX_NEWS) };
  return { title: "Recent news: " + b.country, rows: items.filter(function (n) { return n.country === b.country; }).slice(0, MAX_NEWS) };
}

export function todayIso() {
  var now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(function (n) { return String(n).padStart(2, "0"); }).join("-");
}

// The printed page itself, used by the one-page brief and by every basin page of a report.
export function BasinSheet(props) {
  var b = props.basin, sig = props.sig, day = todayIso();
  var est = estOf(b);
  var c = cases(b);
  var ready = readinessScore(b.lat, b.lng);
  var rounds = sortedRounds().filter(function (r) { return r.basins.indexOf(b.id) >= 0 && r.status !== "past"; });
  var news = newsFor(b, sig.items);
  var facts = [["Area", num(b.area_km2) + " km²"], ["Depth", num(b.depth_m[0]) + " to " + num(b.depth_m[1]) + " m"], ["Wells drilled", num(b.wells_drilled)], ["First discovery", b.discovery_year || "—"]];

  return (
    <article className="b-sheet">
      <header className="b-head">
        <div>
          <div className="b-kicker">GeoIndex basin brief</div>
          <h1>{b.name}</h1>
          <div className="b-sub">{[b.country].concat(b.also || []).join(", ")}</div>
        </div>
        <div className="b-meta"><b>{b.status}</b><br />{b.type} basin<br />{fmtDay(day)}</div>
      </header>

      <div className="b-top">
        <div>
          <dl className="b-facts">{facts.map(function (f) { return <div key={f[0]}><dt>{f[0]}</dt><dd>{f[1]}</dd></div>; })}</dl>
          <p className="b-notes">{b.notes}</p>
          {b.status === "Production" && PRODUCTION[b.id] && <p className="b-notes"><b>Producing now ({PRODUCTION[b.id].kind.toLowerCase()}).</b> {PRODUCTION[b.id].text} <span className="b-dim">As of {PRODUCTION[b.id].asOf}. <a href={PRODUCTION[b.id].url}>{PRODUCTION[b.id].source}</a></span></p>}
        </div>
        <Locator basin={b} />
      </div>

      <section>
        <h2>Resources <span className={"b-tag b-" + b.est}>{est.label}</span></h2>
        {b.est !== "none" && (
          <table>
            <thead><tr><th /><th>Low ({c[0]})</th><th>Mid ({c[1]})</th><th>High ({c[2]})</th><th className="b-range">Range</th></tr></thead>
            <tbody>
              <Volume label="Oil" unit="MMBO" v={b.estimated_oil_mmbo} />
              <Volume label={b.est === "in_place" ? "Gas in place" : "Gas"} unit="Tcf" v={b.estimated_gas_tcf} />
            </tbody>
          </table>
        )}
        <p className="b-dim">{est.text}</p>
      </section>

      <div className="b-two">
        <section>
          <h2>Geology</h2>
          <h3>Key formations</h3><p>{b.formations.join("; ")}</p>
          <h3>Play types</h3><p>{b.plays.join("; ")}</p>
        </section>
        <section>
          <h2>Nearest infrastructure <span className="b-score">Readiness {ready.score}/100</span></h2>
          <ul className="b-rows">{ready.parts.map(function (p) { return <li key={p.key}><span><i>{p.label}</i> {p.name}</span><b>{num(p.dist)} km</b></li>; })}</ul>
          {ready.parts.filter(function (p) { return p.planned; }).map(function (p) { return <p key={p.key} className="b-dim">Not counted: {p.planned.name}, {p.planned.status}</p>; })}
        </section>
      </div>

      <section>
        <h2>Licensing in this region</h2>
        {rounds.length === 0 && <p className="b-dim">No current round confirmed. Check with the regulator.</p>}
        <ul className="b-rows">
          {rounds.slice(0, MAX_ROUNDS).map(function (r) {
            return (
              <li key={r.id}>
                <span><b>{r.name}</b> ({r.agency}). {STATUS[r.status].label}. <span className="b-dim">{r.proof === "official" ? "Regulator" : "Press"} source, checked {fmtDay(r.checked)}.</span></span>
                <b>{r.next ? r.next.label + " " + fmtDay(r.next.date) + (daysTo(r.next.date) === 0 ? " (today)" : "") : r.when || ""}</b>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2>{news.title}</h2>
        {!sig.ready && <p className="b-dim">News is loading.</p>}
        {sig.ready && news.rows.length === 0 && <p className="b-dim">No matching stories in the last {sig.windowDays} days.</p>}
        <ul className="b-news">{news.rows.map(function (n) { return <li key={n.id}><a href={safeHref(n.url)} target="_blank" rel="noopener noreferrer">{n.title}</a> <span className="b-dim">{n.source}, {fmtDay(n.date)}</span></li>; })}</ul>
      </section>

      <footer>
        <p><b>Resource source:</b> {b.source_url ? <a href={safeHref(b.source_url)}>{b.source}</a> : b.source}. <b>Map:</b> USGS OFR 97-470A geologic provinces, this basin's province shaded; the dot is an approximate basin centre.</p>
        <p>Screening summary only, not a site assessment or investment advice. Infrastructure distances are straight lines from the basin centre to approximate positions. Unfinished routes count half towards readiness, planned ones not at all. Confirm licensing dates with the regulator.</p>
        <p className="b-link">{window.location.host + briefPath(b.id)}</p>
      </footer>
    </article>
  );
}

export default function Brief(props) {
  var basins = useBasins();
  var sig = useFieldSignals();
  var b = basins.filter(function (x) { return x.id === props.id; })[0];
  var day = todayIso();
  // Browsers use the page title as the file name when saving to PDF.
  useEffect(function () { document.title = b ? b.name + " - GeoIndex brief " + day : "Brief not found - GeoIndex"; }, [b && b.name]);

  if (!b) return <div className="b-page"><div className="b-sheet"><h1>Brief not found</h1><p>There is no basin with this address. <a href="/library">Open the Data Library</a> to find it.</p></div></div>;

  return (
    <div className="b-page">
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      <div className="b-bar">
        <button type="button" className="b-main" onClick={function () { window.print(); }}>Save as PDF</button>
        <CopyLink path={briefPath(b.id)} />
        <a href={basinPath(b.id)}>Open on the map</a>
      </div>
      <BasinSheet basin={b} sig={sig} />
    </div>
  );
}
