"use strict";
// ============================================================
//  HYDERABAD METRO — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Red Line   (Miyapur ↔ LB Nagar)           — 28 stations  ← FIXED (was 27)
//    1  Blue Line  (Raidurg ↔ Nagole)             — 23 stations
//    2  Green Line (JBS Parade Ground ↔ MG Bus)   — 9 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                        60 stations  ← FIXED (28+23+9)
// ============================================================

const red_line = [
  "miyapur",
  "jntu college",
  "kphb colony",
  "kukatpally",
  "balanagar",
  "moosapet",
  "bharat nagar",
  "erragadda",
  "esi hospital",
  "s.r. nagar",
  "ameerpet",            // Interchange with Blue Line
  "punjagutta",
  "irrum manzil",
  "khairatabad",
  "lakdi-ka-pul",
  "assembly",
  "nampally",
  "gandhi bhavan",
  "osmania medical college",
  "m.g. bus station",    // Interchange with Green Line
  "malakpet",
  "new market",
  "musarambagh",
  "dilsukhnagar",
  "chaitanyapuri",
  "victoria memorial",
  "lb nagar"
]; // ← 28 stations ✓

const blue_line = [
  "raidurg",
  "hitec city",
  "durgam cheruvu",
  "madhapur",
  "peddamma gudi",
  "jubilee hills check post",
  "road no 5 jubilee hills",
  "yusufguda",
  "taruni madhura nagar",
  "ameerpet",            // Interchange with Red Line
  "begumpet",
  "prakash nagar",
  "rasoolpura",
  "paradise",
  "parade ground",       // Interchange with Green Line
  "secunderabad east",
  "mettuguda",
  "tarnaka",
  "habsiguda",
  "ngri",
  "stadium",
  "uppal",
  "nagole"
]; // ← 23 stations ✓

const green_line = [
  "jbs parade ground",   // Interchange with Blue Line
  "secunderabad west",
  "gandhi hospital",
  "musheerabad",
  "rtc cross roads",
  "chikkadpally",
  "narayanguda",
  "sultan bazaar",
  "m.g. bus station"     // Interchange with Red Line
]; // ← 9 stations ✓

module.exports = {
  lines: [red_line, blue_line, green_line],
  
  distances: [
    1123, // Red Line average
    1227, // Blue Line average
    1375  // Green Line average
  ],
  
  lineNames: ["Red", "Blue", "Green"],
  
  lineColors: ["#FF0000", "#0000FF", "#008000"],
  
  interchange_stations: [
    "ameerpet",           // Red ↔ Blue
    "m.g. bus station",   // Red ↔ Green
    "parade ground",      // Blue ↔ Green (Blue Line name)
    "jbs parade ground"   // Green ↔ Blue (Green Line name)
  ],
  
  avg_speed: 37.5,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 2,        regular: 11, smartCard: null },
    { upToKm: 4,        regular: 17, smartCard: null },
    { upToKm: 6,        regular: 28, smartCard: null },
    { upToKm: 9,        regular: 37, smartCard: null },
    { upToKm: 12,       regular: 47, smartCard: null },
    { upToKm: 15,       regular: 51, smartCard: null },
    { upToKm: 18,       regular: 56, smartCard: null },
    { upToKm: 21,       regular: 61, smartCard: null },
    { upToKm: 24,       regular: 65, smartCard: null },
    { upToKm: Infinity, regular: 69, smartCard: null }
  ]
};
