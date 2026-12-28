import { useState, useEffect } from "react";
import { BASINS } from "./basins";

// Starts from the copy bundled with the app, so there is never a blank screen, then takes the database copy
// when the server has one. If the API is down or has no database, the bundled copy simply stays.
export function useBasins() {
  var st = useState(BASINS);
  var setBasins = st[1];
  useEffect(function () {
    var dead = false;
    fetch("/api/basins")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (!dead && j && j.store === "postgres" && j.basins.length) setBasins(j.basins); })
      .catch(function () {});
    return function () { dead = true; };
  }, []);
  return st[0];
}
