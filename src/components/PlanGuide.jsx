import { useState, useMemo } from "react";
import { PLAN_TYPES, CONDITIONS, SOURCES, APPROVALS, LOKICHAR_CONFLICTS, NOTICE, NEVER_NOTICE, CHANGES_NOTICE, SECTIONS, sectionsFor, sectionById, known, inputCounts } from "../data/planGuide";
import { safeHref } from "./safeUrl";

var ST = {
  banner: { background: "#0c1322", border: "1px solid #1a2338", borderLeft: "3px solid #fbbf24", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#cbd5e1", lineHeight: 1.5 },
  card: { background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 16, minWidth: 0 },
  label: { fontSize: 12, fontWeight: 600, color: "#94a3b8", margin: "14px 0 5px" },
  text: { fontSize: 13, color: "#cbd5e1", lineHeight: 1.55, overflowWrap: "anywhere" },
  small: { fontSize: 12, color: "#94a3b8", lineHeight: 1.5, overflowWrap: "anywhere" },
  link: { color: "#60a5fa", fontSize: 12 },
  btn: { background: "#111b2e", border: "1px solid #1e2d45", color: "#cbd5e1", padding: "8px 14px", borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", minHeight: 40 },
  sel: { width: "100%", background: "#080e1a", border: "1px solid #1e2d45", borderRadius: 8, padding: "9px 10px", color: "#e2e8f0", fontSize: 13, fontFamily: "inherit", minHeight: 40 },
  h2: { fontSize: 16, fontWeight: 700, color: "#f1f5f9", margin: "26px 0 6px" }
};

var TAGS = {
  held: { label: "Basin-level data", color: "#34d399" },
  gap: { label: "Missing for this basin", color: "#f87171" },
  user: { label: "You supply", color: "#fbbf24" },
  engineer: { label: "Qualified engineer", color: "#60a5fa" }
};

function Pill(props) {
  return <span style={{ fontSize: 11, fontWeight: 600, padding: "3px 8px", borderRadius: 6, whiteSpace: "nowrap", color: props.color, background: props.color + "15", border: "1px solid " + props.color + "35" }}>{props.children}</span>;
}

function Choice(props) {
  return (
    <label style={{ display: "block", minWidth: 0, gridColumn: props.wide ? "1 / -1" : "auto" }}>
      <span style={{ display: "block", fontSize: 12, color: "#94a3b8", marginBottom: 4 }}>{props.label}</span>
      <select value={props.value} onChange={function (e) { props.onChange(e.target.value); }} style={ST.sel}>{props.children}</select>
    </label>
  );
}

function SourceList(props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {props.sources.map(function (x) {
        var s = SOURCES[x.id];
        return <span key={x.id + x.at} style={ST.small}><a href={safeHref(s.url)} target="_blank" rel="noopener noreferrer" style={ST.link}>{s.title}</a>: {x.at}</span>;
      })}
    </div>
  );
}

function InputRow(props) {
  var i = props.input;
  var value = known(i, props.basin);
  var tag = TAGS[i.tag === "have" ? (value ? "held" : "gap") : i.tag];
  return (
    <div style={{ padding: "9px 0", borderBottom: "1px solid #111a2c" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "5px 10px", flexWrap: "wrap" }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#e2e8f0", flex: "1 1 180px", minWidth: 0 }}>{i.label}</span>
        <Pill color={tag.color}>{tag.label}</Pill>
      </div>
      {value ? <div style={Object.assign({}, ST.text, { marginTop: 3 })}>{value}</div> : null}
      <div style={Object.assign({}, ST.small, { marginTop: 2 })}>{i.tag !== "have" ? "Usually from: " + i.by : value ? "Screening level only. Replace with project data." : "GeoIndex holds this for some basins but not this one. You supply it."}</div>
    </div>
  );
}

function Links(props) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
      {props.ids.map(function (id) {
        var s = sectionById(id);
        var plan = PLAN_TYPES.filter(function (p) { return p.id === s.plan; })[0];
        return <Pill key={id} color={plan.color}><span style={{ whiteSpace: "normal" }}>{plan.label}: {s.title}</span></Pill>;
      })}
    </div>
  );
}

