import { useState } from "react";

// Copies a link to this site. Old browsers and plain http have no clipboard access, so those show the link instead.
export default function CopyLink(props) {
  var st = useState(false);
  function copy() {
    var url = window.location.origin + props.path;
    var p = navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject();
    p.then(function () {
      st[1](true);
      setTimeout(function () { st[1](false); }, 1800);
    }).catch(function () { window.prompt("Copy this link", url); });
  }
  return <button type="button" className={props.className} style={props.style} onClick={copy} aria-live="polite">{st[0] ? "Link copied" : "Copy link"}</button>;
}
