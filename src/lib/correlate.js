// Two separate tools. They share a file, not evidence: the log match does not feed the rating.
//   1. Log correlation: line up two wells by curve shape and test the score against scrambled logs.
//   2. Analog rating: what nearby exploration wells found, with a range, or a refusal.
// Method, results and limits: docs/correlation.md. Nothing here is a drilling recommendation.

// ---------- shared ----------

// Small seeded generator, so every published number can be reproduced.
export function rng(seed) {
  var a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function has(v) { return v !== null && v !== undefined && v === v; }
function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
function shuffled(list, rand) {
  var a = list.slice();
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
export function quantile(list, q) {
  var a = list.slice().sort(function (x, y) { return x - y; });
  if (!a.length) return null;
  var p = (a.length - 1) * q, i = Math.floor(p);
  return a[i] + (a[Math.min(i + 1, a.length - 1)] - a[i]) * (p - i);
}

// ---------- 1. log correlation ----------

// GR and VSH both read shaliness (VSH is partly computed from GR), so together they get one vote.
// SW is left out: it follows the fluid, not the rock layer.
export var CHANNELS = [["GR", 0.5], ["VSH", 0.5], ["DT", 1], ["PHIT", 1]];

export var LOG_DEFAULTS = {
  step: 1,            // metres. The digitised curves do not support finer detail.
  minOverlap: 0.6,    // share of the shorter log that must be lined up, so a short lucky stretch cannot win
  shiftStep: 4,
  band: 12,           // metres of stretch or squeeze allowed around each shift
  warpPenalty: 0.3,   // cost of each stretch step. Without it, any two wiggly curves can be made to fit
  gapCost: 2          // expected squared difference between two unrelated standardised curves
};

function options(o) { return Object.assign({}, LOG_DEFAULTS, o || {}); }

// Average samples into even depth steps and scale each curve to mean 0, spread 1 within its own well.
// Tool and digitising offsets between wells would otherwise dominate. Empty steps stay null.
export function prepareLog(well, opt) {
  var o = options(opt), top = well.depth[0], n = Math.floor((well.depth[well.depth.length - 1] - top) / o.step) + 1;
  var depth = [], raw = {}, z = {};
  for (var i = 0; i < n; i++) depth.push(top + i * o.step);
  ["GR", "VSH", "DT", "PHIT"].forEach(function (c) {
    var s = new Array(n).fill(0), k = new Array(n).fill(0);
    (well.curves[c] || []).forEach(function (v, j) {
      var b = Math.floor((well.depth[j] - top) / o.step);
      if (has(v) && b >= 0 && b < n) { s[b] += v; k[b]++; }
    });
    raw[c] = s.map(function (v, j) { return k[j] ? v / k[j] : null; });
    var ok = raw[c].filter(has), m = sum(ok) / (ok.length || 1);
    var sd = Math.sqrt(sum(ok.map(function (v) { return (v - m) * (v - m); })) / (ok.length || 1));
    z[c] = raw[c].map(function (v) { return has(v) && sd > 0 ? (v - m) / sd : null; });
  });
  return { well: well.well, depth: depth, raw: raw, z: z, n: n, step: o.step };
}

function costMatrix(a, b, o) {
  var D = new Float64Array(a.n * b.n);
  for (var i = 0; i < a.n; i++) for (var j = 0; j < b.n; j++) {
    var s = 0, w = 0;
    for (var c = 0; c < CHANNELS.length; c++) {
      var x = a.z[CHANNELS[c][0]][i], y = b.z[CHANNELS[c][0]][j];
      if (x !== null && y !== null) { s += CHANNELS[c][1] * (x - y) * (x - y); w += CHANNELS[c][1]; }
    }
    D[i * b.n + j] = w ? s / w : o.gapCost;
  }
  return D;
}

// Dynamic time warping along one shift, never further than `band` from it. Returns [[i, j], ...].
function warp(D, na, nb, shift, o) {
  var band = Math.round(o.band / o.step), W = 2 * band + 1;
  var i0 = Math.max(0, shift), i1 = Math.min(na - 1, nb - 1 + shift), n = i1 - i0 + 1;
  var cost = new Float64Array(n * W).fill(Infinity), from = new Int8Array(n * W);
  for (var r = 0; r < n; r++) for (var k = 0; k < W; k++) {
    var i = i0 + r, j = i - shift + k - band;
    if (j < 0 || j >= nb) continue;
    var d = D[i * nb + j], best = Infinity, f = 0;
    if (r === 0 && k === band) { best = 0; f = 0; }
    if (r > 0) {
      if (cost[(r - 1) * W + k] < best) { best = cost[(r - 1) * W + k]; f = 1; }                                       // both wells move down
      if (k + 1 < W && cost[(r - 1) * W + k + 1] + o.warpPenalty < best) { best = cost[(r - 1) * W + k + 1] + o.warpPenalty; f = 2; } // only A
    }
    if (k > 0 && cost[r * W + k - 1] + o.warpPenalty < best) { best = cost[r * W + k - 1] + o.warpPenalty; f = 3; }    // only B
    cost[r * W + k] = best + d;
    from[r * W + k] = f;
  }
  var path = [], rr = n - 1, kk = band;
  while (true) {
    path.push([i0 + rr, i0 + rr - shift + kk - band]);
    var g = from[rr * W + kk];
    if (g === 0) break;
    if (g === 1) rr--; else if (g === 2) { rr--; kk++; } else kk--;
  }
  return path.reverse();
}

// Weighted average, over the curves, of the ordinary correlation along the aligned path.
function pathScore(a, b, path) {
  var total = 0, weight = 0;
  CHANNELS.forEach(function (ch) {
    var A = a.z[ch[0]], B = b.z[ch[0]], n = 0, sx = 0, sy = 0, xx = 0, yy = 0, xy = 0;
    for (var p = 0; p < path.length; p++) {
      var x = A[path[p][0]], y = B[path[p][1]];
      if (x === null || y === null) continue;
      n++; sx += x; sy += y; xx += x * x; yy += y * y; xy += x * y;
    }
    var v = (xx - sx * sx / n) * (yy - sy * sy / n);
    if (n < path.length * 0.3 || !(v > 0)) return; // too little shared data to say anything about this curve
    total += ch[1] * (xy - sx * sy / n) / Math.sqrt(v);
    weight += ch[1];
  });
  return weight ? total / weight : -1;
}

// Best alignment of two prepared logs. score is -1 to 1. It is a maximum over many trial fits, so it is
// well above zero even for unrelated logs: read it only against nullTest().
export function alignLogs(a, b, opt) {
  var o = options(opt), D = costMatrix(a, b, o), need = o.minOverlap * Math.min(a.n, b.n), best = null;
  var step = Math.max(1, Math.round(o.shiftStep / o.step));
  for (var s = -Math.ceil(b.n / step) * step; s < a.n; s += step) {
    if (Math.min(a.n - 1, b.n - 1 + s) - Math.max(0, s) + 1 < need) continue;
    var path = warp(D, a.n, b.n, s, o), score = pathScore(a, b, path);
    if (!best || score > best.score) best = { score: score, shift: s, path: path };
  }
  best.shift_m = b.depth[0] - a.depth[0] - best.shift * o.step; // add to a depth in A to get the depth in B
  return best;
}

function reorder(log, idx) {
  var z = {}, raw = {};
  Object.keys(log.z).forEach(function (c) {
    z[c] = idx.map(function (i) { return log.z[c][i]; });
    raw[c] = idx.map(function (i) { return log.raw[c][i]; });
  });
  return Object.assign({}, log, { z: z, raw: raw });
}

// Cut into blocks and shuffle them. Layers keep their thickness and curves stay in step with each other;
// only the order down the well, which is what correlation relies on, is destroyed.
export function shuffleBlocks(log, block_m, rand) {
  var size = Math.max(1, Math.round(block_m / log.step)), off = Math.floor(rand() * size), blocks = [], idx = [];
  for (var i = off - size; i < log.n; i += size) {
    var b = [];
    for (var j = Math.max(0, i); j < Math.min(log.n, i + size); j++) b.push(j);
    if (b.length) blocks.push(b);
  }
  shuffled(blocks, rand).forEach(function (b2) { idx = idx.concat(b2); });
  return reorder(log, idx);
}
export function reverseLog(log) {
  return reorder(log, log.depth.map(function (_, i) { return log.n - 1 - i; }));
}

// How often scrambled logs, given exactly the same search, score at least as well as the real pair.
export function nullTest(a, b, opt) {
  var o = Object.assign({ runs: 99, block_m: 20, seed: 1 }, opt || {}), rand = rng(o.seed), real = alignLogs(a, b, o), scores = [];
  for (var i = 0; i < o.runs; i++) scores.push(alignLogs(a, shuffleBlocks(b, o.block_m, rand), o).score);
  var beat = scores.filter(function (s) { return s >= real.score; }).length;
  return {
    score: real.score, align: real, p: (beat + 1) / (o.runs + 1), runs: o.runs, block_m: o.block_m,
    nullMedian: quantile(scores, 0.5), null95: quantile(scores, 0.95), reversed: alignLogs(a, reverseLog(b), o).score
  };
}

// Default cutoffs are the plan's for Etom-Emekuya (shale under 35%, porosity over 15%). Its other fields use others.
export function reservoirIntervals(log, opt) {
  var o = Object.assign({ maxShale: 0.35, minPorosity: 0.15, minThick: 3, maxGap: 1 }, opt || {}), out = [], cur = null;
  for (var i = 0; i < log.n; i++) {
    var v = log.raw.VSH[i], p = log.raw.PHIT[i];
    if (!has(v) || !has(p) || v > o.maxShale || p < o.minPorosity) continue;
    if (cur && i - cur.i1 - 1 <= o.maxGap / log.step) cur.i1 = i; else { cur = { i0: i, i1: i }; out.push(cur); }
  }
  return out.filter(function (r) { return (r.i1 - r.i0 + 1) * log.step >= o.minThick; }).map(function (r) {
    return { i0: r.i0, i1: r.i1, top: log.depth[r.i0], base: log.depth[r.i1] + log.step, thick: (r.i1 - r.i0 + 1) * log.step };
  });
}

// Reservoir intervals of A that land on one in B once aligned. overlap is shared length over combined length.
export function matchReservoirs(a, b, path, opt) {
  var o = Object.assign({ minOverlapShare: 0.5 }, opt || {}), RA = reservoirIntervals(a, o), RB = reservoirIntervals(b, o), out = [];
  RA.forEach(function (r) {
    var js = path.filter(function (p) { return p[0] >= r.i0 && p[0] <= r.i1; }).map(function (p) { return p[1]; });
    if (!js.length) return;
    var lo = Math.min.apply(null, js), hi = Math.max.apply(null, js);
    RB.forEach(function (q) {
      var both = Math.min(hi, q.i1) - Math.max(lo, q.i0) + 1, all = Math.max(hi, q.i1) - Math.min(lo, q.i0) + 1;
      if (both > 0 && both / all >= o.minOverlapShare) out.push({ a: r, b: q, overlap: both / all });
    });
  });
  return { a: RA, b: RB, matches: out };
}

// ---------- 2. analog rating ----------

export var RATING_DEFAULTS = {
  basin: "lokichar",
  reach_km: 10,       // distance at which a well's say drops to 61%. Set before testing, about the spacing of the fields; not tuned
  prior: 2,           // the starting view counts as two wells
  maxNearest_km: 15,
  minFields: 3,       // separate fields needed within 2 x reach
  minEvidence: 1,     // refuse on less than one whole well of distance-weighted evidence
  beside_km: 3        // this close to a successful well, the question is appraisal, not exploration
};

export function distanceKm(a, b) {
  var r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2), t = Math.sin((b.lng - a.lng) * r / 2);
  return 12742 * Math.asin(Math.sqrt(s * s + Math.cos(a.lat * r) * Math.cos(b.lat * r) * t * t));
}

// Quantile of a Beta distribution by adding up its density. Midpoints avoid the infinite ends when a or b is below 1.
export function betaQuantile(a, b, q) {
  var N = 4000, c = [], t = 0;
  for (var i = 0; i < N; i++) {
    // x = u^2(3-2u) packs grid points towards 0 and 1, where the density can be steep
    var u = (i + 0.5) / N, x = u * u * (3 - 2 * u);
    t += Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x)) * 6 * u * (1 - u);
    c.push(t);
  }
  for (var k = 0; k < N; k++) if (c[k] >= q * t) { var v = (k + 0.5) / N; return v * v * (3 - 2 * v); }
  return 1;
}

