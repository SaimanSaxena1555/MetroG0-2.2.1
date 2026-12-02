"use strict";
// ============================================================
//  JAIPUR METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Pink Line (Mansarovar ↔ Badi Chaupar)     — 11 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                        11 stations
// ============================================================

const pink_line = [
  "mansarovar",
  "new aatish market",
  "vivek vihar",
  "shyam nagar",
  "ram nagar",
  "civil lines",
  "railway station",
  "sindhi camp",         // Future interchange
  "chandpole",
  "chhoti chaupar",
  "badi chaupar"
];

module.exports = {
  lines: [pink_line],
  
  distances: [[
    1454, 1105, 881, 747, 1086, 1583, 1338, 786, 1221, 853
  ]], // Exact per-segment distances
  
  lineNames: ["Pink"],
  
  lineColors: ["#FF69B4"],
  
  interchange_stations: [], // No operational interchanges
  
  avg_speed: 32,
  
  fareStrategy: "station_count",
  
  fareSlab: [
    { upToStations: 2,        regular: 10, smartCard: 9 },
    { upToStations: 5,        regular: 15, smartCard: 14 },
    { upToStations: 8,        regular: 25, smartCard: 23 },
    { upToStations: 10,       regular: 30, smartCard: 27 },
    { upToStations: Infinity, regular: 30, smartCard: 27 } // Cap at 30
  ]
};