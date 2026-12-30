import { saveCsv } from "./csv";
import { useState, useMemo } from "react";
import { readinessScore } from "../data/infrastructure";
import { SignalBadge } from "./Signals";
import { Star } from "./Watchlist";
import { safeHref } from "./safeUrl";
import { RoundList } from "./Rounds";
import { sortedRounds } from "../data/rounds";
import { estOf, num } from "../data/estimates";
import { STATUS_CLR, STATUS_ORDER } from "../data/status";


var ST = {
  grid: { columns: "340px", columnGap: 18 },
  card: { breakInside: "avoid", marginBottom: 18, background: "#0f1113", border: "1px solid #24282c", borderRadius: 14, overflow: "hidden" },
  head: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "13px 18px", borderBottom: "1px solid #24282c" },
  title: { fontSize: 14, fontWeight: 600, color: "#e4e8ea" },
  sub: { fontSize: 10, color: "#9aa3aa" },
  body: { padding: "6px 18px 14px" },
  row: { display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #15181a", cursor: "pointer" },
  empty: { padding: "18px 0", fontSize: 12, color: "#9aa3aa" },
  pill: { fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 6, display: "inline-block" },
  th: { textAlign: "left", padding: "10px 14px", fontSize: 10, fontWeight: 600, color: "#9aa3aa", textTransform: "uppercase", letterSpacing: ".06em", borderBottom: "1px solid #24282c", background: "#0b0c0e", position: "sticky", top: 0, zIndex: 2, cursor: "pointer", whiteSpace: "nowrap", userSelect: "none" },
  td: { padding: "10px 14px", color: "#9aa3aa", whiteSpace: "nowrap", fontSize: 12 },
  btn: { background: "#171a1d", border: "1px solid #2d3237", color: "#9aa3aa", padding: "6px 12px", borderRadius: 8, fontSize: 12, cursor: "pointer", fontFamily: "inherit" }
};

function StatusPill(props) {
  var c = STATUS_CLR[props.status] || "#9aa3aa";
  return <span style={Object.assign({}, ST.pill, { color: c, background: c + "15", border: "1px solid " + c + "28" })}>{props.status}</span>;
}

function Card(props) {
  return (
    <div style={ST.card}>
      <div style={ST.head}>
        <span style={ST.title}>{props.title}</span>
        {props.sub && <span style={ST.sub}>{props.sub}</span>}
      </div>
      <div style={ST.body}>{props.children}</div>
    </div>
  );
}

// 24 blocks. Anything above zero lights at least one.
function Blocks(props) {
  var on = props.share > 0 ? Math.max(1, Math.round(props.share * 24)) : 0;
  return <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: "repeat(24,1fr)", gap: 2, height: 8 }}>{Array.from({ length: 24 }, function (_, i) { return <i key={i} style={{ background: i < on ? props.color : "#24282c", opacity: i < on ? 0.45 + 0.5 * (i + 1) / on : 1, borderRadius: 1 }} />; })}</div>;
}

function Bars(props) {
  var rows = props.rows;
  var max = 0;
  rows.forEach(function (r) { if (r.value > max) max = r.value; });
  return (
    <div style={{ paddingTop: 8 }}>
      {rows.map(function (r) {
        return (
          <div key={r.label} style={{ marginBottom: 9 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginBottom: 3 }}>
              <span style={{ color: "#9aa3aa" }}>{r.label}</span>
              <span className="g-num" style={{ color: "#e4e8ea" }}>{r.value.toLocaleString()} {props.unit}</span>
            </div>
            <Blocks share={max ? r.value / max : 0} color={props.color} />
          </div>
        );
      })}
    </div>
  );
}

function sumBy(data, key, valueFn) {
  var map = {};
  data.forEach(function (b) { map[b[key]] = (map[b[key]] || 0) + valueFn(b); });
  return Object.keys(map).map(function (k) { return { label: k, value: Math.round(map[k] * 10) / 10 }; })
    .filter(function (r) { return r.value > 0; })
    .sort(function (a, b) { return b.value - a.value; }).slice(0, 12);
}

function fmtDate(d) {
  return d ? String(d).slice(0, 10) : "";
}