function Section(props) {
  var s = props.section;
  var openState = useState(false);
  var open = openState[0];
  var never = s.fill === "never";
  var c = inputCounts([s], props.basin);
  var changes = props.chosen.filter(function (o) { return s.changes[o.id]; });
  var applies = function (id) { return !props.stage || sectionById(id).stages.indexOf(props.stage) >= 0; };
  var needs = s.dependsOn.filter(applies);
  var revisits = s.revisits.filter(applies);
  return (
    <article style={Object.assign({}, ST.card, never ? { borderColor: "#7f1d1d" } : {})}>
      <button aria-expanded={open} onClick={function () { openState[1](!open); }} style={{ display: "flex", gap: 12, width: "100%", background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit", alignItems: "flex-start" }}>
        <span style={{ fontSize: 14, fontWeight: 800, color: props.color, width: 22, flexShrink: 0 }}>{props.n}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: "block", fontSize: 15, fontWeight: 700, color: "#f1f5f9" }}>{s.title}</span>
          <span style={Object.assign({ display: "block", marginTop: 3 }, ST.text)}>{s.decision}</span>
          <span style={Object.assign({ display: "block", marginTop: 5 }, ST.small)}>{c.held ? "Basin-level data for " + c.held + " of " + c.total + " inputs" : "No data held for its " + c.total + " inputs"}{s.fill === "engineer" ? ". Values must come from an engineer" : ""}</span>
        </span>
        <span aria-hidden="true" style={{ color: "#94a3b8", fontSize: 18, lineHeight: 1 }}>{open ? "\u2212" : "+"}</span>
      </button>
      {never && <div style={{ marginTop: 10, fontSize: 12, lineHeight: 1.5, color: "#fca5a5" }}>{NEVER_NOTICE}</div>}
      {changes.length > 0 && (
        <div style={{ marginTop: 10, borderLeft: "2px solid " + props.color, paddingLeft: 10 }}>
          {changes.map(function (o) { return <div key={o.id} style={ST.text}><b style={{ color: "#e2e8f0" }}>{o.label}:</b> {s.changes[o.id]}</div>; })}
        </div>
      )}
      {open && (
        <div>
          <div style={ST.label}>Inputs</div>
          {s.inputs.map(function (i) { return <InputRow key={i.id} input={i} basin={props.basin} />; })}
          <div style={ST.label}>What comes out</div>
          <div style={ST.text}>{s.output}</div>
          <div style={ST.label}>Why it sits here</div>
          <div style={ST.text}>{s.why}</div>
          {needs.length > 0 && <div><div style={ST.label}>Needs these first</div><Links ids={needs} /></div>}
          {revisits.length > 0 && <div><div style={ST.label}>Can send you back to</div><Links ids={revisits} /></div>}
          <div style={ST.label}>Real example: South Lokichar, Kenya</div>
          <div style={ST.text}>{s.lokichar.text}</div>
          <div style={ST.small}>{s.lokichar.ref}. Reported project facts, not advice for another well.</div>
          <div style={ST.label}>Sources</div>
          <SourceList sources={s.sources} />
        </div>
      )}
    </article>
  );
}

