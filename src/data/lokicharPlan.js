// South Lokichar Field Development Plan, revision 6.2 (Gulf Energy, 2025), published by the Kenyan Parliament.
// Every number here is from the plan unless it sits under `tuned`.
export const LOKICHAR = {
  source: "https://parliament.go.ke/sites/default/files/2025-11/South%20Lokichar%20Field%20Development%20Plan%20Rev%206.2%20(1)_0.pdf",
  checked: "2026-12-28",
  firstYear: 2026, endOfLicence: 2051, phase2: 2031,
  // Table 11-4, new wells per year (producers and injectors). `reused` are the five older wells in phase 1.
  // Table 6-2, recoverable oil over field life in million barrels: low (1C), middle (2C), high (3C).
  fields: [
    { id: "Ngamia", block: "T6", reused: 2, oil: [103.9, 161.9, 262.2], wells: [[2026, 5], [2027, 17], [2031, 48], [2032, 45], [2033, 47], [2034, 45], [2035, 7]] },
    { id: "Amosing", block: "T6", reused: 3, oil: [46.4, 71.9, 114.1], wells: [[2026, 7], [2027, 8], [2028, 6], [2031, 16], [2032, 23], [2033, 23], [2034, 18]] },
    { id: "Twiga", block: "T7", reused: 0, oil: [8.3, 18.3, 41.7], wells: [[2035, 21], [2036, 22], [2037, 13]] },
    { id: "Ekales", block: "T7", reused: 0, oil: [2.3, 8.5, 32.0], wells: [[2037, 24], [2038, 24], [2039, 4]] },
    { id: "Agete", block: "T7", reused: 0, oil: [17.1, 36.8, 79.1], wells: [[2038, 48], [2039, 48], [2040, 46], [2041, 6]] },
    { id: "Etom Auwerwer", block: "T7", reused: 0, oil: [9.8, 18.5, 34.7], wells: [[2041, 18], [2042, 24], [2043, 25], [2044, 10], [2045, 7]] },
    { id: "Etom Lokone", block: "T7", reused: 0, oil: [36.0, 80.0, 173.2], wells: [[2039, 20], [2040, 29], [2041, 48], [2042, 49], [2043, 49], [2044, 46], [2045, 9]] }
  ],
  // Table 12-4 revenue divided by $56.50 a barrel ($60 less the plan's $3.50 discount), million barrels a year.
  planOutput: { 2026: 0.29, 2027: 4.04, 2028: 6.83, 2029: 6.80, 2030: 5.71, 2031: 5.18, 2032: 16.64, 2033: 18.25, 2034: 18.25, 2035: 18.25, 2036: 18.30, 2037: 18.13, 2038: 17.91, 2039: 17.51, 2040: 17.21 },
  planToLicenceEnd: 325.9,  // Table 6-2
  capPhase1: 18660,         // barrels a day. Table 12-3, 2028. Plant size is 20,000
  capPhase2: 50000,         // from 2032, when the main plant is running
  producerShare: 0.5,       // one water injector per producer
  daysPerWell: 14,          // 7.1.8, with allowance for delays
  waterMakeUp: 75000,       // barrels a day, Table 8-2, phase 2 peak
  // Not in the plan. Chosen so that the planner follows the plan's own yearly output.
  tuned: { b: 0.5, di: 0.03, life: 360, delay: 4, quality: 0.6 },
  // Money, in real US dollars.
  money: {
    price: 60, discount: 3.5, transport: 20,  // 12.2.1, 12.2.7
    fees: 1.2e6,                               // a year, Table 12-4
    // Fitted to Table 12-2 (within 6% every year from 2031): new wells, then upkeep of every older well.
    perWell: 4.72e6, upkeep: 0.071e6,
    padsAndPipes: 0.44e6,                      // per phase 2 well: well pads plus infrastructure, Table 11-2 over 862 wells
    phase1Site: 55.6e6,                        // 2026: plant, infrastructure, owner's costs, exploration
    plant2: 197e6,                             // main plant for 50,000 barrels a day, 2031
    exploration2: 8.75e6, exploration2Years: 8,
    decommissioning: 0.06,                     // share of project capex, section 8; saved over the last 14 years
    opexFirst: 3.7e6, opexPhase1: 88e6,        // Table 12-3, a year
    opexPhase2: 58.7e6, opexPhase2Growth: 0.95e6,
    // Not published. At $60 oil the plan's own government income ($0.92bn) needs at least about $2.2bn of past spending
    // still to be recovered. No audited figure exists (Auditor-General, February 2026).
    pastCosts: 2.5e9
  },
  // Production sharing terms, Table 12-1. `approved` was signed in November 2025 and ratified by Parliament on 25 February 2026.
  // Windfall trigger: $50 in 2007 money, raised by US consumer prices (210.2 in November 2007, 336.0 in November 2026).
  terms: {
    approved: { all: { ceiling: 0.85, tiers: [[20000, 0.5], [50000, 0.6], [100000, 0.65], [150000, 0.7], [1e9, 0.75]], windfall: 0.26, trigger: 80 } },
    old: {
      T6: { ceiling: 0.55, tiers: [[20000, 0.55], [50000, 0.6], [100000, 0.63], [150000, 0.68], [1e9, 0.78]], windfall: 0.26, trigger: 80 },
      T7: { ceiling: 0.65, tiers: [[20000, 0.5], [50000, 0.6], [100000, 0.65], [150000, 0.7], [1e9, 0.75]], windfall: 0.2, trigger: 80 }
    }
  },
  // Table 12-4, $ million: what the plan shows for 2026 to 2040. The government column follows the old terms.
  planCash: { opex: [3.7, 87.3, 88.0, 88.1, 88.2, 88.6, 59.3, 60.7, 61.7, 62.2, 62.8, 64.6, 65.5, 65.7, 66.3], capex: [112.9, 119.5, 28.7, 4.8, 5.5, 534.9, 369.1, 379.3, 350.7, 173.5, 144.9, 230.0, 409.1, 414.0, 431.1], government: [0.4, 36.5, 61.7, 61.4, 51.5, 46.8, 151.0, 166.5, 166.5, 159.8, 155.2, 153.6, 143.8, 134.1, 128.1] }
};
