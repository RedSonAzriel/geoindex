import { useState, useEffect } from "react";
import { parseLas, wellName, limits, thin, MAX_BYTES } from "../lib/las";
import HoleVolume from "./HoleVolume";
import RockType from "./RockType";
import DeclineFit from "./DeclineFit";
import GaugeCheck from "./GaugeCheck";
import { useIsMobile } from "./useIsMobile";

var card = { background: "#0c1322", border: "1px solid #1a2338", borderRadius: 12, padding: 18, minWidth: 0 };
var h = { fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 6 }, p = { fontSize: 13, color: "#94a3b8", lineHeight: 1.55, marginBottom: 12 };
var field = { background: "#111b2e", border: "1px solid #1e2d45", color: "#e2e8f0", padding: "10px 12px", borderRadius: 8, fontSize: 13, fontFamily: "inherit", minHeight: 40, maxWidth: "100%" };
var btn = Object.assign({}, field, { background: "#34d399", borderColor: "#34d399", color: "#06281d", fontWeight: 700, cursor: "pointer" });
var quiet = Object.assign({}, field, { cursor: "pointer" });
var bare = { background: "none", border: 0, padding: 0, color: "#94a3b8", font: "500 12px Inter,sans-serif", cursor: "pointer" };
var CLR = ["#34d399", "#60a5fa", "#fbbf24", "#a78bfa", "#fb923c", "#f472b6"];

function LogView(props) {
  var l = props.log, mobile = useIsMobile(), names = l.curves.slice(1).filter(function (c) { return limits(c.data); });
  var ss = useState(names.slice(0, mobile ? 2 : 4).map(function (c) { return c.name; })), on = names.filter(function (c) { return ss[0].indexOf(c.name) >= 0; });
  var d = l.depth.data, d0 = d[0], d1 = d[d.length - 1], H = 620, top = 46, left = 52, W = left + Math.max(1, on.length) * (mobile ? 130 : 170), w = (W - left) / Math.max(1, on.length);
  var y = function (v) { return top + (v - d0) / ((d1 - d0) || 1) * (H - top - 10); };
  var step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].filter(function (s) { return (d1 - d0) / s <= 12; })[0] || 5000, ticks = [];
  for (var t = Math.ceil(d0 / step) * step; t <= d1; t += step) ticks.push(t);
  return (
    <div>
      <h2 style={h}>{wellName(l)}</h2>
      <p style={p}>{names.length} curves, {d.length.toLocaleString("en-US")} readings from {d0.toLocaleString("en-US")} to {d1.toLocaleString("en-US")} {l.depth.unit}. {l.warnings.join(" ")}</p>
      <div style={{ display: "flex", gap: "4px 14px", flexWrap: "wrap", marginBottom: 10 }}>{names.map(function (c, i) { return <label key={c.name + i} title={c.note} style={{ display: "inline-flex", gap: 6, alignItems: "center", fontSize: 12, color: "#cbd5e1", minHeight: 30 }}><input type="checkbox" checked={ss[0].indexOf(c.name) >= 0} onChange={function () { ss[1](ss[0].indexOf(c.name) >= 0 ? ss[0].filter(function (x) { return x !== c.name; }) : ss[0].concat(c.name).slice(-6)); }} />{c.name}</label>; })}</div>
      {on.length > 0 && <div style={{ overflowX: "auto" }}><svg viewBox={"0 0 " + W + " " + H} style={{ width: W, maxWidth: "none", height: H, background: "#080e1a", borderRadius: 8 }} role="img" aria-label={"Well log of " + wellName(l)}>
        {ticks.map(function (v) { return <g key={v}><line x1={left} x2={W} y1={y(v)} y2={y(v)} stroke="#16213a" /><text x={left - 6} y={y(v) + 4} fontSize="11" fill="#94a3b8" textAnchor="end">{v.toLocaleString("en-US")}</text></g>; })}
        {on.map(function (c, i) {
          var r = limits(c.data), x0 = left + i * w, x = function (v) { return x0 + 6 + Math.max(0, Math.min(1, (v - r[0]) / (r[1] - r[0]))) * (w - 12); }, path = "", pen = false;
          thin(d, c.data).forEach(function (q) { if (!q) { pen = false; return; } path += (pen ? "L" : "M") + x(q[1]).toFixed(1) + " " + y(q[0]).toFixed(1) + "L" + x(q[2]).toFixed(1) + " " + y(q[0]).toFixed(1); pen = true; });
          var n = function (v) { return Math.abs(v) >= 100 ? v.toFixed(0) : v.toFixed(2); };
          return <g key={c.name}><rect x={x0} y={top} width={w} height={H - top - 10} fill="none" stroke="#26365a" /><text x={x0 + w / 2} y={16} fontSize="12" fontWeight="700" fill={CLR[i % 6]} textAnchor="middle">{c.name}{c.unit ? " (" + c.unit + ")" : ""}</text><text x={x0 + 4} y={36} fontSize="10" fill="#94a3b8">{n(r[0])}</text><text x={x0 + w - 4} y={36} fontSize="10" fill="#94a3b8" textAnchor="end">{n(r[1])}</text><path d={path} fill="none" stroke={CLR[i % 6]} strokeWidth="1.1" /></g>;
        })}
      </svg></div>}
      <p style={Object.assign({}, p, { margin: "10px 0 0" })}>Each track covers the middle 98% of its readings, so extreme spikes run to the edge. A long log is thinned for drawing, keeping the highest and lowest reading in each step.</p>
      <RockType log={l} />
      <HoleVolume log={l} />
    </div>
  );
}

