"use strict";
// ============================================================
//  MUMBAI METRO — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Blue Line  (Versova ↔ Ghatkopar) — Line 1        — 12 stations
//    1  Yellow Line (Dahisar East ↔ DN Nagar) — Line 2A  — 17 stations
//    2  Red Line   (Dahisar East ↔ Gundavali) — Line 7   — 14 stations
//    3  Aqua Line  (Aarey Colony ↔ Cuffe Parade) — Line 3 — 27 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                                70 stations
// ============================================================

const blue_line = [
  "versova",
  "d.n. nagar (andheri west)", // Interchange with Yellow
  "azad nagar",
  "andheri",
  "western express highway (gundavali)", // Interchange with Red
  "chakala (j.b. nagar)",
  "airport road",
  "marol naka",               // Interchange with Aqua
  "saki naka",
  "asalpha",
  "jagruti nagar",
  "ghatkopar"
];

const yellow_line = [
  "dahisar (east)",           // Interchange with Red
  "anand nagar",
  "kandarpada",
  "mandapeshwar (ic colony)",
  "eksar",
  "borivali (west)",
  "pahadi eksar",
  "kandivali (west)",
  "dahanukarwadi",
  "valnai",
  "malad (west)",
  "lower malad",
  "bangur nagar",
  "goregaon (west)",
  "oshiwara",
  "lower oshiwara",
  "d.n. nagar (andheri west)" // Interchange with Blue
];

const red_line = [
  "dahisar (east)",           // Interchange with Yellow
  "ovaripada",
  "rashtriya udyan",
  "devipada",
  "magathane",
  "poisar",
  "akurli",
  "kurar",
  "dindoshi",
  "aarey",
  "goregaon (east)",
  "jogeshwari (east)",
  "mogra",
  "western express highway (gundavali)" // Interchange with Blue
];

const aqua_line = [
  "aarey colony",
  "seepz",
  "midc",
  "marol naka",               // Interchange with Blue
  "csmia t2",
  "sahar road",
  "csmia t1",
  "santacruz",
  "vidyanagri",
  "bkc",
  "dharavi",
  "shitladevi temple",
  "dadar",
  "siddhivinayak",
  "worli",
  "acharya atre chowk",
  "science museum",
  "mahalaxmi",
  "mumbai central",
  "grant road",
  "girgaon",
  "kalbadevi",
  "csmt",
  "hutatma chowk",
  "churchgate",
  "vidhan bhavan",
  "cuffe parade"
];

module.exports = {
  lines: [blue_line, yellow_line, red_line, aqua_line],
  
  distances: [
    1036, // Blue Line average
    1162, // Yellow Line average
    1269, // Red Line average
    1288  // Aqua Line average
  ],
  
  lineNames: ["Blue (Line 1)", "Yellow (Line 2A)", "Red (Line 7)", "Aqua (Line 3)"],
  
  lineColors: ["#0000FF", "#FFD700", "#FF0000", "#00FFFF"],
  
  interchange_stations: [
    "d.n. nagar (andheri west)",          // Blue ↔ Yellow
    "western express highway (gundavali)", // Blue ↔ Red
    "dahisar (east)",                      // Yellow ↔ Red
    "marol naka"                           // Blue ↔ Aqua
  ],
  
  avg_speed: 35,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 3,        regular: 10, smartCard: null },
    { upToKm: 12,       regular: 20, smartCard: null },
    { upToKm: 18,       regular: 30, smartCard: null },
    { upToKm: 24,       regular: 40, smartCard: null },
    { upToKm: 30,       regular: 50, smartCard: null },
    { upToKm: 36,       regular: 60, smartCard: null },
    { upToKm: 42,       regular: 70, smartCard: null },
    { upToKm: Infinity, regular: 80, smartCard: null }
  ]
};