// The first thing a visitor sees at ulwazidata.com: dots of light gather into Africa and the name. Once per visit, and any key or touch skips it.
import { useEffect, useRef, useState } from "react";
import { AFRICA } from "../data/africaOutline";
import { ghost, calm } from "./nation/ghost";

export default function Opening(props) {
  var cv = useRef(null), go = useRef(null), out = useState(false), still = calm();
  useEffect(function () {
    var g = ghost(cv.current, { still: still }), land = new Path2D(AFRICA), timers = [], leave = function () { if (timers.gone) return; timers.gone = true; out[1](true); timers.push(setTimeout(props.onDone, still ? 0 : 650)); }, key = function (e) { if (e.key !== "Tab" && !e.metaKey && !e.ctrlKey && !e.altKey) leave(); };
    g.show(function (c, t) { c.save(); c.translate(320 - 400 * 0.46, 6); c.scale(0.46, 0.46); c.fillStyle = "#34d399"; c.fill(land); c.strokeStyle = "#0a0f0e"; c.lineWidth = 2.5; c.stroke(land); c.restore(); });
    go.current = leave; window.addEventListener("keydown", key); timers.push(setTimeout(leave, 5200));
    return function () { window.removeEventListener("keydown", key); timers.forEach(clearTimeout); g.stop(); };
  }, []);
  return <div role="dialog" aria-modal="true" aria-label="Welcome to GeoIndex" onClick={function () { go.current(); }} style={{ position: "fixed", inset: 0, zIndex: 9999, background: "radial-gradient(ellipse at 50% 42%,#10211c 0%,#0a0f0e 50%,#08090a 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 20, cursor: "pointer", fontFamily: "'Inter', system-ui, sans-serif", opacity: out[0] ? 0 : 1, transition: still ? "none" : "opacity .6s ease" }}>
    <style>{"@keyframes g-rise{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}.g-rise{animation:g-rise .9s ease both}@media (prefers-reduced-motion:reduce){.g-rise{animation:none}}"}</style>
    <canvas ref={cv} aria-hidden="true" style={{ width: "min(920px,150vw,96vh)", aspectRatio: "16 / 9", flexShrink: 0 }} />
    <div className="g-rise" style={{ animationDelay: "1.1s", display: "flex", alignItems: "center", gap: 16, marginTop: 18 }}><svg width="54" height="54" viewBox="0 0 24 24" fill="none" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7" /><path d="M2 17l10 5 10-5" /><path d="M2 12l10 5 10-5" /></svg><span style={{ fontSize: "clamp(38px,8vw,64px)", fontWeight: 800, letterSpacing: "-.02em", color: "#f4f6f7", lineHeight: 1 }}>GeoIndex</span></div>
    <p className="g-rise" style={{ animationDelay: "1.5s", fontSize: "clamp(15px,2.4vw,19px)", color: "#c8ced2", textAlign: "center", margin: "14px 0 0", lineHeight: 1.5 }}>Africa's 54 nations: economies, resources and history</p>
    <p className="g-rise g-num" style={{ animationDelay: "1.8s", fontSize: 13, color: "#9aa3aa", margin: "6px 0 20px" }}>ulwazidata.com</p>
    <button type="button" autoFocus className="g-rise" style={{ animationDelay: "1.1s", background: "#13261f", border: "1px solid #34d399", color: "#34d399", borderRadius: 10, padding: "12px 26px", fontSize: 15, fontFamily: "inherit", cursor: "pointer" }}>Enter</button>
  </div>;
}