function Approvals(props) {
  var b = props.basin;
  var countries = [b.country].concat(b.also || []);
  var covered = APPROVALS.some(function (a) { return a.examples.some(function (e) { return countries.indexOf(e.country) >= 0; }); });
  return (
    <div>
      <h2 style={ST.h2}>Approvals that usually apply</h2>
      <div style={Object.assign({}, ST.small, { marginBottom: 10 })}>{covered ? "Examples from " + countries.join(", ") + " are shown first." : "No examples are loaded for " + countries.join(", ") + ". Those below are from other countries."} Not legal advice. Check the current law with the regulator.</div>
      <div className="g-cards" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,340px),1fr))", gap: 12, alignItems: "start" }}>
        {APPROVALS.map(function (a) {
          var rows = a.examples.slice().sort(function (x, y) { return (countries.indexOf(y.country) >= 0) - (countries.indexOf(x.country) >= 0); });
          return (
            <article key={a.id} style={ST.card}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>{a.title}</div>
              <div style={Object.assign({}, ST.small, { marginTop: 2 })}>{a.when}</div>
              <div style={Object.assign({}, ST.text, { marginTop: 6 })}>{a.what}</div>
              {rows.map(function (e) {
                return <div key={e.country} style={{ marginTop: 10 }}><div style={ST.text}><b style={{ color: countries.indexOf(e.country) >= 0 ? "#34d399" : "#e2e8f0" }}>{e.country}:</b> {e.text}</div><SourceList sources={e.sources} /></div>;
              })}
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default function PlanGuide(props) {
  var planState = useState("drilling");
  var plan = PLAN_TYPES.filter(function (p) { return p.id === planState[0]; })[0];
  var basinState = useState(function () { return props.basins.some(function (b) { return b.id === "lokichar"; }) ? "lokichar" : props.basins.length ? props.basins[0].id : ""; });
  var basin = props.basins.filter(function (b) { return b.id === basinState[0]; })[0] || props.basins[0];
  var condState = useState({});
  var picked = condState[0];
  var sorted = useMemo(function () { return props.basins.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }); }, [props.basins]);
  if (!basin) return <div style={ST.banner}>No basins are loaded.</div>;

  var chosen = CONDITIONS.map(function (c) { return c.options.filter(function (o) { return o.id === picked[c.id]; })[0]; }).filter(Boolean);
  var unset = CONDITIONS.filter(function (c) { return !picked[c.id]; });
  var sections = sectionsFor(plan.id, picked.stage);
  var counts = inputCounts(sections, basin);

  return (
    <div style={{ minWidth: 0 }}>
      <div style={ST.banner}><b style={{ color: "#fbbf24" }}>Outline only.</b> {NOTICE}</div>

      <div role="group" aria-label="Plan type" style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "14px 0" }}>
        {PLAN_TYPES.map(function (p) {
          var on = p.id === plan.id;
          return <button key={p.id} aria-pressed={on} onClick={function () { planState[1](p.id); }} style={Object.assign({}, ST.btn, on ? { background: "#34d399", borderColor: "#34d399", color: "#06281d" } : {})}>{p.label}</button>;
        })}
      </div>

      <div style={Object.assign({}, ST.card, { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 12 })}>
        <Choice wide label="Basin" value={basin.id} onChange={function (v) { basinState[1](v); }}>
          {sorted.map(function (b) { return <option key={b.id} value={b.id}>{b.name + ", " + b.country}</option>; })}
        </Choice>
        {CONDITIONS.map(function (c) {
          return (
            <Choice key={c.id} label={c.label} value={picked[c.id] || ""} onChange={function (v) { var next = Object.assign({}, picked); next[c.id] = v; condState[1](next); }}>
              <option value="">Not known yet</option>
              {c.options.map(function (o) { return <option key={o.id} value={o.id}>{o.label}</option>; })}
            </Choice>
          );
        })}
      </div>
      {unset.length > 0 && <div style={Object.assign({}, ST.small, { marginTop: 8 })}>Still to settle: {unset.map(function (c) { return c.label.toLowerCase(); }).join(", ")}. {!picked.pt ? "Do not assume normal pressure." : ""}</div>}

      <h2 style={ST.h2}>{plan.label} plan: {basin.name}</h2>
      <div style={ST.text}>{plan.question}</div>
      {sections.length === 0 ? (
        <div style={Object.assign({}, ST.card, ST.text, { marginTop: 12 })}>An exploration well does not normally need a {plan.label.toLowerCase()} plan. Pick appraisal or development to see one.</div>
      ) : (
        <div>
          <div style={Object.assign({}, ST.small, { margin: "6px 0 10px" })}>{plan.why}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
            <Pill color="#cbd5e1">{sections.length} sections</Pill>
            <Pill color={TAGS.held.color}>Basin-level data for {counts.held} of {counts.total} inputs</Pill>
            <Pill color={TAGS.gap.color}>{counts.have - counts.held} missing for this basin</Pill>
            <Pill color={TAGS.user.color}>{counts.user} for you</Pill>
            <Pill color={TAGS.engineer.color}>{counts.engineer} for an engineer</Pill>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr)", gap: 10 }}>
            {sections.map(function (s, i) { return <Section key={s.id} n={i + 1} section={s} basin={basin} chosen={chosen} stage={picked.stage} color={plan.color} />; })}
          </div>
          <div style={Object.assign({}, ST.small, { marginTop: 10 })}>{CHANGES_NOTICE}</div>
        </div>
      )}

      <Approvals basin={basin} />

      <h2 style={ST.h2}>Where the Lokichar plan disagrees with itself</h2>
      {LOKICHAR_CONFLICTS.map(function (c) { return <div key={c.ref} style={Object.assign({}, ST.text, { marginBottom: 6 })}>{c.text} <span style={ST.small}>{c.ref}.</span></div>; })}

      <h2 style={ST.h2}>What was read</h2>
      {Object.keys(SOURCES).map(function (id) {
        return <div key={id} style={Object.assign({}, ST.small, { marginBottom: 6 })}><a href={safeHref(SOURCES[id].url)} target="_blank" rel="noopener noreferrer" style={ST.link}>{SOURCES[id].title}</a>. {SOURCES[id].read}.</div>;
      })}
      <div style={Object.assign({}, ST.small, { marginTop: 12 })}>The three plans have {SECTIONS.length} sections in all for a development well.</div>
    </div>
  );
}