export function Dashboard(props) {
  var data = props.data;
  var all = props.all;
  var sig = props.sig;
  var wl = props.wl;
  var openRounds = sortedRounds().filter(function (r) { return r.next; }).slice(0, 5);
  // Like-for-like volumes only: see src/data/estimates.js
  var usgs = data.filter(function (b) { return b.est === "undiscovered"; });
  var watched = all.filter(function (b) { return wl.names.indexOf(b.name) >= 0; });

  var moving = useMemo(function () {
    var surge = [];
    var quiet = [];
    Object.keys(sig.signals || {}).forEach(function (tag) {
      var s = sig.signals[tag];
      if (s.status === "surge") surge.push({ tag: tag, s: s });
      else if (s.status === "quiet") quiet.push({ tag: tag, s: s });
    });
    surge.sort(function (a, b) { return b.s.n7 - a.s.n7 || b.s.n30 - a.s.n30; });
    quiet.sort(function (a, b) { return b.s.daysSince - a.s.daysSince; });
    return { surge: surge, quiet: quiet };
  }, [sig.signals]);

  var statusCounts = STATUS_ORDER.map(function (s) {
    return { label: s, value: data.filter(function (b) { return b.status === s; }).length };
  });

  function openByTag(tag) {
    for (var i = 0; i < all.length; i++) {
      if (all[i].name.indexOf(tag) === 0) { props.onSel(all[i]); return; }
    }
  }

  return (
    <div className="g-cards" style={ST.grid}>
      <Card title="Licensing deadlines" sub="next to close">
        <RoundList rounds={openRounds} onOpen={props.onRounds} />
        {openRounds.length === 0 && <div style={ST.empty}>No open rounds confirmed.</div>}
      </Card>

      <Card title={"Watchlist"} sub={watched.length + " basins"}>
        {watched.length === 0 && <div style={ST.empty}>Star basins in the Data Library to follow them here.</div>}
        {watched.map(function (b) {
          var r = readinessScore(b.lat, b.lng);
          return (
            <div key={b.id} style={ST.row} onClick={function () { props.onSel(b); }}>
              <Star on={true} onClick={function () { wl.toggle(b.name); }} size={13} />
              <span style={{ flex: 1, color: "#e4e8ea", fontWeight: 600, fontSize: 12 }}>{b.name}</span>
              <StatusPill status={b.status} />
              <span title="Development Readiness" style={{ fontSize: 11, color: "#34d399", fontWeight: 600, minWidth: 28, textAlign: "right" }}>{r.score}</span>
              <SignalBadge basin={b} data={sig} />
            </div>
          );
        })}
      </Card>

      <Card title="Moving now" sub="from the live news feed">
        {!sig.ready && <div style={ST.empty}>News signals unavailable.</div>}
        {sig.ready && moving.surge.length === 0 && moving.quiet.length === 0 && <div style={ST.empty}>No surges or quiet basins right now.</div>}
        {moving.surge.map(function (m) {
          return (
            <div key={m.tag} style={ST.row} onClick={function () { openByTag(m.tag); }}>
              <span style={{ color: "#f59e0b", fontSize: 11 }}>{"▲"}</span>
              <span style={{ flex: 1, color: "#e4e8ea", fontSize: 12, fontWeight: 600 }}>{m.tag}</span>
              <span style={{ fontSize: 11, color: "#f59e0b" }}>{m.s.n7} this week {"·"} {m.s.n30} in 30d</span>
            </div>
          );
        })}
        {moving.quiet.map(function (m) {
          return (
            <div key={m.tag} style={ST.row} onClick={function () { openByTag(m.tag); }}>
              <span style={{ color: "#9aa3aa", fontSize: 11 }}>{"○"}</span>
              <span style={{ flex: 1, color: "#c8ced2", fontSize: 12 }}>{m.tag}</span>
              <span style={{ fontSize: 11, color: "#9aa3aa" }}>quiet {m.s.daysSince}d</span>
            </div>
          );
        })}
      </Card>

      <Card title="Latest Field Notes" sub="live feed">
        {(!sig.items || sig.items.length === 0) && <div style={ST.empty}>Live feed unavailable.</div>}
        {(sig.items || []).slice(0, 6).map(function (n) {
          return (
            <div key={n.id} style={Object.assign({}, ST.row, { cursor: "default", alignItems: "flex-start", flexDirection: "column", gap: 2 })}>
              <a href={safeHref(n.url)} target="_blank" rel="noopener noreferrer" style={{ color: "#e4e8ea", fontSize: 12, textDecoration: "none", lineHeight: 1.4 }}>{n.title}</a>
              <span style={{ fontSize: 10, color: "#9aa3aa" }}>{fmtDate(n.date)} {"·"} {n.source}{n.country ? " · " + n.country : ""}{n.sourceCount > 1 ? " · " + n.sourceCount + " outlets" : ""}</span>
            </div>
          );
        })}
      </Card>

      <Card title="Undiscovered oil by lead country" sub="USGS F50, current filters">
        <Bars rows={sumBy(usgs, "country", function (b) { return b.estimated_oil_mmbo.p50; })} color="#fbbf24" unit="MMBO" />
      </Card>

      <Card title="Undiscovered gas by lead country" sub="USGS F50, current filters">
        <Bars rows={sumBy(usgs, "country", function (b) { return b.estimated_gas_tcf.p50; })} color="#60a5fa" unit="Tcf" />
      </Card>

      <Card title="Basins by status" sub="current filters">
        <Bars rows={statusCounts} color="#a78bfa" unit="" />
      </Card>
    </div>
  );
}

