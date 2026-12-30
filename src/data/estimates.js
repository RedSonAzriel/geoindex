// What a basin's oil and gas range actually represents. Shown next to every number so that undiscovered,
// in-place and screening volumes are never read as the same thing.
export var EST = {
  undiscovered: { label: "USGS undiscovered", color: "#34d399", text: "USGS estimate of undiscovered, technically recoverable resources (F95 / F50 / F5). Excludes volumes already found." },
  in_place: { label: "Gas in place", color: "#fbbf24", text: "Gas in place from discoveries. Recoverable volume is lower." },
  contingent: { label: "Discovered, recoverable", color: "#60a5fa", text: "Contingent resources (1C / 2C / 3C): already discovered and recoverable, but not yet booked as reserves. Excludes anything still undiscovered." },
  screening: { label: "Screening range", color: "#9aa3aa", text: "GeoIndex screening range, not traced to a published assessment table. Treat as indicative only." },
  none: { label: "No estimate", color: "#9aa3aa", text: "No published low, mid and high range was found for this basin as a whole. Figures for single fields or licences are listed below where we have them. Blank means unknown, not zero." }
};

export function estOf(b) { return EST[b.est] || EST.screening; }

// Column names for the low, mid and high case.
export function cases(b) {
  return b.est === "undiscovered" ? ["F95", "F50", "F5"] : b.est === "contingent" ? ["1C", "2C", "3C"] : ["P90", "P50", "P10"];
}

export function num(v) { return v === null || v === undefined ? "\u2014" : v.toLocaleString(); }

// A basin belongs to its lead country and to every country it extends into.
export function inCountry(b, c) { return b.country === c || (b.also || []).indexOf(c) >= 0; }
