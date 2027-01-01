// African licensing rounds. Checked by hand; edit this file to update a round.
//
// Status is worked out from the dates (see roundStatus), so a round closes itself when its deadline passes.
//   stage   "dated"    the regulator or its adviser has published a timetable
//           "planned"  announced, but no opening or closing date yet
//           "direct"   no bidding: companies apply and negotiate at any time
//           "unclear"  promoted, but no evidence it formally opened
//   steps   dated milestones. bid: true marks a date by which a bidder must act.
//   changes what moved and when, newest first
//   checked the day a person last confirmed the entry against its sources
//   proof   "official" when the key dates were read on the regulator's own page, otherwise "press"
//   basins  ids from basins.js. Regional links, not block outlines.

export const ROUNDS = [
  {
    id: "libya-tunisia-2026", name: "Joint Oil Block and Zarat round", country: "Libya-Tunisia joint zone", countries: ["Libya", "Tunisia"], agency: "Joint Oil (adviser: Moyes & Co.)",
    stage: "dated", blocks: 2, offer: "Two packages: exploration of the 3,000 km² Joint Oil Block (80 to 120 m water), and development of the Zarat discovery.",
    steps: [
      { date: "2026-09-07", label: "Round opened" },
      { date: "2026-12-31", label: "Round and data access close", bid: true },
      { date: "2027-01-08", label: "Bids due", bid: true },
      { date: "2027-02-26", label: "Winners notified by" },
      { date: "2027-04-30", label: "Awards expected by" }
    ],
    terms: ["Exploration package: EPSA", "Zarat package: DPSA with unitisation and unit operating agreements"],
    changes: [{ date: "2026-08", text: "Rescheduled. The May timetable had bids due 1 December 2026." }],
    basins: ["pelagian"], checked: "2027-01-01", proof: "official",
    sources: [{ label: "Joint Oil press release (PDF)", url: "https://joint-oil.com/wp-content/uploads/2026/08/Joint-and-Moyes-Press-Release-11-August-2026.pdf", official: true }, { label: "energy-pedia, 22 Oct 2026", url: "https://www.energy-pedia.com/news/tunisia/joint-oil-provides-update-on-launched-bid-round-for-zarat-development-and-joint-oil-block-exploration-205778" }, { label: "Libya Herald, Aug 2026", url: "https://libyaherald.com/2026/08/libyan-tunisian-joint-oil-announces-new-bid-round-schedule-for-zarat-development-and-joint-oil-block-exploration-acreage" }]
  },
  {
    id: "nigeria-2026", name: "Nigeria 2026 Licensing Round", country: "Nigeria", countries: ["Nigeria"], agency: "NUPRC",
    stage: "dated", blocks: 40, offer: "17 onshore, 14 shallow-water and 9 deep offshore blocks.",
    steps: [
      { date: "2026-11-20", label: "Registration opened" },
      { date: "2026-12-16", label: "Pre-bid conference, Lagos" },
      { date: "2027-01-15", time: "4:30 pm Lagos", label: "Registration closes", bid: true },
      { date: "2027-02-01", label: "Prequalified applicants notified" },
      { date: "2027-02-02", label: "Data access and bidding open" },
      { date: "2027-04-15", label: "Bids due (prequalified companies only)", bid: true, gated: true },
      { date: "2027-05-07", label: "Commercial bid conference and winners" }
    ],
    terms: ["Registration fee: US$10,000", "Bid application fee: US$25,000 per bid", "Signature bonus: US$3 to 7 million per block", "Bid guarantee: 5% of the proposed signature bonus", "No more than two blocks per applicant"],
    changes: [], basins: ["niger_delta"], checked: "2027-01-01", proof: "official",
    sources: [{ label: "NUPRC guidelines (PDF)", url: "https://br2026.nuprc.gov.ng/media/i5fdecf3/2026-guidelines-review-2111206-upload-pdf_final.pdf", official: true }, { label: "allAfrica, 16 Dec 2026", url: "https://allafrica.com/stories/202612170090.html" }]
  },
  {
    id: "algeria-2026", name: "Algeria Bid Round 2026", country: "Algeria", countries: ["Algeria"], agency: "ALNAFT",
    stage: "dated", blocks: 7, offer: "El Borma II, El M'Zaid North, Illizi Central I, East Bordj Omar Driss I, El Hadjira III, Touggourt South and El Benoud East.",
    steps: [
      { date: "2026-04-19", label: "Round launched" },
      { date: "2026-11-30", label: "Data room access due to end" },
      { date: "2027-01-25", label: "Bids due and opened", bid: true },
      { date: "2027-03", label: "Contract signing expected" }
    ],
    terms: ["Hydrocarbon contracts with Sonatrach"],
    changes: [{ date: "2026-12-23", text: "ALNAFT repeated the 25 January deadline and said companies can still take part." }, { date: "2026-10-18", text: "Bid deadline moved from 26 November 2026 to 25 January 2027. ALNAFT's launch page still shows the old date." }],
    basins: ["ghadames", "illizi"], checked: "2027-01-01", proof: "official",
    sources: [{ label: "ALNAFT, 24 Dec 2026 notice", url: "https://www.alnaft.dz/algeria-bid-round-2026-technical-data-access-presentations/", official: true }, { label: "ALNAFT, extension notice", url: "https://www.alnaft.dz/algeria-bid-round-2026-extension-of-data-room-access-and-postponement-of-the-bid-submission-deadline/", official: true }, { label: "ALNAFT, launch", url: "https://www.alnaft.dz/official-launch-of-the-algeria-bid-round-2026-by-alnaft/", official: true }, { label: "Algérie Eco, 5 Oct 2026 (signing date)", url: "https://algerie-eco.com/2026/10/05/algeria-bid-round-2026-la-signature-des-contrats-prevue-en-mars-2027/" }]
  },
  {
    id: "liberia-2026", name: "Liberia 2026 Direct Negotiation Round", country: "Liberia", countries: ["Liberia"], agency: "LPRA",
    stage: "dated", blocks: 15, offer: "12 blocks in the Liberia Basin (LB-1, 2, 3, 7, 12, 13, 14, 18, 19, 20, 21, 23) and 3 in the Harper Basin (LB-25, 28, 33).",
    steps: [
      { date: "2026-10-14", label: "Round launched, Cape Town" },
      { date: "2027-04-15", label: "Letters of intent due", bid: true }
    ],
    terms: ["Direct negotiation block by block, not a sealed-bid auction", "Prequalification on financial, technical and offshore experience"],
    changes: [], basins: ["liberia"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "LPRA round page", url: "https://lpra.gov.lr/liberia-2026-licensing-round/", official: true }, { label: "Ecofin Agency, 15 Oct 2026 (deadline)", url: "https://www.ecofinagency.com/news-industry/1510-59814-liberia-offers-15-offshore-oil-blocks-after-eight-contracts-signed-in-previous-licensing-round" }]
  },
  {
    id: "cameroon-2026", name: "Cameroon 2026-2027 Licensing Round", country: "Cameroon", countries: ["Cameroon"], agency: "SNH",
    stage: "dated", blocks: 6, offer: "Ndian River and Bakassi (Rio del Rey), Kombe-Nsepe and Bomono (Douala/Kribi-Campo), Zina and Makary (Logone Birni).",
    steps: [
      { date: "2026-10-12", label: "Round launched" },
      { date: "2027-05-16", label: "Data consultation ends", bid: true },
      { date: "2027-05-28", time: "noon Yaoundé", label: "Proposals due", bid: true },
      { date: "2027-06-25", label: "Results published" }
    ],
    terms: ["Concession, production sharing or risk service contract", "First exploration period: up to 5 years for Ndian River and Bakassi, up to 3 for the others", "Signature bonus optional"],
    changes: [], basins: ["niger_delta", "douala", "chad_termit"], checked: "2027-01-01", proof: "official",
    sources: [{ label: "SNH notice (PDF)", url: "https://www.snh.cm/wp-content/uploads/2026/10/AMI_Licensing_Round_06_Blocs_2026_-VA-3.pdf", official: true }]
  },
  {
    id: "egypt-egas-2026", name: "Egypt EGAS 2026 Bid Round", country: "Egypt", countries: ["Egypt"], agency: "EGAS",
    stage: "dated", blocks: 8, offer: "Mediterranean, Nile Delta and North Sinai: five offshore and three onshore blocks.",
    steps: [{ date: "2026-08-11", label: "Round opened" }, { date: "2026-12-14", time: "noon Cairo", label: "Bids due", bid: true }],
    terms: ["Production sharing agreement"], changes: [], basins: ["nile_delta"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "Egypt Oil & Gas, Nov 2026", url: "https://egyptoil-gas.com/news/egypt-extends-international-oil-gas-bid-round-deadline/" }, { label: "MEES, 6 Nov 2026", url: "https://www.mees.com/2026/11/6/news-in-brief/egpc-extends-exploration-bid-deadline/97a60270-d9ec-11f1-9af1-a1d668752593" }]
  },
  {
    id: "egypt-egpc-2026", name: "Egypt EGPC 2026 Bid Round", country: "Egypt", countries: ["Egypt"], agency: "EGPC",
    stage: "dated", blocks: 6, offer: "Six blocks across the Western Desert, Gulf of Suez and Sinai.",
    steps: [{ date: "2026-08-11", label: "Round opened" }, { date: "2026-12-14", time: "noon Cairo", label: "Bids due", bid: true }],
    terms: ["Production sharing agreement"], changes: [{ date: "2026-11-01", text: "Bid deadline moved from 11 November to 14 December 2026." }], basins: ["w_desert", "gulf_suez"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "Egypt Oil & Gas, Nov 2026", url: "https://egyptoil-gas.com/news/egypt-extends-international-oil-gas-bid-round-deadline/" }, { label: "MEES, 6 Nov 2026", url: "https://www.mees.com/2026/11/6/news-in-brief/egpc-extends-exploration-bid-deadline/97a60270-d9ec-11f1-9af1-a1d668752593" }]
  },
  {
    id: "eqguinea-2026", name: "EG Ronda 2026", country: "Equatorial Guinea", countries: ["Equatorial Guinea"], agency: "Ministry of Hydrocarbons, Mines and Electricity",
    stage: "direct", when: "Until further notice", blocks: 12, offer: "Companies can apply and negotiate directly for EG-03, EG-04, EG-12, EG-19, EG-21, EG-26, W, S, A1, A2, A3 and A4.",
    steps: [], terms: ["Direct negotiation with the government, not a sealed-bid auction"], changes: [{ date: "2026-10", text: "The official site lists 12 blocks for direct talks. A 24-block bid round had been promoted for April to November 2026, but we found no deadline for it." }], basins: ["niger_delta", "douala"], checked: "2027-01-01", proof: "official",
    sources: [{ label: "EGRonda official site", url: "https://egronda.com/", official: true }, { label: "Rio Times, updated 8 Nov 2026", url: "https://www.riotimesonline.com/equatorial-guinea-oil-licensing-round-government-2026/" }]
  },
  {
    id: "kenya-2027", name: "Kenya exploration round", country: "Kenya", countries: ["Kenya"], agency: "EPRA",
    stage: "planned", when: "Early 2027", blocks: 10, offer: "About 10 blocks, after regulatory changes are finalised.",
    steps: [], terms: [], changes: [{ date: "2026-09", text: "Now under consideration for early 2027. It was first announced for September 2025." }], basins: ["lamu", "anza"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "Energy Intelligence, Sept 2026", url: "https://www.energyintel.com/000001a0-afd1-d40c-ada0-bfdb528b0000" }]
  },
  {
    id: "somalia-2027", name: "Somalia competitive round", country: "Somalia", countries: ["Somalia"], agency: "Somali Petroleum Authority",
    stage: "planned", when: "2027", blocks: null, offer: "Block list not published.",
    steps: [], terms: [], changes: [{ date: "2026-12", text: "Postponed to 2027. Launch had been due by the end of September 2026." }], basins: ["somalia_coast", "mudugh"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "Horseed Media, Dec 2026 (citing the IMF)", url: "https://horseedmedia.net/somalia-postpones-oil-and-gas-licensing-round-to-2027-amid-exploration-delays/428934/" }]
  },
  {
    id: "tanzania-5", name: "Tanzania fifth licensing round", country: "Tanzania", countries: ["Tanzania"], agency: "PURA",
    stage: "planned", when: "No date set", blocks: 26, offer: "23 Indian Ocean blocks and 3 in Lake Tanganyika.",
    steps: [], terms: ["Waiting on Cabinet approval of a revised model production sharing agreement"], changes: [{ date: "2026-05", text: "Still waiting on the model agreement. It was first due to open in March 2025, then May 2025." }], basins: ["tz_deep", "tanganyika"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "DoingBusiness Tanzania, 17 May 2026", url: "https://doingbusiness.co.tz/tanzania-moves-closer-to-fifth-licensing-round-for-oil-and-gas-exploration" }]
  },
  {
    id: "uganda-3", name: "Uganda third licensing round", country: "Uganda", countries: ["Uganda"], agency: "Ministry of Energy and Mineral Development",
    stage: "planned", when: "By June 2027", blocks: null, offer: "New blocks in the Albertine Graben and frontier basins.",
    steps: [], terms: [], changes: [{ date: "2026-04", text: "Now planned for the 2026/27 financial year. It was first planned for 2025/26." }], basins: ["albertine_ug"], checked: "2027-01-01", proof: "official",
    sources: [{ label: "Ministry of Energy, May 2026", url: "https://memd.go.ug/media/news/status-of-petroleum-products-supply-and-other-key-developments", official: true }]
  },
  {
    id: "libya-2027", name: "Libya next international round", country: "Libya", countries: ["Libya"], agency: "National Oil Corporation",
    stage: "planned", when: "2027", blocks: null, offer: "Discovered, undeveloped and marginal fields, with an exploration round to follow in early 2028.",
    steps: [], terms: [], changes: [], basins: ["sirte", "murzuq", "hamra"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "World Oil, 25 Nov 2026", url: "https://www.worldoil.com/news/2026/11/25/libya-s-noc-plans-2027-bid-round-for-undeveloped-fields-exploration-round-in-2028/" }]
  },
  {
    id: "angola-2027", name: "Angola new concession system", country: "Angola", countries: ["Angola"], agency: "ANPG",
    stage: "planned", when: "From 2027, if approved", blocks: 100, blocksPlus: true, offer: "Faster awards of more than 100 blocks, mostly on land, would replace multi-year rounds. The plan was due for approval by the end of 2026; we found no report that it had passed.",
    steps: [], terms: [], changes: [], basins: ["lower_congo", "kwanza", "namibe"], checked: "2027-01-01", proof: "press",
    sources: [{ label: "Ecofin Agency, 18 Oct 2026", url: "https://www.ecofinagency.com/news/1810-59875-angola-plans-major-shake-up-of-oil-and-gas-licensing-rules" }, { label: "Oil Monster, Oct 2026", url: "https://www.oilmonster.com/article/angola-plans-faster-oil-awards-opens-100-blocks/8699" }]
  }
];

