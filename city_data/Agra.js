"use strict";
// ============================================================
//  AGRA METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Yellow Line (Mankameshwar ↔ Taj East Gate)     — 6 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                             6 stations
// ============================================================

const yellow_line = [
  "mankameshwar",
  "dr. ambedkar chowk",
  "taj mahal",
  "fatehabad road",
  "shaheed captain shubham gupta",
  "taj east gate"
];

module.exports = {
  lines: [yellow_line],
  
  distances: [1300], // Average distance between stations (meters)
  
  lineNames: ["Yellow"],
  
  lineColors: ["#FFD700"], // Golden yellow
  
  interchange_stations: [], // No operational interchanges
  
  avg_speed: 34,
  
  fareStrategy: "station_count",
  
  fareSlab: [
    { upToStations: 1,        regular: 10, smartCard: 9 },
    { upToStations: 2,        regular: 15, smartCard: 14 },
    { upToStations: 6,        regular: 20, smartCard: 18 },
    { upToStations: 9,        regular: 30, smartCard: 27 },
    { upToStations: 13,       regular: 40, smartCard: 36 },
    { upToStations: 17,       regular: 50, smartCard: 45 },
    { upToStations: Infinity, regular: 60, smartCard: 54 }
  ]
};