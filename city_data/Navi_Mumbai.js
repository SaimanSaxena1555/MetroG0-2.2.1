"use strict";
// ============================================================
//  NAVI MUMBAI METRO — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Line 1 (CBD Belapur ↔ Pendhar)                — 11 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                             11 stations
// ============================================================

const line_1 = [
  "cbd belapur",
  "rbi colony",
  "belpada",
  "utsav chowk (kharghar)",
  "kendriya vihar",
  "kharghar village",
  "central park (kharghar)",
  "pethpada (kharghar)",
  "amandoot",
  "pethali - taloja",
  "pendhar"
];

module.exports = {
  lines: [line_1],
  
  distances: [[
    710, 1270, 1370, 710, 1000, 1000, 1320, 1230, 1480, 950
  ]], // Exact per-segment distances
  
  lineNames: ["Navi Mumbai Metro"],
  
  lineColors: ["#4B0082"], // Indigo
  
  interchange_stations: [], // Standalone line
  
  avg_speed: 60,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 2,        regular: 10, smartCard: null },
    { upToKm: 4,        regular: 15, smartCard: null },
    { upToKm: 6,        regular: 20, smartCard: null },
    { upToKm: 8,        regular: 25, smartCard: null },
    { upToKm: 10,       regular: 30, smartCard: null },
    { upToKm: Infinity, regular: 40, smartCard: null }
  ]
};