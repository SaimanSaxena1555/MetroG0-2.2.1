"use strict";
// ============================================================
//  PUNE METRO (MahaMetro) — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Purple Line (PCMC Bhavan ↔ Swargate)          — 13 stations
//    1  Aqua Line   (Vanaz ↔ Ramwadi)                 — 16 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                             29 stations
// ============================================================

const purple_line = [
  "pcmc bhavan",
  "sant tukaram nagar",
  "nashik phata",
  "kasarwadi",
  "phugewadi",
  "dapodi",
  "bopodi",
  "khadki",
  "shivaji nagar",      // Future interchange with Pink Line
  "district court pune", // Interchange with Aqua Line
  "kasba peth",
  "mandai",
  "swargate"
];

const aqua_line = [
  "vanaz",
  "anand nagar",
  "ideal colony",
  "nal stop",
  "garware college",
  "deccan gymkhana",
  "chhatrapati sambhaji udyan",
  "pmc bhavan",
  "district court pune", // Interchange with Purple Line
  "r.t.o pune",
  "pune railway station",
  "ruby hall clinic",
  "bund garden",
  "yerwada",
  "kalyani nagar",
  "ramwadi"
];

module.exports = {
  lines: [purple_line, aqua_line],
  
  distances: [
    1276, // Purple Line average
    977   // Aqua Line average
  ],
  
  lineNames: ["Purple", "Aqua"],
  
  lineColors: ["#800080", "#00FFFF"],
  
  interchange_stations: ["district court pune"],
  
  avg_speed: 40,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 1,        regular: 10, smartCard: null },
    { upToKm: 2,        regular: 15, smartCard: null },
    { upToKm: 4,        regular: 20, smartCard: null },
    { upToKm: 8,        regular: 25, smartCard: null },
    { upToKm: 16,       regular: 30, smartCard: null },
    { upToKm: Infinity, regular: 35, smartCard: null }
  ]
};