// South Lokichar Field Development Plan, revision 6.2 (Gulf Energy, 2025), published by the Kenyan Parliament.
// Every number here is from the plan unless it sits under `tuned`.
export const LOKICHAR = {
  source: "https://parliament.go.ke/sites/default/files/2025-11/South%20Lokichar%20Field%20Development%20Plan%20Rev%206.2%20(1)_0.pdf",
  checked: "2026-12-28",
  firstYear: 2026, endOfLicence: 2051, phase2: 2031,
  // Table 11-4, new wells per year (producers and injectors). `reused` are the five older wells in phase 1.
  // Table 6-2, recoverable oil over field life in million barrels: low (1C), middle (2C), high (3C).
  fields: [
    { id: "Ngamia", reused: 2, oil: [103.9, 161.9, 262.2], wells: [[2026, 5], [2027, 17], [2031, 48], [2032, 45], [2033, 47], [2034, 45], [2035, 7]] },
    { id: "Amosing", reused: 3, oil: [46.4, 71.9, 114.1], wells: [[2026, 7], [2027, 8], [2028, 6], [2031, 16], [2032, 23], [2033, 23], [2034, 18]] },
    { id: "Twiga", reused: 0, oil: [8.3, 18.3, 41.7], wells: [[2035, 21], [2036, 22], [2037, 13]] },
    { id: "Ekales", reused: 0, oil: [2.3, 8.5, 32.0], wells: [[2037, 24], [2038, 24], [2039, 4]] },
    { id: "Agete", reused: 0, oil: [17.1, 36.8, 79.1], wells: [[2038, 48], [2039, 48], [2040, 46], [2041, 6]] },
    { id: "Etom Auwerwer", reused: 0, oil: [9.8, 18.5, 34.7], wells: [[2041, 18], [2042, 24], [2043, 25], [2044, 10], [2045, 7]] },
    { id: "Etom Lokone", reused: 0, oil: [36.0, 80.0, 173.2], wells: [[2039, 20], [2040, 29], [2041, 48], [2042, 49], [2043, 49], [2044, 46], [2045, 9]] }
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
  tuned: { b: 0.5, di: 0.03, life: 360, delay: 4, quality: 0.6 }
};
