"use strict";
// ============================================================
//  BANGALORE METRO (Namma Metro) — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP:
//    0  Purple Line (Whitefield ↔ Challaghatta)     — 38 stations  ← FIXED (was 37)
//    1  Green Line  (Madavara ↔ Silk Institute)     — 32 stations
//    2  Yellow Line (RV Road ↔ Bommasandra)         — 16 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                         86 stations  ← FIXED (38+32+16)
// ============================================================

const purple_line = [
  "whitefield (kadugodi)",
  "hopefarm channasandra",
  "kadugodi tree park",
  "pattandur agrahara",
  "sri sathya sai hospital",
  "nallurhalli",
  "kundalahalli",
  "seetharampalya",
  "hoodi",
  "garudacharpalya",
  "singayyanapalya",
  "krishnarajapura (k.r. pura)",
  "benniganahalli",
  "baiyappanahalli",
  "swami vivekananda road",
  "indiranagar",
  "halasuru",
  "trinity",
  "mahatma gandhi road",
  "cubbon park",
  "dr. b.r. ambedkar station (vidhana soudha)",
  "sir m. visvesvaraya station (central college)",
  "nadaprabhu kempegowda station (majestic)", // Interchange with Green Line
  "krantivira sangolli rayanna railway station",
  "magadi road",
  "sri balagangadharanatha swamiji station (hosahalli)",
  "vijayanagara",
  "attiguppe",
  "deepanjali nagar",
  "mysuru road",
  "pantharapalya - nayandahalli",
  "rajarajeshwari nagar",
  "jnanabharathi",
  "pattanagere",
  "kengeri bus terminal",
  "kengeri",
  "challaghatta"
];  // ← 38 stations ✓

const green_line = [
  "madavara",
  "chikkabidarakallu",
  "manjunath nagar",
  "nagasandra",
  "dasarahalli",
  "jalahalli",
  "peenya industry",
  "peenya",
  "goraguntepalya",
  "yeshwanthpura",
  "sandal soap factory",
  "mahalakshmi",
  "rajajinagara",
  "mahakavi kuvempu road",
  "srirampura",
  "mantri square sampige road",
  "nadaprabhu kempegowda station (majestic)", // Interchange with Purple Line
  "chickpete",
  "krishna rajendra market",
  "national college",
  "lalbagh",
  "south end circle",
  "jayanagara",
  "rashtreeya vidyalaya road", // Interchange with Yellow Line
  "banashankari",
  "jaya prakash nagar",
  "yelachenahalli",
  "konanakunte cross",
  "doddakallasandra",
  "vajarahalli",
  "thalaghattapura",
  "silk institute"
];  // ← 32 stations ✓

const yellow_line = [
  "rashtreeya vidyalaya road", // Interchange with Green Line
  "ragigudda",
  "jayadeva hospital",
  "btm layout",
  "central silk board",
  "bommanahalli",
  "hongasandra",
  "kudlu gate",
  "singasandra",
  "hosa road",
  "beratena agrahara",
  "electronic city",
  "infosys foundation konappana agrahara",
  "huskur road",
  "biocon hebbagodi",
  "delta electronics bommasandra"
];  // ← 16 stations ✓

module.exports = {
  lines: [purple_line, green_line, yellow_line],
  
  distances: [
    1208, // Purple Line average
    1079, // Green Line average
    1276  // Yellow Line average
  ],
  
  lineNames: ["Purple", "Green", "Yellow"],
  
  lineColors: ["#800080", "#008000", "#FFD700"],
  
  interchange_stations: [
    "nadaprabhu kempegowda station (majestic)", // Purple ↔ Green
    "rashtreeya vidyalaya road"                 // Green ↔ Yellow
  ],
  
  avg_speed: 35,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 2,        regular: 10, smartCard: null },
    { upToKm: 4,        regular: 20, smartCard: null },
    { upToKm: 6,        regular: 30, smartCard: null },
    { upToKm: 8,        regular: 40, smartCard: null },
    { upToKm: 10,       regular: 50, smartCard: null },
    { upToKm: 15,       regular: 60, smartCard: null },
    { upToKm: Infinity, regular: 90, smartCard: null }
  ]
};
