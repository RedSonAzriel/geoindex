import { useState, useEffect, useMemo } from "react";
import { fromSlug, slug } from "../data/countries";
import { buildTour } from "../data/tour";

var btn = { minHeight: 40, padding: "0 16px", borderRadius: 8, border: "1px solid #2d3237", background: "#171a1d", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };

export default function Tour(props) {
  var t = props.tour, name = fromSlug(t.land, props.basins) || "Nigeria", fl = useState(undefined), flares = fl[0];
  // Steps depend on whether the flares loaded, so nothing is numbered until that is known.
  useEffect(function () { var dead = false; fetch("/flares.json").then(function (r) { return r.json(); }).then(function (j) { if (!dead) fl[1](j.sites); }).catch(function () { if (!dead) fl[1](null); }); return function () { dead = true; }; }, []);
  var steps = useMemo(function () { return flares === undefined ? null : buildTour(name, props.basins, flares); }, [name, flares, props.basins]);
  var at = steps ? Math.min(t.step, steps.length) : t.step, s = steps && steps[at - 1];
  function step(n) { if (steps && n >= 1 && n <= steps.length) props.onStep({ land: slug(name), step: n }); }
  function end() { props.onShow({ page: "countries", land: slug(name) }); props.onStep(null); }
  useEffect(function () { if (s) props.onShow({ page: s.view.page, basin: s.view.basin, land: s.view.land && slug(name) }); }, [name, at, !!s]);
  useEffect(function () {
    function key(e) {
      if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|SELECT|TEXTAREA|CANVAS)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") step(at + 1); else if (e.key === "ArrowLeft") step(at - 1); else if (e.key === "Escape") end();
    }
    window.addEventListener("keydown", key); return function () { window.removeEventListener("keydown", key); };
  });
  if (!s) return null;
  return (
    <section className="g-tour g-float" aria-label={"Tour of " + name}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <span className="g-num" style={{ fontSize: 11, color: "#9aa3aa" }}>{name} tour, {at} of {steps.length}</span>
        <button type="button" onClick={end} style={{ background: "none", border: 0, color: "#c8ced2", font: "500 12px Inter, sans-serif", padding: "6px 0", cursor: "pointer" }}>End tour</button>
      </div>
      <div aria-hidden="true" style={{ display: "flex", gap: 3, margin: "6px 0 12px" }}>{steps.map(function (x, i) { return <i key={i} style={{ flex: 1, height: 4, borderRadius: 1, background: i < at ? "#34d399" : "#2d3237" }} />; })}</div>
      <div aria-live="polite">
        <h2 style={{ fontSize: 17, fontWeight: 700, color: "#f4f6f7", marginBottom: 6 }}>{s.title}</h2>
        <p style={{ fontSize: 14, lineHeight: 1.55, color: "#e4e8ea" }}>{s.text}</p>
        <p style={{ fontSize: 12, lineHeight: 1.5, color: "#9aa3aa", marginTop: 6 }}><b style={{ color: "#34d399" }}>Try it.</b> {s.ask}</p>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button type="button" style={Object.assign({}, btn, at === 1 ? { opacity: 0.4, cursor: "default" } : {})} disabled={at === 1} onClick={function () { step(at - 1); }}>Back</button>
        {at < steps.length ? <button type="button" style={Object.assign({}, btn, { flex: 1, background: "#34d399", borderColor: "#34d399", color: "#06281d" })} onClick={function () { step(at + 1); }}>Next</button> : <button type="button" style={Object.assign({}, btn, { flex: 1, background: "#34d399", borderColor: "#34d399", color: "#06281d" })} onClick={end}>Finish on the {name} page</button>}
      </div>
    </section>
  );
}