export const STALE_DAYS = 21;

export const STATUS = {
  open: { label: "Open", color: "#34d399" },
  prequalified: { label: "Prequalified bidders only", color: "#60a5fa" },
  upcoming: { label: "Opens soon", color: "#60a5fa" },
  direct: { label: "Direct talks, no deadline", color: "#34d399" },
  closed: { label: "Closed, awaiting results", color: "#9aa3aa" },
  past: { label: "Finished", color: "#9aa3aa" },
  planned: { label: "Planned", color: "#fbbf24" },
  unclear: { label: "Unconfirmed", color: "#f87171" }
};

// Dates are calendar days. "2027-03" means some time that month, so it counts as its last day.
function dayNumber(s) {
  const p = s.split("-").map(Number);
  return Math.round((p.length === 3 ? Date.UTC(p[0], p[1] - 1, p[2]) : Date.UTC(p[0], p[1], 0)) / 864e5);
}

export function today(now) {
  const d = now || new Date();
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
}

export function daysTo(date, now) { return dayNumber(date) - today(now); }

export function fmtDay(s) {
  const p = s.split("-").map(Number);
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][p[1] - 1];
  return (p[2] ? p[2] + " " : "") + m + " " + p[0];
}

// { status, next }: next is the date a bidder has to act on. On deadline day the round still counts as open.
export function roundStatus(r, now) {
  if (r.stage !== "dated") return { status: r.stage, next: null };
  const next = r.steps.find((s) => s.bid && daysTo(s.date, now) >= 0) || null;
  if (daysTo(r.steps[0].date, now) > 0) return { status: "upcoming", next: r.steps[0] };
  if (next) return { status: next.gated ? "prequalified" : "open", next };
  const last = r.steps[r.steps.length - 1];
  return { status: !last.bid && daysTo(last.date, now) < 0 ? "past" : "closed", next: null };
}

