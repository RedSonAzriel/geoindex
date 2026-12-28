// What a basin's oil and gas range actually represents. Shown next to every number so that undiscovered,
// in-place and screening volumes are never read as the same thing.
export var EST = {
  undiscovered: { label: "USGS undiscovered", color: "#34d399", text: "USGS estimate of undiscovered, technically recoverable resources (F95 / F50 / F5). Excludes volumes already found." },
  in_place: { label: "Gas in place", color: "#fbbf24", text: "Gas in place from discoveries. Recoverable volume is lower." },
  screening: { label: "Screening range", color: "#94a3b8", text: "GeoIndex screening range, not traced to a published assessment table. Treat as indicative only." },
  none: { label: "No estimate", color: "#64748b", text: "No published assessment is loaded for this basin. Blank means unknown, not zero." }
};

export function estOf(b) { return EST[b.est] || EST.screening; }

export function num(v) { return v === null || v === undefined ? "\u2014" : v.toLocaleString(); }

// A basin belongs to its lead country and to every country it extends into.
export function inCountry(b, c) { return b.country === c || (b.also || []).indexOf(c) >= 0; }
