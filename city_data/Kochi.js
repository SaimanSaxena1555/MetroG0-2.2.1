"use strict";
// ============================================================
//  KOCHI METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Line 1 (Aluva ↔ Tripunithura Terminal)    — 25 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                        25 stations
// ============================================================

const line_1 = [
  "aluva",
  "pulinchodu",
  "companypady",
  "ambattukavu",
  "muttom",
  "kalamassery",
  "cochin university",
  "pathadipalam",
  "edapally",
  "changampuzha park",
  "palarivattom",
  "j.l.n. stadium",
  "kaloor",
  "town hall",
  "m.g. road",
  "maharaja's college",
  "ernakulam south",
  "kadavanthra",
  "elamkulam",
  "vyttila",
  "thaikoodam",
  "pettah",
  "vadakkekotta",
  "sn junction",
  "tripunithura terminal"
];

module.exports = {
  lines: [line_1],
  
  distances: [[
    1729, 969, 984, 937, 2052, 1379, 1247, 1393, 1300, 1008,
    1121, 1033, 473, 1203, 1173, 856, 1185, 1155, 1439, 1024,
    1183, 1200, 1000, 1160
  ]], // Exact per-segment distances
  
  lineNames: ["Kochi Metro"],
  
  lineColors: ["#009999"], // Teal
  
  interchange_stations: [], // Single line system
  
  avg_speed: 34.5,
  
  fareStrategy: "station_count",
  
  fareSlab: [
    { upToStations: 2,        regular: 10, smartCard: 9 },
    { upToStations: 5,        regular: 20, smartCard: null },
    { upToStations: 8,        regular: 30, smartCard: null },
    { upToStations: 12,       regular: 40, smartCard: null },
    { upToStations: 17,       regular: 50, smartCard: null },
    { upToStations: Infinity, regular: 60, smartCard: null }
  ]
};