export function isStale(r, now) { return -daysTo(r.checked, now) > STALE_DAYS; }

const ORDER = ["open", "prequalified", "upcoming", "direct", "planned", "unclear", "closed", "past"];

// Open rounds first, soonest deadline on top.
export function sortedRounds(now) {
  return ROUNDS.map((r) => ({ ...r, ...roundStatus(r, now) })).sort((a, b) =>
    ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.next && b.next ? dayNumber(a.next.date) - dayNumber(b.next.date) : 0));
}

// Calendar file with the dates still ahead, and a reminder a week before each date a bidder must act on.
export function toIcs(rounds, now) {
  const esc = (t) => t.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const ymd = (n) => new Date(n * 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  // Calendar lines may be at most 75 bytes; longer ones continue on a line that starts with a space.
  const fold = (line) => {
    const out = [];
    let cur = "", size = 0;
    for (const ch of line) {
      const b = new TextEncoder().encode(ch).length;
      if (size + b > 74) { out.push(cur); cur = " "; size = 1; }
      cur += ch; size += b;
    }
    return out.concat(cur).join("\r\n");
  };
  const stamp = (now || new Date()).toISOString().replace(/[-:]|\.\d+/g, "");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GeoIndex//Licensing rounds//EN"];
  for (const r of rounds) for (const s of r.steps) {
    if (s.date.length !== 10 || daysTo(s.date, now) < 0) continue;
    lines.push("BEGIN:VEVENT", `UID:${r.id}-${s.date}@ulwazidata.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${ymd(dayNumber(s.date))}`, `DTEND;VALUE=DATE:${ymd(dayNumber(s.date) + 1)}`,
      `SUMMARY:${esc(`${r.name}: ${s.label}`)}`,
      `DESCRIPTION:${esc(`${s.time ? "Cut-off " + s.time + ". " : ""}Checked ${fmtDay(r.checked)}. Dates move: confirm with ${r.agency} before relying on this.\n${r.sources[0].url}`)}`);
    if (s.bid) lines.push("BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-P7D", `DESCRIPTION:${esc(`${r.name}: ${s.label} in one week`)}`, "END:VALARM");
    lines.push("END:VEVENT");
  }
  return lines.concat("END:VCALENDAR").map(fold).join("\r\n") + "\r\n";
}
