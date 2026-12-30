import { useEffect, useState } from "react";
import { CITIES, energyLinks, step } from "../data/cities";
import { num } from "../data/estimates";

// The panel over the map while a listed city is in view.
export var LIGHTS = { now: "Live light", day: "Day", night: "Night" };
var LINK = { background: "none", border: "none", padding: 0, color: "#34d399", cursor: "pointer", font: "inherit", textAlign: "left" };
var SMALL = { background: "#131c30", border: "1px solid #1e293b", color: "#cbd5e1", borderRadius: 8, cursor: "pointer", font: "600 11px Inter,sans-serif", minHeight: 32, minWidth: 34, padding: "0 9px" };

export function CitySelect(props) {
  var groups = Array.from(new Set(CITIES.map(function (c) { return c.group; })));
  return (
    <select aria-label="Go to a city or energy site" value={props.value || ""} onChange={function (e) { if (e.target.value) props.onChange(e.target.value); }}
      style={{ background: "#0f172a", color: props.value ? "#34d399" : "#94a3b8", border: "1px solid #1e293b", borderRadius: 8, height: 30, maxWidth: 170, padding: "0 8px", fontSize: 11, fontFamily: "inherit", cursor: "pointer" }}>
      <option value="">Go to a place</option>
      {groups.map(function (n) {
        return <optgroup key={n} label={n}>{CITIES.filter(function (c) { return c.group === n; }).map(function (c) { return <option key={c.id} value={c.id}>{c.group === c.country ? c.name : c.name + ", " + c.country}</option>; })}</optgroup>;
      })}
    </select>
  );
}

// Asks our server for one live feed and keeps asking while the tab is visible.
export function useLive(id, kind, everyMs) {
  var state = useState(null), v = state[0], set = state[1];
  useEffect(function () {
    set(null);
    if (!id) return undefined;
    var gone = false;
    function ask() {
      if (document.hidden) return;
      fetch("/api/city/" + id + "/" + kind).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) { if (!gone) set({ id: id, data: j.data }); }, function () { if (!gone) set({ id: id, failed: true }); });
    }
    var first = setTimeout(ask, 400), t = setInterval(ask, everyMs);
    return function () { gone = true; clearTimeout(first); clearInterval(t); };
  }, [id, kind, everyMs]);
  return v && v.id === id ? v : null;
}

var SKY = { clearsky: "clear", fair: "mostly clear", partlycloudy: "partly cloudy", cloudy: "cloudy", fog: "fog", lightrain: "light rain", rain: "rain", heavyrain: "heavy rain", lightrainshowers: "light showers", rainshowers: "showers", heavyrainshowers: "heavy showers" };
function skyWord(s) { return !s ? "" : SKY[s] || (s.indexOf("thunder") >= 0 ? "thunderstorms" : s); }

export default function CityCard(props) {
  var c = props.city, mobile = props.mobile, planes = props.planes;
  var openState = useState(!mobile), open = openState[0], setOpen = openState[1];
  var tickState = useState(0), setTick = tickState[1];
  useEffect(function () { var t = setInterval(function () { setTick(Date.now()); }, 20000); return function () { clearInterval(t); }; }, []);
  var w = useLive(c.id, "weather", 20 * 60e3);
  var time = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: c.zone });
  var e = energyLinks(c, props.basins);
  function km(n) { return n.dist < 10 ? "within 10 km" : "about " + num(Math.round(n.dist / 10) * 10) + " km"; }
  function named(n) { return n.name + (n.status === "Operating" ? "" : " (" + n.status.toLowerCase() + ")"); }
  var air = !planes ? "Aircraft: checking" : planes.failed ? "Aircraft feed not answering" : planes.data.length ? planes.data.length + " aircraft within 55 km" : "No aircraft picked up (few receivers here)";
  return (
    <div data-city={c.id} style={{ position: "absolute", left: 12, top: 12, width: mobile ? 210 : 262, background: "rgba(12,19,34,.92)", border: "1px solid #1a2338", borderRadius: 12, padding: "11px 13px", color: "#e2e8f0", fontSize: 12, lineHeight: 1.55, zIndex: 2, maxHeight: "calc(100% - 60px)", overflowY: "auto", boxSizing: "border-box" }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 8 }}>
        <strong style={{ fontSize: 16 }}>{c.name}</strong>
        <span style={{ color: "#94a3b8", fontVariantNumeric: "tabular-nums" }}>{time}</span>
      </div>
      <div style={{ color: "#cbd5e1" }}>
        {!w ? "Weather: checking" : w.failed ? "Weather not answering" : Math.round(w.data.temp) + " °C, " + (skyWord(w.data.sky) || Math.round(w.data.cloud) + "% cloud") + ", wind " + Math.round(w.data.wind * 3.6) + " km/h"}
      </div>
      {open && <div>
        <div style={{ color: "#cbd5e1" }}>{air}</div>
        <div style={{ borderTop: "1px solid #1a2338", margin: "8px 0", paddingTop: 8 }}>
          <div>{c.what ? c.what + ", " + c.country : c.area + ", " + c.country}</div>
          {c.what && <div>{c.text} <a href={c.url} target="_blank" rel="noopener noreferrer" style={{ color: "#60a5fa" }}>{c.source}</a>, {c.asOf}.</div>}
          {!c.what && <div>{c.pop ? "Population " + (c.about ? "about " : "") + num(c.pop) + (c.of ? " in " + c.of : "") + " (" + c.census + " census" + (c.note ? ", " + c.note : "") + ")" : "Not listed separately in the " + c.census + " census"}</div>}
        </div>
        <div style={{ borderTop: "1px solid #1a2338", margin: "8px 0", paddingTop: 8 }}>
          {e.basin && <div>Nearest basin: <button style={LINK} onClick={function () { props.onBasin(e.basin.basin); }}>{e.basin.basin.name}</button>, centre {km(e.basin)}</div>}
          <div>Nearest port: {named(e.port)}, {km(e.port)}</div>
          <div>Nearest pipeline: {named(e.pipeline)}, {km(e.pipeline)}</div>
        </div>
        <div style={{ color: "#94a3b8", fontSize: 10.5, lineHeight: 1.45 }}>
          Real: streets, building outlines, ground, pipelines, tanks, weather, aircraft and the sun, as far as volunteers have mapped them. Estimated: heights where none is recorded, which is most buildings. Drawn for effect: the cars. Weather: MET Norway. Aircraft: adsb.lol (ODbL), shown on the ground below them.
        </div>
      </div>}
      <div style={{ display: "flex", gap: 6, marginTop: 9 }}>
        <button style={SMALL} aria-label={"Previous: " + step(c.id, -1).name} onClick={function () { props.onCity(step(c.id, -1).id); }}>{"‹"}</button>
        <button style={SMALL} aria-label={"Next: " + step(c.id, 1).name} onClick={function () { props.onCity(step(c.id, 1).id); }}>{"›"}</button>
        <button style={Object.assign({}, SMALL, { flex: 1 })} aria-expanded={open} onClick={function () { setOpen(!open); }}>{open ? "Less" : "More"}</button>
      </div>
    </div>
  );
}