function positioned(wells) { return wells.filter(function (w) { return has(w.lat) && has(w.lng) && w.success !== null; }); }

// One vote per field: two wells on one structure are not two independent tests.
function fieldVotes(at, wells) {
  var by = {};
  wells.forEach(function (w) {
    var d = distanceKm(at, w);
    if (!by[w.field] || d < by[w.field].km) by[w.field] = { field: w.field, name: w.name, km: d, success: w.success, disputed: w.disputed, tvd_m: w.tvd_m };
  });
  return Object.keys(by).map(function (k) { return by[k]; }).sort(function (x, y) { return x.km - y.km; });
}

// Success share by field, pulled towards a half (one imaginary success and one failure) because the count is small.
export function baseRate(wells) {
  var by = {};
  wells.forEach(function (w) { by[w.field] = by[w.field] || w.success; });
  var k = Object.keys(by);
  return (k.filter(function (f) { return by[f]; }).length + 1) / (k.length + 2);
}

// Start from the basin average, then add each field's result, weighted by distance. `share` scales all weights down.
function weigh(votes, base, o, share) {
  var a = o.prior * base, b = o.prior * (1 - base), e = 0;
  votes.forEach(function (v) {
    var w = Math.exp(-v.km * v.km / (2 * o.reach_km * o.reach_km)) * (share === undefined ? 1 : share);
    v.weight = w; e += w;
    if (v.success) a += w; else b += w;
  });
  return { a: a, b: b, rate: a / (a + b), evidence: e };
}

