import { publishedFor, KIND } from "../data/published";
import { safeHref } from "./safeUrl";
// Figures for part of a basin. print: on the white brief.
export default function Published(props) {
  var rows = publishedFor(props.id), dim = { fontSize: 12, color: props.print ? "#475569" : "#94a3b8", lineHeight: 1.5 };
  if (!rows.length) return null;
  return <div style={{ marginTop: props.print ? 8 : 12 }}>
    <div style={{ fontSize: 13, fontWeight: 700, color: props.print ? "#0f172a" : "#e2e8f0" }}>Published for part of this basin</div>
    <div style={dim}>Single fields, prospects or licences. Do not add them together or read them as the whole basin.</div>
    {rows.map(function (x) { return <div key={x.what} style={{ borderTop: "1px solid " + (props.print ? "#cbd5e1" : "#1a2338"), padding: "7px 0", marginTop: 7 }}>
      <div style={{ fontSize: 13, color: props.print ? "#0f172a" : "#cbd5e1", lineHeight: 1.5 }}><b>{x.what}.</b> {x.figure}.</div>
      <div style={dim}><b title={KIND[x.kind].text}>{KIND[x.kind].label}.</b> {KIND[x.kind].text} {x.by}, {x.date.slice(0, 4)}. {x.note} <a href={safeHref(x.url)} target="_blank" rel="noopener noreferrer" style={{ color: props.print ? "#1d4ed8" : "#60a5fa" }}>{x.source}</a></div>
    </div>; })}
  </div>;
}
