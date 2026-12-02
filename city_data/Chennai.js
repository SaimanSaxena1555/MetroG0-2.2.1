"use strict";
// ============================================================
//  CHENNAI METRO — City Data
//  Fare Strategy: station_count
//
//  LINE INDEX MAP:
//    0  Blue Line  (Wimco Nagar Depot ↔ Chennai Airport)  — 26 stations
//    1  Green Line (Central ↔ St. Thomas Mount)           — 18 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                                44 stations
// ============================================================

const blue_line = [
  "wimco nagar depot",
  "wimco nagar",
  "tiruvottriyur",
  "tiruvottriyur theradi",
  "kaladipet",
  "tollgate",
  "new washermanpet",
  "tondiarpet",
  "sir theagaraya college",
  "washermanpet",
  "mannadi",
  "high court",
  "central",             // Interchange with Green Line
  "government estate",
  "lic",
  "thousand lights",
  "ag - dms",
  "teynampet",
  "nandanam",
  "saidapet",
  "little mount",
  "guindy",
  "alandur",             // Interchange with Green Line
  "nanganallur road",
  "meenambakkam",
  "chennai airport"
];

const green_line = [
  "central",             // Interchange with Blue Line
  "egmore",
  "nehru park",
  "kilpauk",
  "pachaiyappa's college",
  "shenoy nagar",
  "anna nagar east",
  "anna nagar tower",
  "thirumangalam",
  "koyambedu",
  "koyambedu depot",
  "cmbt",
  "arumbakkam",
  "vadapalani",
  "ashok nagar",
  "ekkattuthangal",
  "alandur",             // Interchange with Blue Line
  "st. thomas mount"
];

module.exports = {
  lines: [blue_line, green_line],
  
  distances: [
    1306, // Blue Line average
    1294  // Green Line average
  ],
  
  lineNames: ["Blue", "Green"],
  
  lineColors: ["#0000FF", "#008000"],
  
  interchange_stations: [
    "central",
    "alandur"
  ],
  
  avg_speed: 34,
  
  fareStrategy: "station_count",
  
  fareSlab: [
    { upToStations: 1,        regular: 10, smartCard: 9 },
    { upToStations: 3,        regular: 20, smartCard: 18 },
    { upToStations: 8,        regular: 30, smartCard: 27 },
    { upToStations: 15,       regular: 40, smartCard: 36 },
    { upToStations: 25,       regular: 50, smartCard: 45 },
    { upToStations: Infinity, regular: 60, smartCard: 54 }
  ]
};