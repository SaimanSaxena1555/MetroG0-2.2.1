"use strict";
// ============================================================
//  DELHI NCR (DMRC + RRTS + Rapid Metro + Aqua) — City Data
//  Fare Strategy: distance
//
//  LINE INDEX MAP (important — used by specialLineFares):
//    0  Red Line                                — 29 stations
//    1  Yellow Line                             — 37 stations
//    2  Blue Line (Main)                        — 45 stations
//    3  Blue Line (Vaishali Branch)             — 8 stations
//    4  Green Line (Main)                       — 24 stations
//    5  Green Line (Kirti Nagar Branch)         — 3 stations
//    6  Violet Line                             — 34 stations
//    7  Pink Line                               — 38 stations
//    8  Magenta Line                            — 27 stations
//    9  Grey Line                               — 4 stations
//   10  Airport Express                         — 7 stations
//   11  Rapid Metro Gurgaon                     — 11 stations
//   12  Noida Aqua                               — 22 stations
//   13  RRTS (Namo Bharat)                      — 11 stations
//  ─────────────────────────────────────────────────
//     TOTAL:                                      300 stations
// ============================================================

const red_line = [
  "shaheed sthal (new bus adda)", "hindon river", "arthala", "mohan nagar",
  "shyam park", "major mohit sharma rajendra nagar", "raj bagh",
  "shaheed nagar", "dilshad garden", "jhilmil", "mansarovar park",
  "shahdara", "welcome", "seelampur", "shastri park",
  "kashmere gate",        // Interchange: Red, Yellow, Violet
  "tis hazari", "pulbangash", "pratap nagar", "shastri nagar",
  "inderlok",             // Interchange: Red <-> Green
  "kanhaiya nagar", "keshav puram",
  "netaji subhash place", // Interchange: Red <-> Pink
  "kohat enclave", "pitampura", "rohini east", "rohini west", "rithala"
];

const yellow_line = [
  "samaypur badli", "rohini sector - 18, 19", "haiderpur badli mor",
  "jahangirpuri", "adarsh nagar", "azadpur", "model town",
  "guru teg bahadur nagar", "vishwavidyalaya", "vidhan sabha", "civil lines",
  "kashmere gate",        // Interchange: Red, Yellow, Violet
  "chandni chowk", "chawri bazar",
  "new delhi",            // Interchange: Yellow <-> Airport
  "rajiv chowk",          // Interchange: Yellow <-> Blue
  "patel chowk",
  "central secretariat",  // Interchange: Yellow <-> Violet
  "udyog bhawan", "lok kalyan marg", "jor bagh",
  "dilli haat - ina",     // Interchange: Yellow <-> Pink
  "aiims", "green park",
  "hauz khas",            // Interchange: Yellow <-> Magenta
  "malviya nagar", "saket", "qutab minar", "chhatarpur", "sultanpur",
  "ghitorni", "arjan garh", "guru dronacharya",
  "sikanderpur",          // Interchange: Yellow <-> Rapid Metro
  "m.g. road", "iffco chowk", "millennium city centre gurugram"
];

const blue_line_main = [
  "dwarka sector - 21",   // Interchange: Blue <-> Airport
  "dwarka sector - 8", "dwarka sector - 9", "dwarka sector - 10",
  "dwarka sector - 11", "dwarka sector - 12", "dwarka sector - 13",
  "dwarka sector - 14",
  "dwarka",               // Interchange: Blue <-> Grey
  "dwarka mor", "nawada", "uttam nagar west", "uttam nagar east",
  "janakpuri west",       // Interchange: Blue <-> Magenta
  "janakpuri east", "tilak nagar", "subhash nagar", "tagore garden",
  "rajouri garden", "ramesh nagar", "moti nagar",
  "kirti nagar",          // Interchange: Blue <-> Green
  "shadipur", "patel nagar", "rajendra place", "karol bagh",
  "jhandewalan", "ramakrishna ashram marg",
  "rajiv chowk",          // Interchange: Yellow <-> Blue
  "barakhamba road",
  "mandi house",          // Interchange: Blue <-> Violet
  "supreme court", "indraprastha",
  "yamuna bank",          // Branch point: Blue Main <-> Vaishali Branch
  "akshardham",
  "mayur vihar -i",       // Interchange: Blue <-> Pink
  "mayur vihar extension",
  "new ashok nagar",      // Interchange: Blue <-> RRTS
  "noida sector-15", "noida sector-16", "noida sector-18",
  "botanical garden",     // Interchange: Blue <-> Magenta
  "golf course", "noida city centre", "sector - 34 noida",
  "sector - 52 noida",    // Near Interchange: Blue <-> Aqua (Sec 51)
  "sector - 61 noida", "sector - 59 noida", "sector - 62 noida",
  "noida electronic city"
];

