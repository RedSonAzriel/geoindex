import { useState, useEffect } from "react";

// Keep in step with the media query in mobile.css. The second half catches phones held sideways.
var QUERY = "(max-width: 820px), (max-height: 500px) and (pointer: coarse)";

export function useIsMobile() {
  var st = useState(function () { return window.matchMedia(QUERY).matches; });
  var setMatch = st[1];
  useEffect(function () {
    var mq = window.matchMedia(QUERY);
    function on() { setMatch(mq.matches); }
    on();
    mq.addEventListener("change", on);
    return function () { mq.removeEventListener("change", on); };
  }, []);
  return st[0];
}
