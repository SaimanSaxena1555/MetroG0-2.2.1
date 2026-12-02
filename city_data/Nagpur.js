"use strict";
// ============================================================
//  NAGPUR METRO — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Orange Line (Automotive Square ↔ Khapri)    — 18 stations
//    1  Aqua Line   (Prajapati Nagar ↔ Lokmanya Nagar) — 20 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                           38 stations
// ============================================================

const orange_line = [
  "automotive square",
  "nari road",
  "indora square",
  "kadvi chowk",
  "gaddi godam square",
  "kasturchand park",
  "zero mile freedom park",
  "sitabuldi",               // Interchange with Aqua Line
  "congress nagar",
  "rahate colony",
  "ajni square",
  "chhatrapati square",
  "jaiprakash nagar",
  "ujjwal nagar",
  "airport",
  "airport south",
  "new airport",
  "khapri"
];

const aqua_line = [
  "prajapati nagar",
  "vaishnodevi square",
  "ambedkar square",
  "telephone exchange",
  "chitar oli chowk",
  "agrasen square",
  "dosar vaishya square",
  "nagpur railway station",
  "cotton market",
  "sitabuldi",               // Interchange with Orange Line
  "jhansi rani square",
  "institution of engineers",
  "shankar nagar square",
  "lad square",
  "dharampeth college",
  "subhash nagar",
  "rachana ring road junction",
  "vasudev nagar",
  "bansi nagar",
  "lokmanya nagar"
];

module.exports = {
  lines: [orange_line, aqua_line],

  distances: [
    // Orange Line — precise per-segment distances (meters)
    // Index 0 is first segment: Automotive Square → Nari Road
    [976, 1164, 1042, 1218, 750, 1027, 534, 1188, 785, 1422, 1042, 665, 1035, 938, 1200, 1200, 2276],
    // Aqua Line — precise per-segment distances (meters)
    [1229, 719, 1190, 813, 810, 831, 874, 600, 643, 646, 763, 958, 798, 1148, 926, 1254, 973, 958, 1661]
  ],

  lineNames: ["Orange", "Aqua"],

  lineColors: ["#FF8C00", "#00FFFF"],

  interchange_stations: ["sitabuldi"],

  avg_speed: 33,

  fareStrategy: "distance",

  fareSlab: [
    { upToKm: 2,        regular: 10, smartCard: null },
    { upToKm: 4,        regular: 15, smartCard: null },
    { upToKm: 6,        regular: 20, smartCard: null },
    { upToKm: 10,       regular: 25, smartCard: null },
    { upToKm: 14,       regular: 30, smartCard: null },
    { upToKm: 16,       regular: 35, smartCard: null },
    { upToKm: Infinity, regular: 41, smartCard: null }
  ]
};