const blue_line_branch = [
  "yamuna bank",          // Branch point: Blue Main <-> Vaishali Branch
  "laxmi nagar", "nirman vihar", "preet vihar",
  "karkarduma",           // Interchange: Blue <-> Pink
  "anand vihar isbt",     // Interchange: Blue, Pink, RRTS
  "kaushambi", "vaishali"
];

const green_line_main = [
  "inderlok",             // Interchange: Red <-> Green
  "ashok park main",      // Branch merge: Green Main <-> Kirti Nagar Branch
  "punjabi bagh",
  "punjabi bagh west",    // Interchange: Green <-> Pink
  "shivaji park", "madipur", "paschim vihar east", "paschim vihar west",
  "peeragarhi", "udyog nagar", "maharaja surajmal stadium",
  "nangloi", "nangloi railway station", "rajdhani park", "mundka",
  "mundka industrial area (mia)", "ghevra metro station", "tikri kalan",
  "tikri border", "pandit shree ram sharma", "bahadurgarh city",
  "brig. hoshiar singh"
];

const green_line_branch = [
  "kirti nagar",          // Interchange: Blue <-> Green
  "satguru ram singh marg",
  "ashok park main"       // Branch merge: Green Main <-> Kirti Nagar Branch
];

const violet_line = [
  "kashmere gate",        // Interchange: Red, Yellow, Violet
  "lal quila", "jama masjid", "delhi gate", "ito",
  "mandi house",          // Interchange: Blue <-> Violet
  "janpath",
  "central secretariat",  // Interchange: Yellow <-> Violet
  "khan market", "jln stadium", "jangpura",
  "lajpat nagar",         // Interchange: Violet <-> Pink
  "moolchand", "kailash colony", "nehru place",
  "kalkaji mandir",       // Interchange: Violet <-> Magenta
  "govind puri", "harkesh nagar okhla", "jasola-apollo", "sarita vihar",
  "mohan estate", "tughlakabad station", "badarpur border", "sarai",
  "nhpc chowk", "mewala maharajpur", "sector-28", "badkal mor",
  "old faridabad", "neelam chowk ajronda", "bata chowk",
  "escorts mujesar", "sant surdas (sihi)", "raja nahar singh (ballabhgarh)"
];

const pink_line = [
  "majlis park", "azadpur", "shalimar bagh",
  "netaji subhash place", // Interchange: Red <-> Pink
  "shakurpur",
  "punjabi bagh west",    // Interchange: Green <-> Pink
  "esi-basai darapur", "rajouri garden", "mayapuri", "naraina vihar",
  "delhi cantt.", "durgabai deshmukh south campus",
  "sir m. vishweshwaraiah moti bagh", "bhikaji cama place", "sarojini nagar",
  "dilli haat - ina",     // Interchange: Yellow <-> Pink
  "south extension",
  "lajpat nagar",         // Interchange: Violet <-> Pink
  "vinobapuri", "ashram", "sarai kale khan - nizamuddin",
  "mayur vihar -i",       // Interchange: Blue <-> Pink
  "mayur vihar pocket-1", "trilokpuri-sanjay lake",
  "east vinod nagar-mayur vihar -ii", "mandawali - west vinod nagar",
  "i.p. extension",
  "anand vihar isbt",     // Interchange: Blue, Pink, RRTS
  "karkarduma",           // Interchange: Blue <-> Pink
  "karkarduma court", "krishna nagar", "east azad nagar",
  "welcome",              // Interchange: Red <-> Pink
  "jafrabad", "maujpur-babarpur", "gokulpuri", "johri enclave", "shiv vihar"
];

const magenta_line = [
  "krishna park extension",
  "janakpuri west",       // Interchange: Blue <-> Magenta
  "dabri mor - janakpuri south", "dashrathpuri", "palam",
  "sadar bazar cantonment", "terminal 1-igi airport", "shankar vihar",
  "vasant vihar", "munirka", "r.k. puram", "iit",
  "hauz khas",            // Interchange: Yellow <-> Magenta
  "panchsheel park", "chirag delhi", "greater kailash", "nehru enclave",
  "kalkaji mandir",       // Interchange: Violet <-> Magenta
  "okhla nsic", "sukhdev vihar", "jamia millia islamia", "okhla vihar",
  "jasola vihar shaheen bagh", "kalindi kunj", "okhla bird sanctuary",
  "botanical garden"      // Interchange: Blue <-> Magenta
];

const grey_line = [
  "dwarka",               // Interchange: Blue <-> Grey
  "nangli", "najafgarh", "dhansa bus stand"
];

const airport_line = [
  "new delhi",            // Interchange: Yellow <-> Airport
  "shivaji stadium", "dhaula kuan", "delhi aerocity", "airport (t-3)",
  "dwarka sector - 21",   // Interchange: Blue <-> Airport
  "yashobhoomi dwarka sector - 25"
];