var COLS = [
  { key: "name", label: "Basin", get: function (b) { return b.name; } },
  { key: "country", label: "Country", get: function (b) { return b.country; } },
  { key: "type", label: "Type", get: function (b) { return b.type; } },
  { key: "status", label: "Status", get: function (b) { return STATUS_ORDER.indexOf(b.status); }, show: function (b) { return b.status; } },
  { key: "area", label: "Area km²", num: true, get: function (b) { return b.area_km2; } },
  { key: "depth", label: "Depth m", num: true, get: function (b) { return b.depth_m[1]; }, show: function (b) { return b.depth_m[0].toLocaleString() + "–" + b.depth_m[1].toLocaleString(); } },
  { key: "oil", label: "Oil P50 MMBO", num: true, get: function (b) { return b.estimated_oil_mmbo.p50 === null ? -1 : b.estimated_oil_mmbo.p50; }, show: function (b) { return num(b.estimated_oil_mmbo.p50); } },
  { key: "gas", label: "Gas P50 Tcf", num: true, get: function (b) { return b.estimated_gas_tcf.p50 === null ? -1 : b.estimated_gas_tcf.p50; }, show: function (b) { return num(b.estimated_gas_tcf.p50); } },
  { key: "est", label: "Basis", get: function (b) { return estOf(b).label; } },
  { key: "wells", label: "Wells", num: true, get: function (b) { return b.wells_drilled == null ? -1 : b.wells_drilled; }, show: function (b) { return b.wells_drilled == null ? "\u2014" : b.wells_drilled; } },
  { key: "year", label: "Discovery", get: function (b) { return b.discovery_year || 0; }, show: function (b) { return b.discovery_year || "—"; } },
  { key: "ready", label: "Readiness", num: true, get: function (b) { return readinessScore(b.lat, b.lng).score; } }
];

function downloadCsv(rows) {
  var header = ["Basin", "Country", "Type", "Status", "Area_km2", "Depth_min_m", "Depth_max_m", "Oil_P90_MMBO", "Oil_P50_MMBO", "Oil_P10_MMBO", "Gas_P90_Tcf", "Gas_P50_Tcf", "Gas_P10_Tcf", "Estimate_basis", "Wells_drilled", "Discovery_year", "Readiness", "Lat", "Lng", "Source", "Source_url"];
  saveCsv("geoindex-basins.csv", header, rows.map(function (b) {
    return [b.name, [b.country].concat(b.also || []).join("; "), b.type, b.status, b.area_km2, b.depth_m[0], b.depth_m[1],
      b.estimated_oil_mmbo.p90, b.estimated_oil_mmbo.p50, b.estimated_oil_mmbo.p10,
      b.estimated_gas_tcf.p90, b.estimated_gas_tcf.p50, b.estimated_gas_tcf.p10,
      estOf(b).label, b.wells_drilled, b.discovery_year, readinessScore(b.lat, b.lng).score, b.lat, b.lng, b.source, b.source_url];
  }));
}