function call(path, opt) {
  var o = opt || {}; o.headers = Object.assign({ "X-GeoIndex": "1" }, o.json ? { "Content-Type": "application/json" } : {}, o.headers || {}); if (o.json) o.body = JSON.stringify(o.json);
  return fetch("/api" + path, o).then(function (r) {
    if (r.ok) return o.raw ? r.arrayBuffer() : r.json();
    return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(r.status === 429 ? "Too many requests. Please wait a minute." : j.error || "That did not work. Please try again."); });
  }, function () { throw new Error("No connection. Check your internet and try again."); });
}
function size(n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }

function Room(props) {
  var ds = useState(null), d = ds[0], es = useState(""), inv = useState(""), busy = useState(false), id = props.id;
  function load() { return call("/rooms/" + id).then(ds[1]); }
  function run(f) { busy[1](true); es[1](""); return f().then(load).catch(function (e) { es[1](e.message); }).then(function () { busy[1](false); }); }
  useEffect(function () { ds[1](null); load().catch(function (e) { es[1](e.message); }); }, [id]);
  function add(e) {
    var list = Array.from(e.target.files); e.target.value = "";
    run(function () { return list.reduce(function (q, f) { return q.then(function () { if (f.size > MAX_BYTES) throw new Error(f.name + " is larger than 10 MB."); return call("/rooms/" + id + "/files?name=" + encodeURIComponent(f.name), { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: f }); }); }, Promise.resolve()); });
  }
  function get(f) { return call("/rooms/" + id + "/files/" + f.id, { raw: true }); }
  function save(f) { get(f).then(function (b) { var u = URL.createObjectURL(new Blob([b])), a = document.createElement("a"); a.href = u; a.download = f.name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000); }).catch(function (e) { es[1](e.message); }); }
  function view(f) { get(f).then(function (b) { props.onLog(parseLas(new TextDecoder().decode(b))); }).catch(function (e) { es[1](e.message); }); }
  if (!d) return <p style={p} role="status">{es[0] || "Loading..."}</p>;
  var mine = d.role === "owner";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}><h2 style={h}>{d.name}</h2>{mine && <button type="button" style={Object.assign({}, bare, { color: "#f87171" })} onClick={function () { props.onDelete(d); }}>Delete room</button>}</div>
      {es[0] && <p role="alert" style={Object.assign({}, p, { color: "#f87171" })}>{es[0]}</p>}
      <label style={Object.assign({}, btn, { display: "inline-block", opacity: busy[0] ? 0.6 : 1 })}>{busy[0] ? "Working" : "Add files"}<input type="file" multiple onChange={add} disabled={busy[0]} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>
      {d.files.length === 0 ? <p style={Object.assign({}, p, { marginTop: 12 })}>No files yet. Up to {d.limits.files} files of 10 MB each.</p> : <div style={{ marginTop: 12 }}>{d.files.map(function (f) {
        return <div key={f.id} style={{ display: "flex", gap: 12, flexWrap: "wrap", justifyContent: "space-between", padding: "8px 0", borderTop: "1px solid #1a2338", fontSize: 13, color: "#cbd5e1" }}><span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{f.name} <span style={{ color: "#94a3b8", fontSize: 12 }}>{size(f.size)}, {f.added_by}</span></span><span style={{ display: "flex", gap: 14 }}>
          {/\.las$/i.test(f.name) && <button type="button" style={Object.assign({}, bare, { color: "#34d399" })} onClick={function () { view(f); }}>View log</button>}
          <button type="button" style={Object.assign({}, bare, { color: "#60a5fa" })} onClick={function () { save(f); }}>Download</button>
          {(mine || f.added_by === props.me) && <button type="button" style={bare} onClick={function () { run(function () { return call("/rooms/" + id + "/files/" + f.id, { method: "DELETE" }); }); }}>Delete</button>}</span></div>;
      })}</div>}
      <h3 style={Object.assign({}, h, { fontSize: 13, marginTop: 18 })}>People</h3>
      {d.members.map(function (m) { return <div key={m.email} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, color: "#cbd5e1", padding: "4px 0" }}><span style={{ overflowWrap: "anywhere" }}>{m.email}{m.role === "owner" ? " (owner)" : ""}</span>{mine && m.role !== "owner" && <button type="button" style={bare} onClick={function () { run(function () { return call("/rooms/" + id + "/members/" + encodeURIComponent(m.email), { method: "DELETE" }); }); }}>Remove</button>}</div>; })}
      {mine && <form onSubmit={function (e) { e.preventDefault(); run(function () { return call("/rooms/" + id + "/members", { method: "POST", json: { email: inv[0] } }).then(function () { inv[1](""); }); }); }} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}><input type="email" required aria-label="Email to invite" placeholder="Email to invite" value={inv[0]} onChange={function (e) { inv[1](e.target.value); }} style={Object.assign({}, field, { flex: "1 1 180px" })} /><button style={quiet} disabled={busy[0]}>Invite</button></form>}
      {mine && d.log.length > 0 && <details style={{ marginTop: 16, fontSize: 12, color: "#94a3b8" }}><summary style={{ cursor: "pointer" }}>Who did what</summary>{d.log.map(function (x, i) { return <div key={i} style={{ padding: "3px 0" }}>{new Date(x.at).toLocaleString()}: {x.email} {x.what}</div>; })}</details>}
    </div>
  );
}

