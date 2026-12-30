import { START } from "../data/start";
import { PATHS } from "../route";

export default function Start(props) {
  return (
    <div>
      <p style={{ fontSize: 14, color: "#cbd5e1", lineHeight: 1.6, maxWidth: 720, marginBottom: 16 }}>GeoIndex covers oil and gas basins, projects and infrastructure across Africa. Pick the group closest to you.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,300px),1fr))", gap: 14 }}>
        {START.map(function (g) { return (
          <section key={g.who} style={{ background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 18 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "#f1f5f9" }}>{g.who}</h2>
            <p style={{ fontSize: 12, color: "#94a3b8", margin: "4px 0 12px" }}>{g.want}</p>
            {g.steps.map(function (s) { return <a key={s[0]} href={PATHS[s[0]]} onClick={function (e) { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); props.onNav(s[0]); }} style={{ display: "block", textDecoration: "none", borderTop: "1px solid #1a2338", padding: "10px 0" }}>
              <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#34d399" }}>{props.name(s[0])}</span><span style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.5 }}>{s[1]}</span></a>; })}
          </section>
        ); })}
      </div>
      <p style={{ fontSize: 12, color: "#94a3b8", lineHeight: 1.6, marginTop: 16, maxWidth: 720 }}>Figures here are for screening, not for a final decision. No petroleum engineer has reviewed the models yet. The Data & Sources page says how far to trust each set.</p>
    </div>
  );
}
