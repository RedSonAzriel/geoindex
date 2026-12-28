// Surface positions of the 41 wells in Appendix A (page 286) of the South Lokichar Field Development Plan, September 2025.
// Read by eye from an enlarged low-resolution image of the page. Every latitude/longitude was then checked against the
// X/Y columns of the same table (they agree as WGS84 / UTM zone 36N, which the plan itself does not state).
// 33 of 41 agree within 5 m and all within 60 m, after repairing these printing errors in X/Y, never in latitude/longitude:
//   - a lost decimal point (8070546.0 is 807054.6): Ngamia-1/1A, Emong-1, Ngamia-3, Ngamia-4, Amosing-3 and Ekales-2 (X),
//     Ekales-1 and Ngamia-10 (Y);
//   - Twiga-2 X is printed 801452.9, 1,000 m off its own longitude and off Twiga-2A at the same site. 800452.9 is used.
// These are SURFACE positions. Deviated wells reach the reservoir some distance away, which the table does not give.
//
// Loperot-1 (1992) is the fifteenth exploration well in the basin. The plan gives no coordinates, so its position is null.
// Columns: name, field, kind, result (table wording), latitude and longitude as "deg min sec", true vertical depth m, X m, Y m (repaired)
// field: Emekuya-1 is in the Etom field in the plan's text. Etiir-1 is its own prospect.

export var LOCATIONS_SOURCE = {
  name: "South Lokichar Field Development Plan, September 2025, Appendix A (Parliament of Kenya)",
  url: "https://parliament.go.ke/sites/default/files/2025-11/South%20Lokichar%20Field%20Development%20Plan%20Rev%206.2%20(1)_0.pdf",
  page: 286
};

var ROWS = [
  ["Ngamia-1/1A", "Ngamia", "Exploration", "Oil Discovery", "2 12 26.50", "35 45 37.40", 2336, 807054.6, 244266.3],
  ["Twiga South-1", "Twiga", "Exploration", "Oil Discovery", "2 24 10.88", "35 42 57.43", 3250, 802067.2, 265908.2],
  ["Etuko-1", "Etuko", "Exploration", "Oil Discovery", "2 23 53.80", "35 50 37.10", 3097, 816280.5, 265411.1],
  ["Ekales-1", "Ekales", "Exploration", "Oil Discovery", "2 19 25.201", "35 42 11.50", 2554, 800664.2, 257124.3],
  ["Agete-1", "Agete", "Exploration", "Oil Discovery", "2 27 52.26", "35 41 17.78", 1930, 798972.6, 272706.5],
  ["Amosing-1", "Amosing", "Exploration", "Oil Discovery", "2 09 37.99", "35 48 15.57", 2531, 811955.8, 239097.1],
  ["Ewoi-1", "Ewoi", "Exploration", "Oil Discovery", "2 24 05.43", "35 52 45.85", 1911, 820261.2, 265777.8],
  ["Emong-1", "Emong", "Exploration", "Dry Hole", "2 13 20.46", "35 42 46.20", 1394, 801794.7, 245886.9],
  ["Etuko-2/2A", "Etuko", "Appraisal", "Oil", "2 23 53.801", "35 50 37.07", 649, 816279.8, 265405.1],
  ["Twiga-2", "Twiga", "Appraisal", "Oil", "2 24 10.57", "35 42 05.22", 2099, 800452.9, 265895.5],
  ["Twiga-2A", "Twiga", "Appraisal", "Oil", "2 24 10.57", "35 42 05.22", 2301, 800452.9, 265895.5],
  ["Ngamia-2", "Ngamia", "Appraisal", "Oil/Gas", "2 13 03.05", "35 44 54.16", 1921, 805716.0, 245387.1],
  ["Ekunyuk-1", "Ekunyuk", "Exploration", "Oil Discovery", "2 16 35.51", "35 55 30.421", 1801, 825379.2, 251956.6],
  ["Agete-2", "Agete", "Appraisal", "Dry Hole", "2 27 02.06", "35 42 03.26", 1790, 800381.9, 271166.4],
  ["Amosing-2", "Amosing", "Appraisal", "Oil", "2 09 38.38", "35 48 15.50", 1477, 811953.9, 239107.1],
  ["Ngamia-3", "Ngamia", "Appraisal", "Oil", "2 13 18.20", "35 45 42.30", 2618, 807201.6, 245853.6],
  ["Etom-1", "Etom", "Exploration", "Oil Discovery", "2 31 27.77", "35 41 07.33", 2000, 798636.0, 279330.0],
  ["Amosing-2A", "Amosing", "Appraisal", "Oil", "2 09 38.38", "35 48 15.50", 2091, 811953.9, 239107.1],
  ["Ngamia-4", "Ngamia", "Appraisal", "Oil/Gas", "2 12 34.66", "35 45 01.50", 1766, 805944.4, 244514.7],
  ["Ekosowan-1", "Ekosowan", "Exploration", "Dry Hole", "2 04 14.83", "35 51 51.66", 2025, 818657.2, 229172.9],
  ["Ngamia-5", "Ngamia", "Appraisal", "Oil", "2 12 27.81", "35 45 39.29", 2237, 807113.0, 244305.2],
  ["Ngamia-6", "Ngamia", "Appraisal", "Oil", "2 12 27.73", "35 45 38.76", 2307, 807096.7, 244303.4],
  ["Amosing-3", "Amosing", "Appraisal", "Oil", "2 10 09.29", "35 47 59.65", 2377, 811464.1, 239997.1],
  ["Ngamia-7", "Ngamia", "Appraisal", "Oil", "2 13 04.94", "35 46 19.25", 2796, 808345.3, 245452.0],
  ["Ekales-2", "Ekales", "Appraisal", "Oil", "2 19 11.80", "35 42 56.26", 3437, 802051.6, 256716.2],
  ["Amosing-4", "Amosing", "Appraisal", "Oil", "2 09 15.74", "35 48 43.891", 2499, 812833.1, 238418.3],
  ["Ngamia-8", "Ngamia", "Appraisal", "Oil", "2 12 45.59", "35 45 58.03", 1616, 807692.7, 244855.4],
  ["Ngamia-9", "Ngamia", "Appraisal", "Oil", "2 11 58.92", "35 45 36.46", 2341, 807027.8, 243418.3],
  ["Twiga-3", "Twiga", "Appraisal", "Oil", "2 24 45.441", "35 43 07.39", 2575, 802373.6, 266971.4],
  ["Amosing-5", "Amosing", "Appraisal", "Oil", "2 10 39.66", "35 47 23.85", 2398, 810357.0, 241005.4],
  ["Amosing-5A", "Amosing", "Appraisal", "Oil", "2 10 39.66", "35 47 23.85", 1592, 810357.0, 241005.4],
  ["Etom-2", "Etom", "Appraisal", "Oil", "2 31 35.66", "35 41 43.05", 1606, 799742.5, 279573.8],
  ["Erut-1", "Erut", "Exploration", "Oil Discovery", "2 37 38.19", "35 43 22.65", 1317, 802795.1, 290724.6],
  ["Amosing-6", "Amosing", "Appraisal", "Oil", "2 09 13.99", "35 47 12.50", 2102, 810016.8, 238353.7],
  ["Ngamia-10", "Ngamia", "Appraisal", "Oil/Gas", "2 11 49.77", "35 44 49.88", 2027, 805587.8, 243134.3],
  ["Emekuya-1", "Etom", "Exploration", "Oil", "2 32 54.30", "35 41 56.09", 1356, 800138.8, 281990.2],
  ["Etom-3", "Etom", "Appraisal", "Oil", "2 32 08.09", "35 40 49.44", 1244, 798079.6, 280568.0],
  ["Etiir-1", "Etiir", "Exploration", "Dry Hole", "2 31 26.81", "35 40 03.60", 1250, 796667.7, 279296.2],
  ["Ekales-3", "Ekales", "Appraisal", "Oil", "2 20 16.10", "35 42 02.99", 2580, 800399.9, 258689.4],
  ["Ngamia-11", "Ngamia", "Appraisal", "Oil", "2 13 18.15", "35 45 41.55", 1554, 807192.3, 245853.9],
  ["Amosing-7", "Amosing", "Appraisal", "Oil", "2 09 15.02", "35 48 09.48", 2022, 811767.4, 238389.1]
];

