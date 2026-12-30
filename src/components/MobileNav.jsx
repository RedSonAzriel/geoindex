import { useState } from "react";

var PRIMARY = ["dash", "map", "lib", "notes"];
var SHORT = { dash: "Dashboard", map: "Map", lib: "Library", notes: "Notes" };

// Bottom tab bar for phones. Hidden on desktop by mobile.css.
export default function MobileNav(props) {
  var st = useState(false);
  var open = st[0];
  var setOpen = st[1];
  var main = props.items.filter(function (n) { return PRIMARY.indexOf(n.id) >= 0; });
  var more = props.items.filter(function (n) { return PRIMARY.indexOf(n.id) < 0; });
  var inMore = more.some(function (n) { return n.id === props.active; });

  function go(id) { setOpen(false); props.onNav(id); }

  return (
    <div className="g-mnav">
      {open && <div className="g-msheet-bg" onClick={function () { setOpen(false); }} />}
      {open && (
        <div className="g-msheet">
          {props.groups.map(function (g) { return more.some(function (n) { return g[1].indexOf(n.id) >= 0; }) ? <div key={g[0]}><div style={{ fontSize: 11, fontWeight: 600, color: "#94a3b8", padding: "8px 14px 2px" }}>{g[0]}</div>
            {more.filter(function (n) { return g[1].indexOf(n.id) >= 0; }).map(function (n) {
            return (
              <button key={n.id} className={"g-msheet-item" + (props.active === n.id ? " on" : "")} onClick={function () { go(n.id); }}>
                {n.icon}<span>{n.label}</span>
              </button>
            );
          })}
          </div> : null; })}
        </div>
      )}
      <nav className="g-mbar" aria-label="Main">
        {main.map(function (n) {
          var on = props.active === n.id;
          return (
            <button key={n.id} className={"g-mtab" + (on ? " on" : "")} aria-current={on ? "page" : undefined} onClick={function () { go(n.id); }}>
              {n.icon}<span>{SHORT[n.id]}</span>
            </button>
          );
        })}
        <button className={"g-mtab" + (inMore || open ? " on" : "")} aria-label="More pages" aria-expanded={open} onClick={function () { setOpen(!open); }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
