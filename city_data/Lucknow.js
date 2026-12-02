"use strict";
// ============================================================
//  LUCKNOW METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Red Line (CCS International Airport ↔ Munshi Pulia) — 21 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                                  21 stations
// ============================================================

const red_line = [
  "ccs international airport",
  "amausi",
  "transport nagar",
  "krishna nagar",
  "singar nagar",
  "alambagh",
  "alambagh isbt",
  "mawaiya",
  "durgapuri",
  "charbagh",             // Future interchange
  "hussain ganj",
  "sachivalaya",
  "hazratganj",
  "kd singh babu stadium",
  "lucknow university",
  "it college",
  "badshahnagar",
  "lekhraj market",
  "bhootnath market",
  "indira nagar",
  "munshi pulia"
];

module.exports = {
  lines: [red_line],
  
  distances: [1144], // Average distance between stations
  
  lineNames: ["Red"],
  
  lineColors: ["#FF0000"],
  
  interchange_stations: [],
  
  avg_speed: 33,
  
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