// Wells whose two position records disagree by more than 5 m. Small beside the distances used here, but not hidden.
var NOTES = {
  "Amosing-3": "Latitude/longitude and X/Y differ by about 59 m.",
  "Emong-1": "Latitude/longitude and X/Y differ by about 46 m.",
  "Amosing-5": "Latitude/longitude and X/Y differ by about 18 m.",
  "Amosing-5A": "Latitude/longitude and X/Y differ by about 18 m.",
  "Ngamia-11": "Latitude/longitude and X/Y differ by about 12 m.",
  "Amosing-6": "Latitude/longitude and X/Y differ by about 10 m.",
  "Etuko-2/2A": "Latitude/longitude and X/Y differ by about 7 m.",
  "Amosing-4": "Latitude/longitude and X/Y differ by about 6 m.",
  "Twiga-2": "X in the source is 1,000 m off the longitude; the longitude matches Twiga-2A at the same site.",
  "Ekunyuk-1": "The plan contradicts itself: a discovery in Appendix A and in its table of discovery notices, a dry hole in section 4.1.3. The national table gives 5 m of net oil pay. Counted here as not a success, as in the Kenya well table."
};

function dec(s) {
  var p = s.split(" ").map(Number);
  return Math.round((p[0] + p[1] / 60 + p[2] / 3600) * 1e6) / 1e6;
}

export var WELL_LOCATIONS = ROWS.map(function (r) {
  return {
    name: r[0], basin: "lokichar", field: r[1], kind: r[2], result: r[3], lat: dec(r[4]), lng: dec(r[5]), tvd_m: r[6], utm36n: [r[7], r[8]],
    success: r[3] !== "Dry Hole" && r[0] !== "Ekunyuk-1", disputed: r[0] === "Ekunyuk-1", note: NOTES[r[0]] || ""
  };
}).concat([{
  name: "Loperot-1", basin: "lokichar", field: "Loperot", kind: "Exploration", result: null, lat: null, lng: null, tvd_m: null, utm36n: null,
  success: null, disputed: true, note: "No coordinates in the plan. The plan calls it a discovery; the national table says oil and gas shows."
}]);
