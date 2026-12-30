import { Component } from "react";

// Pages load on demand. After a deploy, a tab that was already open asks for files that no longer exist, so
// reload once to pick up the new version. Any other error, or a second failure, shows a message instead of a blank page.
var KEY = "geoindex.reloaded";

export default class ErrorBoundary extends Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err: err }; }
  componentDidCatch(err) {
    if (!/dynamically imported module|Importing a module|module script/i.test(String(err && err.message))) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 60000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
      window.location.reload();
    } catch (e) { /* storage blocked: leave the message up */ }
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div role="alert" style={{ padding: 40, textAlign: "center", color: "#9aa3aa", fontSize: 13 }}>
        <div style={{ marginBottom: 12 }}>This view did not load.</div>
        <button onClick={function () { window.location.reload(); }} style={{ background: "#171a1d", border: "1px solid #2d3237", color: "#e4e8ea", padding: "10px 18px", borderRadius: 8, cursor: "pointer" }}>Reload</button>
      </div>
    );
  }
}
