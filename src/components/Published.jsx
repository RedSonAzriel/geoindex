import { publishedFor, KIND, NOTHING_FOUND, PUBLISHED_CHECKED } from "../data/published";
import { safeHref } from "./safeUrl";
import { fmtDay } from "../data/rounds";
// Figures for part of a basin. print: on the white brief.
export default function Published(props) {
  var rows = publishedFor(props.id), dim = { fontSize: 12, color: props.print ? "#475569" : "#9aa3aa", lineHeight: 1.5 };
  if (!rows.length) return NOTHING_FOUND.indexOf(props.id) < 0 ? null : <div style={Object.assign({ marginTop: 8 }, dim)}>We also looked for figures covering part of this basin, last on {fmtDay(PUBLISHED_CHECKED)}, and found none we could use.</div>;
  return <div style={{ marginTop: props.print ? 8 : 12 }}>
    <div style={{ fontSize: 13, fontWeight: 700, color: props.print ? "#0f172a" : "#e4e8ea" }}>Published for part of this basin</div>
    <div style={dim}>Single fields, prospects or licences. Do not add them together or read them as the whole basin.</div>
    {rows.map(function (x) { return <div key={x.what} style={{ borderTop: "1px solid " + (props.print ? "#cbd5e1" : "#24282c"), padding: "7px 0", marginTop: 7 }}>
      <div style={{ fontSize: 13, color: props.print ? "#0f172a" : "#c8ced2", lineHeight: 1.5 }}><b>{x.what}.</b> {x.figure}.</div>
      <div style={dim}><b title={KIND[x.kind].text}>{KIND[x.kind].label}.</b> {KIND[x.kind].text} {x.by}, {x.date.slice(0, 4)}. {x.note} <a href={safeHref(x.url)} target="_blank" rel="noopener noreferrer" style={{ color: props.print ? "#1d4ed8" : "#60a5fa" }}>{x.source}</a></div>
    </div>; })}
  </div>;
}
