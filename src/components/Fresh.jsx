import { freshness } from "../data/fresh";
// "Checked 3 days ago." in grey, or a red warning once the information is older than it should be.
export default function Fresh(props) {
  var f = freshness(props.of, undefined, props.date);
  return <span style={{ color: f.old ? "#f87171" : "#94a3b8", fontWeight: f.old ? 600 : 400 }}>{f.text}</span>;
}