export function Library(props) {
  var sortState = useState({ key: "oil", dir: -1 });
  var sort = sortState[0];
  var setSort = sortState[1];
  var sel = props.sel;
  var wl = props.wl;

  var rows = useMemo(function () {
    var col = COLS.filter(function (c) { return c.key === sort.key; })[0] || COLS[0];
    return props.data.slice().sort(function (a, b) {
      var x = col.get(a);
      var y = col.get(b);
      if (x < y) return -1 * sort.dir;
      if (x > y) return 1 * sort.dir;
      return 0;
    });
  }, [props.data, sort]);

  function clickHead(key) {
    setSort(function (s) { return s.key === key ? { key: key, dir: -s.dir } : { key: key, dir: key === "name" || key === "country" || key === "type" ? 1 : -1 }; });
  }

  if (props.mobile) {
    return (
      <div>
        <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
          <select aria-label="Sort by" value={sort.key} onChange={function (e) { clickHead(e.target.value); }} style={Object.assign({}, ST.btn, { flex: 1, minWidth: 0 })}>
            {COLS.map(function (c) { return <option key={c.key} value={c.key}>Sort: {c.label}</option>; })}
          </select>
          <button aria-label="Reverse sort order" style={Object.assign({}, ST.btn, { minWidth: 44 })} onClick={function () { clickHead(sort.key); }}>{sort.dir === 1 ? "▲" : "▼"}</button>
          <button style={ST.btn} onClick={function () { downloadCsv(rows); }}>CSV</button>
        </div>
        <div style={Object.assign({}, ST.sub, { marginBottom: 8, color: "#9aa3aa" })}>{rows.length} basins</div>
        {rows.map(function (b) {
          var col = COLS.filter(function (c) { return c.key === sort.key; })[0];
          var extra = ["area", "depth", "wells", "year", "ready"].indexOf(sort.key) >= 0;
          var ev = extra ? (col.show ? col.show(b) : col.get(b)) : null;
          return (
            <div key={b.id} onClick={function () { props.onSel(b); }} style={Object.assign({}, ST.card, { padding: "12px 14px", marginBottom: 8, cursor: "pointer" })}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Star on={wl.has(b.name)} onClick={function () { wl.toggle(b.name); }} size={18} />
                <span style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 14, color: "#e4e8ea" }}>{b.name}</span>
                <StatusPill status={b.status} />
              </div>
              <div style={{ fontSize: 12, color: "#9aa3aa", margin: "4px 0 8px" }}>{b.country} {"·"} {b.type}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px", fontSize: 12, color: "#9aa3aa", alignItems: "center" }}>
                <span><b style={{ color: "#fbbf24" }}>{num(b.estimated_oil_mmbo.p50)}</b> MMBO</span>
                <span><b style={{ color: "#60a5fa" }}>{num(b.estimated_gas_tcf.p50)}</b> Tcf</span>
                {extra && <span>{col.label}: <b style={{ color: "#e4e8ea" }}>{typeof ev === "number" ? (sort.key === "year" ? ev : ev.toLocaleString()) : ev}</b></span>}
                <span style={{ fontSize: 10, color: estOf(b).color }}>{estOf(b).label}</span>
                <SignalBadge basin={b} data={props.sig} />
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div style={ST.card}>
      <div style={ST.head}>
        <span style={ST.title}>Data Library</span>
        <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span style={ST.sub}>{rows.length} basins {"·"} click a header to sort</span>
          <button style={ST.btn} onClick={function () { downloadCsv(rows); }}>Export CSV</button>
        </span>
      </div>
      <div style={{ overflow: "auto", maxHeight: "calc(100vh - 200px)" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {COLS.map(function (c) {
                var arrow = sort.key === c.key ? (sort.dir === 1 ? " ▲" : " ▼") : "";
                return <th key={c.key} style={ST.th} onClick={function () { clickHead(c.key); }}>{c.label}{arrow}</th>;
              })}
              <th style={Object.assign({}, ST.th, { cursor: "default" })}>News</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(function (b) {
              var is = sel && sel.id === b.id;
              return (
                <tr key={b.id} onClick={function () { props.onSel(b); }} style={{ background: is ? "#1c2023" : "transparent", cursor: "pointer", borderBottom: "1px solid #24282c20" }}>
                  {COLS.map(function (c) {
                    if (c.key === "name") return <td key={c.key} style={ST.td}><Star on={wl.has(b.name)} onClick={function () { wl.toggle(b.name); }} size={13} /> <span style={{ fontWeight: 600, color: "#e4e8ea" }}>{b.name}</span></td>;
                    if (c.key === "status") return <td key={c.key} style={ST.td}><StatusPill status={b.status} /></td>;
                    var v = c.show ? c.show(b) : c.get(b);
                    if (c.num && typeof v === "number") v = v.toLocaleString();
                    return <td key={c.key} style={Object.assign({}, ST.td, c.num ? { fontVariantNumeric: "tabular-nums" } : {})}>{v}</td>;
                  })}
                  <td style={ST.td}><SignalBadge basin={b} data={props.sig} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
