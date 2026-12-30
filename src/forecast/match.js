// Runs the resource forecast against a basin's published figure. No DOM, no dependencies.
import { simulate, calibrationScale } from "./montecarlo.js";

// More than this many times too high or too low, and the page says not to trust the unmatched inputs.
export var FAR = 3;

// Which published figures the forecast can be matched to. The forecast is recoverable volume, so gas in place is never one.
// A range with no published source is not one either. riskDone: why the chance of success must not be applied on top.
var MATCH = {
  undiscovered: { riskDone: "USGS figures already allow for the chance of finding nothing" },
  contingent: { riskDone: "this oil or gas has already been found" }
};

export function matchRule(est, published) {
  return published && published.p50 > 0 ? MATCH[est] || null : null;
}

// params: as for simulate(). want: false when the user has turned matching off.
// backed: false when there is no published recoverable figure. The page must then show no volumes at all.
// ratio is how the inputs compare with the published mid case before any matching, or null when there is nothing fair to compare with.
export function forecastBasin(params, est, published, want) {
  var rule = matchRule(est, published);
  var matched = !!rule && want !== false;
  var scale = matched ? calibrationScale(params, published.p50) : 1;
  var riskDone = matched ? rule.riskDone : null;
  var run = simulate(Object.assign({}, params, { scale: scale, chance: riskDone ? null : params.chance }));
  run.scale = scale;
  run.backed = !!rule;
  run.matched = matched;
  run.riskDone = riskDone;
  run.ratio = rule ? (matched ? 1 / scale : run.p50 / published.p50) : null;
  run.far = run.ratio !== null && (run.ratio > FAR || run.ratio < 1 / FAR);
  return run;
}
