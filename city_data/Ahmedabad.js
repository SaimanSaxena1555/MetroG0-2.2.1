"use strict";
// ============================================================
//  AHMEDABAD METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Blue Line   (Thaltej Gam ↔ Vastral Gam)     — 17 stations  ← FIXED (was 18)
//    1  Red Line    (Motera Stadium ↔ APMC)         — 15 stations
//    2  Violet Line (GNLU ↔ GIFT City)              — 3 stations
//    3  Yellow Line (Motera Stadium ↔ Sector-1)     — 16 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                         51 stations  ← FIXED (was 52)
// ============================================================

const blue_line = [
  "thaltej gam",
  "thaltej",
  "doordarshan kendra",
  "gurukul road",
  "gujarat university",
  "commerce six road",
  "sp stadium",
  "old high court",         // Interchange with Red Line
  "shahpur",
  "gheekanta",
  "kalupur railway station",
  "kankaria east",
  "apparel park",
  "amraiwadi",
  "rabari colony",
  "vastral",
  "nirant cross road",
  "vastral gam"
];  // ← 17 stations ✓

const red_line = [
  "motera stadium",         // Interchange with Yellow Line
  "sabarmati",
  "aec",
  "sabarmati railway station",
  "ranip",
  "vadaj",
  "vijay nagar",
  "usmanpura",
  "old high court",         // Interchange with Blue Line
  "gandhigram",
  "paldi",
  "shreyas",
  "rajiv nagar",
  "jivraj park",
  "apmc"
];  // ← 15 stations ✓

const violet_line = [
  "gnlu",                   // Interchange with Yellow Line
  "pdeu",
  "gift city"
];  // ← 3 stations ✓

const yellow_line = [
  "sachivalaya",
  "sector-10a",
  "sector-1",
  "infocity",
  "dholakuva circle",
  "randesan",
  "raysan",
  "gnlu",                   // Interchange with Violet Line
  "koba gaam",
  "juna koba",
  "koba circle",
  "narmada canal",
  "tapovan circle",
  "vishwakarma college",
  "koteshwar road",
  "motera stadium"          // Interchange with Red Line
];  // ← 16 stations ✓

module.exports = {
  lines: [blue_line, red_line, violet_line, yellow_line],
  
  distances: [
    1248, // Blue Line average
    1347, // Red Line average
    1806, // Violet Line average
    1135  // Yellow Line average
  ],
  
  lineNames: ["Blue", "Red", "Violet", "Yellow"],
  
  lineColors: ["#0000FF", "#FF0000", "#8B00FF", "#FFD700"],
  
  interchange_stations: [
    "old high court",   // Blue ↔ Red
    "motera stadium",   // Red ↔ Yellow
    "gnlu"              // Yellow ↔ Violet
  ],
  
  avg_speed: 33,
  
  fareStrategy: "station_count",
  
  fareSlab: [
    { upToStations: 3,        regular: 5,  smartCard: 4 },
    { upToStations: 7,        regular: 10, smartCard: 9 },
    { upToStations: 11,       regular: 15, smartCard: 14 },
    { upToStations: 15,       regular: 20, smartCard: 18 },
    { upToStations: Infinity, regular: 25, smartCard: 23 }
  ]
};
