import { Fragment } from "react";
import { compareRows, MIN, MAX } from "../data/compare";
import { reportPath } from "../data/report";
import { saveCsv } from "./csv";
import CopyLink from "./CopyLink";

var sel = { background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "9px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", minHeight: 40, maxWidth: "100%" };
var td = { padding: "10px 12px", fontSize: 13, color: "#c8ced2", borderBottom: "1px solid #15181a", verticalAlign: "top", lineHeight: 1.45, minWidth: 170 };

export default function Compare(props) {
  var ids = props.ids, set = props.onIds, picked = ids.map(function (id) { return props.basins.find(function (b) { return b.id === id; }); }).filter(Boolean);
  var rows = picked.length >= MIN ? compareRows(picked) : [], group = null;
  var rest = props.basins.filter(function (b) { return ids.indexOf(b.id) < 0; }).slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
  function save() { saveCsv("geoindex-comparison.csv", [""].concat(picked.map(function (b) { return b.name; })), rows.map(function (r) { return [r.label].concat(r.cells.map(function (c) { return c.text + (c.small ? " (" + c.small + ")" : ""); })); })); }
  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
        <select aria-label="Add a basin" value="" disabled={picked.length >= MAX} onChange={function (e) { if (e.target.value) set(ids.concat(e.target.value)); }} style={sel}>
          <option value="">{picked.length >= MAX ? "Four is the most" : "Add a basin"}</option>
          {rest.map(function (b) { return <option key={b.id} value={b.id}>{b.name + " (" + b.country + ")"}</option>; })}
        </select>
        {picked.length >= MIN && <>
          <a href={reportPath({ basins: ids })} target="_blank" rel="noopener" style={Object.assign({}, sel, { background: "#34d399", borderColor: "#34d399", color: "#06281d", fontWeight: 700, textDecoration: "none", display: "inline-flex", alignItems: "center" })}>Make a report</a>
          <CopyLink path={"/compare?basins=" + ids.join(",")} style={Object.assign({}, sel, { cursor: "pointer" })} />
          <button type="button" onClick={save} style={Object.assign({}, sel, { cursor: "pointer" })}>Export CSV</button>
        </>}
      </div>
      {picked.length < MIN ? (
        <div style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 20, fontSize: 13, color: "#9aa3aa", lineHeight: 1.6 }}>
          {picked.length === 1 ? picked[0].name + " is chosen. Add one more basin to compare." : "Choose two to four basins to see them side by side."}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            {[["Namibia and South Africa", ["orange_na", "orange_sa"]], ["Producing giants", ["niger_delta", "sirte", "lower_congo"]], ["East Africa", ["albertine_ug", "lokichar", "lamu", "tz_deep"]]].filter(function (x) { return x[1].every(function (id) { return props.basins.some(function (b) { return b.id === id; }); }); }).map(function (x) { return <button key={x[0]} type="button" onClick={function () { set(x[1]); }} style={Object.assign({}, sel, { cursor: "pointer" })}>{x[0]}</button>; })}
          </div>
        </div>
      ) : (
        <div style={{ background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", width: "100%" }}>
            <thead><tr><th style={{ width: 170 }} />{picked.map(function (b) {
              return <th key={b.id} scope="col" style={{ textAlign: "left", padding: "14px 12px", verticalAlign: "top" }}>
                <button type="button" onClick={function () { props.onBasin(b); }} style={{ background: "none", border: 0, padding: 0, font: "700 15px Inter,sans-serif", color: "#f4f6f7", cursor: "pointer", textAlign: "left" }}>{b.name}</button>
                <div><button type="button" aria-label={"Remove " + b.name} onClick={function () { set(ids.filter(function (x) { return x !== b.id; })); }} style={{ background: "none", border: 0, padding: "4px 0", font: "500 12px Inter,sans-serif", color: "#9aa3aa", cursor: "pointer" }}>Remove</button></div>
              </th>;
            })}</tr></thead>
            <tbody>{rows.map(function (r) {
              var head = r.group !== group; group = r.group;
              return <Fragment key={r.label}>
                {head && <tr><th colSpan={picked.length + 1} scope="colgroup" style={{ textAlign: "left", padding: "14px 12px 6px", fontSize: 12, fontWeight: 700, color: "#34d399", background: "#0b0c0e" }}>{r.group}</th></tr>}
                <tr><th scope="row" style={Object.assign({}, td, { textAlign: "left", fontWeight: 600, color: "#9aa3aa", minWidth: 120 })}>{r.label}</th>
                  {r.cells.map(function (c, i) { var on = r.best === i; return <td key={i} style={Object.assign({}, td, on ? { color: "#34d399", fontWeight: 700 } : {})}>{c.text}{c.small && <div style={{ fontSize: 12, fontWeight: 400, color: "#9aa3aa" }}>{c.small}</div>}</td>; })}</tr>
                {r.note && <tr><td colSpan={picked.length + 1} style={{ padding: "6px 12px 10px", fontSize: 12, color: "#9aa3aa" }}>{r.note}</td></tr>}
              </Fragment>;
            })}</tbody>
          </table>
        </div>
      )}
      {picked.length >= MIN && <p style={{ fontSize: 12, color: "#9aa3aa", lineHeight: 1.6, marginTop: 10 }}>Green marks the larger resource or the shorter distance, and only where the figures are of the same kind. It is not a recommendation. Published figures only: no GeoIndex forecast is used.</p>}
    </div>
  );
}