export function rateLocation(input, wells, opt) {
  var o = Object.assign({}, RATING_DEFAULTS, opt || {}), lat = input.lat, lng = input.lng, depth = input.depth_m;
  function no(reason, extra) { return Object.assign({ ok: false, reason: reason }, extra || {}); }
  if (typeof lat !== "number" || typeof lng !== "number" || !isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return no("Enter a latitude and longitude in decimal degrees.");
  if (has(depth) && !(depth > 0)) return no("Target depth must be a positive number of metres.");
  if (input.basin && input.basin !== o.basin) return no("Not enough data. The only wells with known positions are in the South Lokichar Basin in Kenya, and their results say nothing about another basin.");

  var at = { lat: lat, lng: lng }, all = positioned(wells).filter(function (w) { return w.basin === o.basin; });
  var near = all.map(function (w) { return Object.assign({}, w, { km: distanceKm(at, w) }); }).sort(function (x, y) { return x.km - y.km; });
  var expl = all.filter(function (w) { return w.kind === "Exploration"; });
  var votes = fieldVotes(at, expl), base = baseRate(expl), w = weigh(votes, base, o);
  // A well that stopped above the target did not test it. But dropping those wells would be a trap: every dry hole here
  // stopped by 2,025 m while discoveries went deeper, so the rate would jump towards 100% for no geological reason.
  // Instead keep all the results and shrink their total weight, which widens the range and pulls it to the average.
  var tested = has(depth) ? fieldVotes(at, expl.filter(function (x) { return x.tvd_m >= depth; })) : votes;
  if (has(depth) && w.evidence > 0) w = weigh(votes, base, o, Math.min(1, weigh(tested, base, o).evidence / w.evidence));
  var inReach = tested.filter(function (v) { return v.km <= 2 * o.reach_km; }).length;
  var ctx = { nearest: near.slice(0, 6), votes: votes, evidence: w.evidence };
  if (!near.length || near[0].km > 3 * o.reach_km) return no("Not enough data. There is no well with a known position within " + 3 * o.reach_km + " km.");
  if (!tested.length || tested[0].km > o.maxNearest_km || inReach < o.minFields || w.evidence < o.minEvidence) {
    return no("Not enough data. Too few exploration wells " + (has(depth) ? "reached that depth " : "") + "close to this point.", ctx);
  }
  var beside = near.filter(function (n) { return n.success && n.km <= o.beside_km; })[0];
  return Object.assign(ctx, {
    ok: true, rate: w.rate, low: betaQuantile(w.a, w.b, 0.1), high: betaQuantile(w.a, w.b, 0.9), base: base, inReach: inReach,
    fieldsNear: votes.filter(function (v) { return v.km <= 2 * o.reach_km; }).length,
    beside: beside ? beside.field : null,
    appraisalNear: near.filter(function (n) { return n.kind === "Appraisal" && n.km <= o.reach_km; }).length
  });
}

// ---------- validation of the rating ----------

function meanSq(rows, k) { return sum(rows.map(function (r) { return (r[k] - r.y) * (r[k] - r.y); })) / rows.length; }

// Predict each exploration well with its whole field removed. The average it is compared with is computed
// from the same remaining wells, so neither side sees the answer. Refusal rules are off so every well is scored.
export function leaveFieldOut(wells, opt) {
  var o = Object.assign({}, RATING_DEFAULTS, opt || {});
  var expl = positioned(wells).filter(function (w) { return w.kind === "Exploration"; });
  return expl.map(function (w) {
    var rest = expl.filter(function (x) { return x.field !== w.field; }), base = baseRate(rest);
    return { name: w.name, field: w.field, y: w.success ? 1 : 0, p: weigh(fieldVotes(w, rest), base, o).rate, base: base };
  });
}

export function validateRating(wells, opt) {
  var o = Object.assign({ draws: 2000, seed: 7 }, opt || {}), rows = leaveFieldOut(wells, o), rand = rng(o.seed);
  var fields = rows.map(function (r) { return r.field; }).filter(function (f, i, a) { return a.indexOf(f) === i; });
  var brier = meanSq(rows, "p"), base = meanSq(rows, "base"), diffs = [], models = [], bases = [], better = 0, i;
  for (i = 0; i < o.draws; i++) { // resample whole fields, not wells
    var pick = [];
    fields.forEach(function () { var f = fields[Math.floor(rand() * fields.length)]; pick = pick.concat(rows.filter(function (r) { return r.field === f; })); });
    var m = meanSq(pick, "p"), b = meanSq(pick, "base");
    models.push(m); bases.push(b); diffs.push(m - b);
  }
  // Deal the outcomes out to the fields at random: how often does distance look this useful by luck?
  var first = {};
  wells.forEach(function (w) { if (w.kind === "Exploration" && !(w.field in first)) first[w.field] = w.success; });
  for (i = 0; i < o.draws; i++) {
    var dealt = shuffled(fields.map(function (f) { return first[f]; }), rand), map = {};
    fields.forEach(function (f, k) { map[f] = dealt[k]; });
    var fake = leaveFieldOut(wells.map(function (w) { return w.field in map ? Object.assign({}, w, { success: map[w.field] }) : w; }), o);
    if (meanSq(fake, "p") - meanSq(fake, "base") <= brier - base + 1e-12) better++;
  }
  return {
    rows: rows, n: rows.length, fields: fields.length, successes: sum(rows.map(function (r) { return r.y; })), brier: brier, brierBase: base,
    brierCI: [quantile(models, 0.05), quantile(models, 0.95)], baseCI: [quantile(bases, 0.05), quantile(bases, 0.95)],
    diff: brier - base, diffCI: [quantile(diffs, 0.05), quantile(diffs, 0.95)], p: (better + 1) / (o.draws + 1)
  };
}

// A stretched, shifted, noisy copy of a log. Used to check that the method can find a match when one exists.
export function distortedCopy(log, noise, rand) {
  var idx = [], amp = 4 + rand() * 4, off = 10 + rand() * 20;
  for (var i = 0; i < log.n; i++) {
    var j = Math.round(i + off + amp * Math.sin(i / 40));
    if (j >= 0 && j < log.n) idx.push(j);
  }
  var out = reorder(log, idx);
  out.n = idx.length;
  out.depth = log.depth.slice(0, idx.length);
  Object.keys(out.z).forEach(function (c) {
    out.z[c] = out.z[c].map(function (v) {
      return v === null ? null : v + noise * Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
    });
  });
  return out;
}
