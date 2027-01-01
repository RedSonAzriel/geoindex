export var C = { card: { background: "#0f1113", border: "1px solid #24282c", borderRadius: 12, padding: 16, minWidth: 0 }, h: { fontSize: 15, fontWeight: 700, color: "#f4f6f7", marginBottom: 8 }, p: { fontSize: 13, color: "#c8ced2", lineHeight: 1.6 }, dim: { fontSize: 12, color: "#9aa3aa", lineHeight: 1.6 } };
export var BTN = { minHeight: 38, padding: "0 14px", borderRadius: 8, border: "1px solid #2d3237", background: "#171a1d", color: "#e4e8ea", fontFamily: "inherit", fontSize: 13, fontWeight: 600, cursor: "pointer" };
export var GO = Object.assign({}, BTN, { background: "#34d399", borderColor: "#34d399", color: "#06281d", fontWeight: 700 });
export var INP = { height: 40, width: "100%", minWidth: 0, background: "#0b0c0e", border: "1px solid #2d3237", borderRadius: 8, color: "#e4e8ea", padding: "0 12px", fontFamily: "inherit", fontSize: 14 };
export var CLR = { water: "#60a5fa", oil: "#34d399", gas: "#fbbf24", mixed: "#a78bfa" };
export var mins = function (s) { var m = Math.floor(s / 60), h = Math.floor(m / 60); return (h ? h + " h " : "") + (m % 60) + " min"; };