function Rooms(props) {
  var me = props.me, ls = useState(null), os = useState(null), ns = useState(""), es = useState(""), em = useState(""), sent = useState(false);
  function load() { return call("/rooms").then(function (j) { ls[1](j.rooms); }); }
  function err(e) { es[1](e.message); }
  useEffect(function () { if (me.user) load().catch(err); }, [me.user]);
  if (!me.user) return (
    <section style={card}><h2 style={h}>Shared data rooms</h2><p style={p}>For customers and the people they invite. We email you a link to sign in, so there is no password.</p>
      {sent[0] ? <p role="status" style={Object.assign({}, p, { color: "#34d399" })}>If that address has access, a link is on its way. It works for 15 minutes.</p> :
        <form onSubmit={function (e) { e.preventDefault(); es[1](""); call("/account/link", { method: "POST", json: { email: em[0] } }).then(function () { sent[1](true); }).catch(err); }} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><input type="email" required aria-label="Your email" autoComplete="email" placeholder="you@company.com" value={em[0]} onChange={function (e) { em[1](e.target.value); }} style={Object.assign({}, field, { flex: "1 1 200px" })} /><button style={btn}>Email me a link</button></form>}
      {es[0] && <p role="alert" style={Object.assign({}, p, { color: "#f87171", marginTop: 8 })}>{es[0]}</p>}</section>
  );
  return (
    <section style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}><h2 style={h}>Shared data rooms</h2><span style={{ fontSize: 12, color: "#94a3b8" }}>{me.user} <button type="button" style={Object.assign({}, bare, { color: "#60a5fa" })} onClick={function () { call("/account/out", { method: "POST" }).then(props.onChange).catch(err); }}>Sign out</button></span></div>
      {es[0] && <p role="alert" style={Object.assign({}, p, { color: "#f87171" })}>{es[0]}</p>}
      {os[0] ? <><button type="button" style={Object.assign({}, bare, { color: "#60a5fa", marginBottom: 12 })} onClick={function () { os[1](null); load().catch(err); }}>All rooms</button>
        <Room id={os[0]} me={me.user} onLog={props.onLog} onDelete={function (d) { if (window.confirm("Delete \"" + d.name + "\" and its " + d.files.length + " files? This cannot be undone.")) call("/rooms/" + d.id, { method: "DELETE" }).then(function () { os[1](null); return load(); }).catch(err); }} /></> :
        <>{ls[0] && ls[0].length === 0 && <p style={p}>No rooms yet.</p>}
          {(ls[0] || []).map(function (r) { return <button key={r.id} type="button" onClick={function () { os[1](r.id); }} style={{ display: "block", width: "100%", textAlign: "left", background: "none", border: 0, borderTop: "1px solid #1a2338", padding: "12px 0", color: "#e2e8f0", font: "600 14px Inter,sans-serif", cursor: "pointer" }}>{r.name} <span style={{ color: "#94a3b8", fontWeight: 400, fontSize: 12 }}>{r.files} {r.files === 1 ? "file" : "files"}{r.role === "owner" ? ", yours" : ""}</span></button>; })}
          {me.canOpen && <form onSubmit={function (e) { e.preventDefault(); es[1](""); call("/rooms", { method: "POST", json: { name: ns[0] } }).then(function (j) { ns[1](""); os[1](j.id); }).catch(err); }} style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}><input required maxLength={80} aria-label="Name of the new room" placeholder="Name of the new room" value={ns[0]} onChange={function (e) { ns[1](e.target.value); }} style={Object.assign({}, field, { flex: "1 1 200px" })} /><button style={btn}>Open a room</button></form>}
          <button type="button" style={Object.assign({}, bare, { marginTop: 18 })} onClick={function () { if (window.confirm("Delete your account, every room you own and all their files? This cannot be undone.")) call("/account", { method: "DELETE" }).then(props.onChange).catch(err); }}>Delete my account</button></>}
    </section>
  );
}