const rapid_metro = [
  "sector 55-56", "sector 54 chowk", "sector 53-54", "sector 42-43",
  "dlf phase 1",
  "sikanderpur",          // Interchange: Yellow <-> Rapid Metro
  "dlf phase 2", "belvedere towers", "cyber city", "moulsari avenue",
  "dlf phase 3"
];

const aqua_line = [
  "noida sector 51",      // Near Interchange: Blue (Sec 52) <-> Aqua (Sec 51)
  "noida sector 50", "noida sector 76", "noida sector 101",
  "noida sector 81", "nsez", "noida sector 83", "noida sector 137",
  "noida sector 142", "noida sector 143", "noida sector 144",
  "noida sector 145", "noida sector 146", "noida sector 147",
  "noida sector 148", "knowledge park ii", "pari chowk",
  "alpha 1", "delta 1", "gnida office", "depot station"
];

const rrts = [
  "new ashok nagar",      // Interchange: Blue <-> RRTS
  "anand vihar",          // Interchange: Blue, Pink <-> RRTS
  "sahibabad",
  "ghaziabad",            // Interchange: Red <-> RRTS
  "guldhar", "duhai", "duhai depot", "murad nagar",
  "modinagar south", "modinagar north", "meerut south"
];

module.exports = {
  lines: [
    red_line, yellow_line,
    blue_line_main, blue_line_branch,
    green_line_main, green_line_branch,
    violet_line, pink_line, magenta_line,
    grey_line, airport_line,
    rapid_metro, aqua_line, rrts
  ],
  
  distances: [
    1170, 1320,
    1140, 1140,
    1200, 1200,
    1350, 1550, 1480,
    1250, 3800,
    1000, 1380, 4500
  ],
  
  lineNames: [
    "Red", "Yellow",
    "Blue (Main)", "Blue (Vaishali Branch)",
    "Green (Main)", "Green (Kirti Nagar Branch)",
    "Violet", "Pink", "Magenta",
    "Grey", "Airport Express",
    "Rapid Metro Gurgaon", "Noida Aqua", "RRTS (Namo Bharat)"
  ],
  
  lineColors: [
    "#FF0000", "#FFD700",
    "#0000FF", "#0000FF",
    "#008000", "#008000",
    "#8B00FF", "#FF69B4", "#FF00FF",
    "#808080", "#FF8C00",
    "#8B4513", "#00FFFF", "#00008B"
  ],
  
  interchange_stations: [
    "kashmere gate", "rajiv chowk", "hauz khas", "central secretariat",
    "kalkaji mandir", "botanical garden", "janakpuri west", "mandi house",
    "anand vihar isbt", "kirti nagar", "inderlok", "welcome",
    "netaji subhash place", "lajpat nagar", "dilli haat - ina",
    "mayur vihar -i", "new delhi", "dwarka sector - 21", "sikanderpur",
    "yamuna bank", "ashok park main", "new ashok nagar", "ghaziabad",
    "noida sector 51"
  ],
  
  avg_speed: 33,
  
  fareStrategy: "distance",
  
  fareSlab: [
    { upToKm: 2,        regular: 11, smartCard: 10 },
    { upToKm: 5,        regular: 20, smartCard: 18 },
    { upToKm: 12,       regular: 30, smartCard: 27 },
    { upToKm: 21,       regular: 40, smartCard: 36 },
    { upToKm: 32,       regular: 50, smartCard: 45 },
    { upToKm: Infinity, regular: 60, smartCard: 54 }
  ],
  
  specialLineFares: {
    11: { // Rapid Metro Gurgaon
      fareStrategy: "station_count",
      fareSlab: [
        { upToStations: 5,        regular: 20, smartCard: 18 },
        { upToStations: Infinity, regular: 35, smartCard: 32 }
      ]
    },
    12: { // Noida Aqua Line
      fareStrategy: "station_count",
      fareSlab: [
        { upToStations: 1,        regular: 10, smartCard: 9 },
        { upToStations: 2,        regular: 15, smartCard: 14 },
        { upToStations: 6,        regular: 20, smartCard: 18 },
        { upToStations: 9,        regular: 30, smartCard: 27 },
        { upToStations: 16,       regular: 40, smartCard: 36 },
        { upToStations: Infinity, regular: 50, smartCard: 45 }
      ]
    },
    13: { // RRTS (Namo Bharat)
      fareStrategy: "distance",
      fareSlab: [
        { upToKm: 10,       regular: 20,  smartCard: null },
        { upToKm: 20,       regular: 40,  smartCard: null },
        { upToKm: 30,       regular: 60,  smartCard: null },
        { upToKm: 40,       regular: 80,  smartCard: null },
        { upToKm: 50,       regular: 100, smartCard: null },
        { upToKm: 60,       regular: 120, smartCard: null },
        { upToKm: Infinity, regular: 150, smartCard: null }
      ]
    }
  }
};