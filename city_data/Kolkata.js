"use strict";
// ============================================================
//  KOLKATA METRO — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Blue Line   (Dakshineswar ↔ Kavi Subhash)    — 26 stations
//    1  Green Line  (Salt Lake Sector V ↔ Howrah)    — 12 stations
//    2  Purple Line (Joka ↔ Majerhat)                — 7 stations
//    3  Yellow Line (Noapara ↔ Jai Hind Airport)     — 4 stations
//    4  Orange Line (Kavi Subhash ↔ Beleghata)       — 9 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                           58 stations
// ============================================================

const blue_line = [
  "dakshineswar",
  "baranagar",
  "noapara",             // Interchange with Yellow Line
  "dum dum",
  "belgachia",
  "shyambazar",
  "shobhabazar sutanuti",
  "girish park",
  "mahatma gandhi road",
  "central",
  "chandni chowk kolkata",
  "esplanade",           // Interchange with Green Line
  "park street",
  "maidan",
  "rabindra sadan",
  "netaji bhavan",
  "jatin das park",
  "kalighat",
  "rabindra sarobar",
  "mahanayak uttam kumar",
  "netaji",
  "masterda surya sen",
  "gitanjali",
  "kavi nazrul",
  "shahid khudiram",
  "kavi subhash"         // Interchange with Orange Line
];

const green_line = [
  "salt lake sector v",
  "karunamoyee",
  "central park",
  "city center",
  "bengal chemical",
  "salt lake stadium",
  "phoolbagan",
  "sealdah",
  "esplanade",           // Interchange with Blue Line
  "mahakaran",
  "howrah",
  "howrah maidan"
];

const purple_line = [
  "joka",
  "thakurpukur",
  "sakher bazar",
  "behala chowrasta",
  "behala bazar",
  "taratala",
  "majerhat"
];

const yellow_line = [
  "noapara",             // Interchange with Blue Line
  "dum dum cantonment",
  "jessore road",
  "jai hind airport"
];

const orange_line = [
  "kavi subhash",        // Interchange with Blue Line
  "satyajit ray",
  "jyotirindra nandi",
  "kavi sukanta",
  "hemanta mukhopadhyay",
  "vip bazar",
  "ritwik ghatak",
  "barun sengupta",
  "beleghata"
];

module.exports = {
  lines: [blue_line, green_line, purple_line, yellow_line, orange_line],
  
  distances: [
    [1759, 2380, 2091, 2151, 1625, 929, 1001, 766, 1037, 598, 705, 808,
     1536, 1015, 848, 1033, 621, 1864, 1344, 1814, 1722, 1053, 1245, 1275, 1650],
    [1509, 1509, 1509, 1509, 1509, 1509, 1509, 1509, 1509, 1509, 1509],
    [1292, 1292, 1292, 1292, 1292, 1292],
    [2347, 2347, 2347],
    [1312, 1312, 1312, 1312, 1312, 1312, 1312, 1312]
  ],
  
  lineNames: ["Blue", "Green", "Purple", "Yellow", "Orange"],
  
  lineColors: ["#0000FF", "#008000", "#8B00FF", "#FFD700", "#FF8C00"],
  
  interchange_stations: [
    "noapara",      // Blue ↔ Yellow
    "esplanade",    // Blue ↔ Green
    "kavi subhash"  // Blue ↔ Orange
  ],
  
  avg_speed: 30,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 2,        regular: 10, smartCard: 9 },
    { upToKm: 5,        regular: 20, smartCard: 18 },
    { upToKm: 12,       regular: 30, smartCard: 27 },
    { upToKm: 21,       regular: 40, smartCard: 36 },
    { upToKm: 32,       regular: 50, smartCard: 45 },
    { upToKm: Infinity, regular: 60, smartCard: 54 }
  ]
};