export default function PrivateData() {
  var ls = useState(null), es = useState(""), ms = useState(null), ks = useState(0);
  function status() { return fetch("/api/rooms/status").then(function (r) { return r.json(); }).then(ms[1]).catch(function () {}); }
  useEffect(function () { status(); }, []);
  function show(l) { ls[1](l); ks[1](ks[0] + 1); }
  function open(f) {
    es[1](""); if (!f) return;
    if (f.size > MAX_BYTES) return es[1]("This file is larger than 10 MB.");
    f.text().then(function (t) { show(parseLas(t)); }).catch(function (e) { ls[1](null); es[1](e.message); });
  }
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <section style={card} onDragOver={function (e) { e.preventDefault(); }} onDrop={function (e) { e.preventDefault(); open(e.dataTransfer.files[0]); }}>
        <h2 style={h}>Look at your own well log</h2>
        <p style={p}>Choose a LAS file, or drop one here. It is read inside your browser and never sent to us. Closing this page forgets it.</p>
        <label style={Object.assign({}, btn, { display: "inline-block" })}>Choose a LAS file<input type="file" accept=".las,.LAS,text/plain" onChange={function (e) { open(e.target.files[0]); e.target.value = ""; }} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} /></label>
        {es[0] && <p role="alert" style={Object.assign({}, p, { color: "#f87171", margin: "10px 0 0" })}>{es[0]}</p>}
      </section>
      {ls[0] && <section style={card}><LogView key={ks[0]} log={ls[0]} /></section>}
      <DeclineFit />
      <GaugeCheck />
      {ms[0] && ms[0].on && <Rooms me={ms[0]} onChange={status} onLog={show} />}
    </div>
  );
}
