"use strict";
// ============================================================
//  KANPUR METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Orange Line (IIT Kanpur ↔ Kanpur Central)  — 14 stations ✓
//  ─────────────────────────────────────────────────
//     TOTAL:                                         14 stations ✓
// ============================================================

const orange_line = [
  "iit kanpur",
  "kalyanpur",
  "spm hospital",
  "vishwavidyalaya",
  "gurudev chauraha",
  "geeta nagar",
  "rawatpur",             // Future interchange
  "llr hospital",
  "moti jheel",
  "chunniganj",
  "naveen market",
  "bada chauraha",
  "nayaganj",
  "kanpur central"
]; // ← 14 stations ✓

module.exports = {
  lines: [orange_line],
  
  distances: [[
    1454, 1105, 881, 747, 1086, 1583, 1338, 786, 1500, 1200, 1200, 1200, 1500
  ]], // Mix of exact and estimated ✓ (13 values for 14 stations)
  
  lineNames: ["Orange"],
  
  lineColors: ["#FF8C00"],
  
  interchange_stations: [], // No operational interchanges ✓
  
  avg_speed: 40,
  
  fareStrategy: "station_count",
  
  fareSlab: [
    { upToStations: 1,        regular: 10, smartCard: 9 },
    { upToStations: 2,        regular: 15, smartCard: 14 },
    { upToStations: 6,        regular: 20, smartCard: 18 },
    { upToStations: 9,        regular: 30, smartCard: 27 },
    { upToStations: 14,       regular: 40, smartCard: 36 },  // ← FIXED: Full route max
    // Removed unreachable slabs (17+, 50/60 ₹) - Kanpur has only 14 stations
  ]
};
