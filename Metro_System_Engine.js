"use strict";
// ============================================================
//  METRO_SYSTEM_ENGINE.JS
//  Pure routing engine — zero city data inside this file.
//  All city data lives in ./city_data/<CityName>.js
//
//  Backend: Node.js + Express.js  (CommonJS)
// ============================================================
//
//  FOLDER STRUCTURE
//  ─────────────────────────────────────────────────────────
//  metro/
//  ├── Metro_system_engine.js       ← this file
//  └── city_data/
//      ├── Agra.js
//      ├── Ahmedabad.js
//      ├── Bangalore.js
//      ├── Chennai.js
//      ├── Delhi.js
//      ├── Hyderabad.js
//      ├── Jaipur.js
//      ├── Kanpur.js
//      ├── Kochi.js
//      ├── Kolkata.js
//      ├── Lucknow.js
//      ├── Mumbai.js
//      ├── Nagpur.js
//      ├── Navi_Mumbai.js
//      └── Pune.js
//
//  HOW TO ADD A NEW CITY
//  ─────────────────────────────────────────────────────────
//  1. Create  metro/city_data/NewCity.js
//     Export the standard city data object (see any existing
//     city file for the exact shape).
//  2. Add an entry to CITY_FILE_MAP below:
//       "new city name": "NewCity"
//  That is ALL. No changes to this engine file needed.
//
//  THREE ROUTING MODES
//  ─────────────────────────────────────────────────────────
//  "fastest"           — Dijkstra on distance graph.
//                        7.5-min interchange penalty (~4200m).
//                        Best route balancing distance + transfers.
//
//  "least_interchange" — Dijkstra on distance graph.
//                        999,999m interchange penalty.
//                        Avoids line changes at almost any cost.
//                        Best for elderly passengers.
//
//  "cheapest"          — Dijkstra on fare graph.
//                        Optimises for Regular Token fare.
//                        Smart Card fare returned as bonus.
//
//  FARE STRATEGIES
//  ─────────────────────────────────────────────────────────
//  "distance"      — edge weight = actual meters.
//                    Fare looked up from total km at end.
//                    Cities: Delhi, Kolkata, Mumbai, Bangalore,
//                            Hyderabad, Nagpur, Pune, Navi Mumbai.
//
//  "station_count" — edge weight = 1 per hop.
//                    Fare looked up from total hops at end.
//                    Cities: Chennai, Jaipur, Lucknow, Kanpur,
//                            Agra, Kochi, Ahmedabad.
//
// ============================================================

const path = require("path");
const jsnx = require("jsnetworkx");

// ─────────────────────────────────────────────────────────────
// SECTION 0 — CONSTANTS
// ─────────────────────────────────────────────────────────────

const INTERCHANGE_PENALTY_FAST  = 4200;    // meters ≈ 7 min 30 sec
const INTERCHANGE_PENALTY_LEAST = 999999;  // near-infinite

// ─────────────────────────────────────────────────────────────
// SECTION 1 — CITY → FILENAME MAP
// To add a new city: add one line here + create its data file.
// ─────────────────────────────────────────────────────────────

const CITY_FILE_MAP = {
  "agra":        "Agra",
  "ahmedabad":   "Ahmedabad",
  "bangalore":   "Bangalore",
  "bengaluru":   "Bangalore",       // alias
  "chennai":     "Chennai",
  "delhi":       "Delhi",
  "ncr":         "Delhi",           // alias
  "hyderabad":   "Hyderabad",
  "jaipur":      "Jaipur",
  "kanpur":      "Kanpur",
  "kochi":       "Kochi",
  "kolkata":     "Kolkata",
  "lucknow":     "Lucknow",
  "mumbai":      "Mumbai",
  "nagpur":      "Nagpur",
  "navi mumbai": "Navi_Mumbai",
  "pune":        "Pune",
};

// ─────────────────────────────────────────────────────────────
// SECTION 2 — HELPERS
// ─────────────────────────────────────────────────────────────

/** Normalise a station name for consistent graph key matching */
function norm(name) {
  return name.toLowerCase().trim();
}

/**
 * Resolve the distance for one segment.
 * Handles both:
 *   - scalar average  (e.g. 1300  → every segment is 1300m)
 *   - per-segment array  (e.g. [1454, 1105, ...] → exact per segment)
 */
function resolveSegmentDistance(distEntry, segmentIdx) {
  if (Array.isArray(distEntry)) {
    return distEntry[segmentIdx] !== undefined ? distEntry[segmentIdx] : 1200;
  }
  return distEntry;
}


// ─────────────────────────────────────────────────────────────
// SECTION 3 — GRAPH BUILDER
// ─────────────────────────────────────────────────────────────
//
// APPROACH: Line-encoded node names at interchange stations.
//
// Problem: jsnetworkx Graph only stores one edge per node pair.
//   At interchange stations like Kashmere Gate (Red + Yellow + Violet),
//   only one line's edge would survive — causing wrong-line routing.
//
// Solution: At interchange stations, each line gets its own node:
//   "kashmere gate"         → plain node for non-interchange use
//   "kashmere gate__L0"     → Kashmere Gate on Red line (lineIndex 0)
//   "kashmere gate__L1"     → Kashmere Gate on Yellow line (lineIndex 1)
//   "kashmere gate__L6"     → Kashmere Gate on Violet line (lineIndex 6)
//
// Zero-weight transfer edges connect the __L variants to each other,
// so Dijkstra can move between lines at that station.
// The interchange penalty is applied on these transfer edges.
//
// Normal stations (non-interchange) use their plain name — no change.
// The route is post-processed to strip __L suffixes before returning.
//
// ─────────────────────────────────────────────────────────────

function lineNode(station, lineIndex, interchangeSet) {
  if (interchangeSet.has(station)) {
    return station + "__L" + lineIndex;
  }
  return station;
}

function buildGraph(lines, distances, interchangeSet, penalty, graphType, fareStrategy, specialLineFares) {
  const graph = new jsnx.Graph();

  // Step 1: Add all line edges with line-encoded node names at interchanges
  for (let i = 0; i < lines.length; i++) {
    const line      = lines[i];
    const distEntry = distances[i];

    for (let j = 0; j < line.length - 1; j++) {
      const rawS1 = norm(line[j]);
      const rawS2 = norm(line[j + 1]);
      const s1    = lineNode(rawS1, i, interchangeSet);
      const s2    = lineNode(rawS2, i, interchangeSet);
      const segmentMeters = resolveSegmentDistance(distEntry, j);

      let weight;
      if (graphType === "fare") {
        const lineSpecial    = specialLineFares && specialLineFares[i];
        const effectiveStrat = lineSpecial ? lineSpecial.fareStrategy : fareStrategy;
        weight = (effectiveStrat === "station_count") ? 1 : segmentMeters;
      } else {
        weight = segmentMeters;
      }

      graph.addEdge(s1, s2, { weight, lineIndex: i, isTransfer: false });
    }
  }

  // Step 2: At each interchange station, connect all __L variants to each other
  // These transfer edges represent the passenger walking between platforms.
  interchangeSet.forEach((rawStation) => {
    // Find all lines that pass through this station
    const linesHere = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].some(s => norm(s) === rawStation)) {
        linesHere.push(i);
      }
    }
    // Connect every pair of lines at this station
    for (let a = 0; a < linesHere.length; a++) {
      for (let b = a + 1; b < linesHere.length; b++) {
        const nodeA = rawStation + "__L" + linesHere[a];
        const nodeB = rawStation + "__L" + linesHere[b];
        const transferWeight = (graphType === "fare") ? 0 : penalty;
        graph.addEdge(nodeA, nodeB, {
          weight:     transferWeight,
          lineIndex:  linesHere[a],   // "from" line
          isTransfer: true
        });
      }
    }
  });

  return { graph };
}

// Strip __LN suffix to get the real station name
function cleanStation(node) {
  return node.replace(/__L\d+$/, '');
}

// For a given station name (possibly with __LN), get the lineIndex from the graph
// by checking its edge to the next node in path.
function getEdgeLineIndex(graph, n1, n2) {
  const ed = graph.getEdgeData(n1, n2);
  return ed ? ed.lineIndex : null;
}

// ─────────────────────────────────────────────────────────────
// SECTION 4 — FARE LOOKUP
// ─────────────────────────────────────────────────────────────

/**
 * Distance-based fare lookup.
 * @param {number}   totalMeters
 * @param {Object[]} fareSlab    — [{ upToKm, regular, smartCard }, ...]
 * @param {"regular"|"smartCard"} type
 * @returns {number|null}
 */
function getFareByDistance(totalMeters, fareSlab, type) {
  const km = totalMeters / 1000;
  for (const slab of fareSlab) {
    if (km <= slab.upToKm) {
      return (slab[type] !== undefined) ? slab[type] : null;
    }
  }
  const last = fareSlab[fareSlab.length - 1];
  return (last[type] !== undefined) ? last[type] : null;
}

/**
 * Station-count-based fare lookup.
 * @param {number}   hops         — number of station-to-station hops
 * @param {Object[]} fareSlab     — [{ upToStations, regular, smartCard }, ...]
 * @param {"regular"|"smartCard"} type
 * @returns {number|null}
 */
function getFareByStationCount(hops, fareSlab, type) {
  for (const slab of fareSlab) {
    if (hops <= slab.upToStations) {
      return (slab[type] !== undefined) ? slab[type] : null;
    }
  }
  const last = fareSlab[fareSlab.length - 1];
  return (last[type] !== undefined) ? last[type] : null;
}

// ─────────────────────────────────────────────────────────────
// SECTION 5 — REAL DISTANCE FROM PATH
// Reads raw graph (no penalty). Skips transfer edges (weight=0).
// ─────────────────────────────────────────────────────────────

function getRealDistanceMeters(routePath, rawGraph) {
  let total = 0;
  for (let i = 0; i < routePath.length - 1; i++) {
    const ed = rawGraph.getEdgeData(routePath[i], routePath[i + 1]);
    if (ed && !ed.isTransfer) total += ed.weight;
  }
  return total;
}

// ─────────────────────────────────────────────────────────────
// SECTION 6 — TRANSFER DETECTION
// A transfer occurs when we cross a transfer edge (isTransfer=true).
// ─────────────────────────────────────────────────────────────

function countTransfers(routePath, rawGraph) {
  let transfers          = 0;
  const transferStations = [];

  for (let i = 0; i < routePath.length - 1; i++) {
    const ed = rawGraph.getEdgeData(routePath[i], routePath[i + 1]);
    if (ed && ed.isTransfer) {
      transfers++;
      transferStations.push(cleanStation(routePath[i + 1]));
    }
  }

  return { count: transfers, stations: transferStations };
}

// ─────────────────────────────────────────────────────────────
// SECTION 7 — TRAVEL TIME
// Uses the city's actual avg_speed + 7.5 min per interchange
// ─────────────────────────────────────────────────────────────

/**
 * @param {number} totalMeters
 * @param {number} avgSpeedKmph  — from city data file
 * @param {number} numInterchanges
 * @returns {Object}
 */
function calculateTravelTime(totalMeters, avgSpeedKmph, numInterchanges) {
  const speedMps    = (avgSpeedKmph * 1000) / 3600;
  const rideSec     = totalMeters / speedMps;
  const penaltySec  = numInterchanges * 7.5 * 60;  // 7 min 30 sec per interchange
  const totalSec    = rideSec + penaltySec;
  const minutes     = Math.floor(totalSec / 60);
  const seconds     = Math.round(totalSec % 60);

  return {
    display:        `${minutes} min ${seconds} sec`,
    totalSeconds:   Math.round(totalSec),
    rideSeconds:    Math.round(rideSec),
    penaltySeconds: Math.round(penaltySec),
  };
}

// ─────────────────────────────────────────────────────────────
// SECTION 8 — STATION COLOURING & LINE NAME TAGGING
// Reads lineIndex from each edge; skips transfer edges.
// ─────────────────────────────────────────────────────────────

function getStationMeta(routePath, rawGraph, lineColors, lineNames) {
  const colors             = [];
  const lineNamePerStation = [];

  // Build a lineIndex per station by scanning edges
  const stationLine = new Array(routePath.length).fill(null);
  for (let i = 0; i < routePath.length - 1; i++) {
    const ed = rawGraph.getEdgeData(routePath[i], routePath[i + 1]);
    if (ed && !ed.isTransfer) {
      if (stationLine[i]   === null) stationLine[i]   = ed.lineIndex;
      if (stationLine[i+1] === null) stationLine[i+1] = ed.lineIndex;
    }
  }
  // Fill any nulls (transfer-only stations) from neighbours
  for (let i = 0; i < stationLine.length; i++) {
    if (stationLine[i] === null) {
      stationLine[i] = stationLine[i-1] !== undefined ? stationLine[i-1]
                     : stationLine[i+1] !== undefined ? stationLine[i+1]
                     : null;
    }
  }

  for (let i = 0; i < routePath.length; i++) {
    const li = stationLine[i];
    colors.push(li !== null ? (lineColors[li] || "#999999") : "#999999");
    lineNamePerStation.push(li !== null ? (lineNames[li] || "Unknown") : "Unknown");
  }

  return { colors, lineNamePerStation };
}

// ─────────────────────────────────────────────────────────────
// SECTION 9 — FARE RESULT BUILDER
// Handles all four cases precisely:
//   A. Simple distance-based         (single fare table)
//   B. Mixed distance-based          (Delhi: DMRC + RRTS + Rapid Metro)
//   C. Simple station-count-based    (single line or same slab across lines)
//   D. Station-count across interchange (still counts total hops — correct)
// ─────────────────────────────────────────────────────────────

/**
 * Builds the complete fare breakdown for a route.
 * Always returns both Regular Token and Smart Card values.
 *
 * @param {string[]}   routePath
 * @param {jsnx.Graph} rawGraph
 * @param {Object}     cityData    — the imported city data object
 * @returns {Object}
 */
function buildFareResult(routePath, rawGraph, cityData) {
  const { fareStrategy, fareSlab, specialLineFares } = cityData;

  // ── Case C / D: Station-count-based ─────────────────────
  if (fareStrategy === "station_count") {
    const hops      = routePath.length - 1;
    const regular   = getFareByStationCount(hops, fareSlab, "regular");
    const smartCard = getFareByStationCount(hops, fareSlab, "smartCard");
    const saving    = (regular !== null && smartCard !== null) ? (regular - smartCard) : null;

    return {
      regular,
      smartCard,
      smartCardSaving: saving,
      basis:           `${hops} station hop${hops !== 1 ? "s" : ""}`,
      breakdown:
        `${hops} station${hops !== 1 ? "s" : ""} → ₹${regular} (token)` +
        (smartCard !== null ? ` / ₹${smartCard} (smart card)` : ""),
    };
  }

  // ── Case B: Mixed distance-based (special line fares, e.g. Delhi) ──
  if (specialLineFares) {
    // Walk path and group consecutive segments by "fare jurisdiction"
    // All normal DMRC lines form one "core" group so fare doesn't reset on transfer.
    // Independent lines like Rapid Metro/Aqua form special standalone groups.
    const segmentGroups = [];
    let currentGroup    = null;

    for (let i = 0; i < routePath.length - 1; i++) {
      const edge = rawGraph.getEdgeData(routePath[i], routePath[i + 1]);
      if (!edge || edge.isTransfer) continue;  // skip transfer edges

      const isSpecial = specialLineFares[edge.lineIndex];
      const groupId   = isSpecial ? `special_${edge.lineIndex}` : "core";

      if (currentGroup && currentGroup.groupId === groupId) {
        currentGroup.meters += edge.weight;
        currentGroup.hops   += 1;
      } else {
        if (currentGroup) segmentGroups.push(currentGroup);
        currentGroup = { 
          groupId, 
          lineIndex: isSpecial ? edge.lineIndex : -1, // -1 means core
          meters: edge.weight, 
          hops: 1 
        };
      }
    }
    if (currentGroup) segmentGroups.push(currentGroup);

    let totalRegular = 0;
    let totalSmart   = 0;
    let hasNullSmart = false;

    for (const seg of segmentGroups) {
      const special  = seg.lineIndex !== -1 ? specialLineFares[seg.lineIndex] : null;
      const strategy = special ? special.fareStrategy : fareStrategy;
      const slab     = special ? special.fareSlab     : fareSlab;

      let r = 0;
      let s = null;

      if (strategy === "station_count") {
        r = getFareByStationCount(seg.hops, slab, "regular") || 0;
        s = getFareByStationCount(seg.hops, slab, "smartCard");
      } else {
        r = getFareByDistance(seg.meters, slab, "regular") || 0;
        s = getFareByDistance(seg.meters, slab, "smartCard");
      }

      totalRegular += r;
      if (s === null) hasNullSmart = true;
      else totalSmart += s;
    }

    const smartCardFinal = hasNullSmart ? null : totalSmart;
    const saving         = smartCardFinal !== null ? (totalRegular - smartCardFinal) : null;
    const totalKm        = (segmentGroups.reduce((a, g) => a + g.meters, 0) / 1000).toFixed(2);

    return {
      regular:         totalRegular,
      smartCard:       smartCardFinal,
      smartCardSaving: saving,
      basis:           segmentGroups.length > 1 ? `${totalKm} km (multi-system integrated fare)` : `${totalKm} km`,
      breakdown:
        `${totalKm} km → ₹${totalRegular} (token)` +
        (smartCardFinal !== null ? ` / ₹${smartCardFinal} (smart card)` : ""),
    };
  }

  // ── Case A: Simple distance-based (single fare table) ───
  const totalMeters = getRealDistanceMeters(routePath, rawGraph);
  const regular     = getFareByDistance(totalMeters, fareSlab, "regular");
  const smartCard   = getFareByDistance(totalMeters, fareSlab, "smartCard");
  const saving      = (regular !== null && smartCard !== null) ? (regular - smartCard) : null;
  const km          = (totalMeters / 1000).toFixed(2);

  return {
    regular,
    smartCard,
    smartCardSaving: saving,
    basis:           `${km} km`,
    breakdown:
      `${km} km → ₹${regular} (token)` +
      (smartCard !== null ? ` / ₹${smartCard} (smart card)` : ""),
  };
}

// ─────────────────────────────────────────────────────────────
// SECTION 10 — MODULE STATE & GRAPH CACHE
// Graphs are built once per city and cached in memory so
// concurrent/repeated requests never rebuild graphs or block
// the event loop.
// ─────────────────────────────────────────────────────────────

const _cityCache     = new Map();
let _cityData        = null;
let _distFastGraph   = null;  // distance graph + INTERCHANGE_PENALTY_FAST
let _distLeastGraph  = null;  // distance graph + INTERCHANGE_PENALTY_LEAST
let _distRawGraph    = null;  // distance graph, no penalty (real km + transfer detection)
let _fareGraph       = null;  // fare graph (meters or hops)
let _currentCity     = null;

// ─────────────────────────────────────────────────────────────
// SECTION 11 — loadCity()
// ─────────────────────────────────────────────────────────────

/**
 * Dynamically imports a city data file and builds (or restores from cache)
 * all routing graphs. Must be called before getRoute().
 *
 * @param   {string} cityName  — e.g. "delhi", "mumbai", "navi mumbai"
 * @returns {Object}
 */
function loadCity(cityName) {
  if (typeof cityName !== "string" || !cityName.trim()) {
    return { success: false, error: "Invalid city name." };
  }

  const key      = cityName.toLowerCase().trim();
  const fileName = Object.prototype.hasOwnProperty.call(CITY_FILE_MAP, key)
    ? CITY_FILE_MAP[key]
    : null;

  if (!fileName) {
    const available = Object.keys(CITY_FILE_MAP)
      .filter(k => !["ncr", "bengaluru"].includes(k)); // hide aliases from list
    return {
      success:   false,
      error:     `City "${cityName}" not found.`,
      available,
    };
  }

  // Fast path: restore pre-built graphs from in-memory cache
  if (_cityCache.has(fileName)) {
    const cached    = _cityCache.get(fileName);
    _cityData       = cached.cityData;
    _distFastGraph  = cached.distFastGraph;
    _distLeastGraph = cached.distLeastGraph;
    _distRawGraph   = cached.distRawGraph;
    _fareGraph      = cached.fareGraph;
    _currentCity    = key;

    return {
      success:       true,
      city:          _currentCity,
      totalStations: cached.totalStations,
      lines:         _cityData.lineNames,
      fareStrategy:  _cityData.fareStrategy,
    };
  }

  // Dynamically require the city data file (once per city)
  const filePath = path.join(__dirname, "city_data", `${fileName}.js`);
  let loadedData;
  try {
    loadedData = require(filePath);
  } catch (err) {
    return {
      success: false,
      error:   `Failed to load city data for "${cityName}": ${err.message}`,
    };
  }

  _cityData    = loadedData;
  _currentCity = key;

  const { lines, distances, fareStrategy, specialLineFares } = _cityData;

  // ── Auto-detect interchange stations from line data ───────────────────────
  // Treat EVERY station that appears on 2+ distinct lines as an interchange.
  const normalizedLines = lines.map(line => line.map(norm));
  const stationLineMap  = new Map(); // station → Set of lineIndices it appears on
  for (let li = 0; li < normalizedLines.length; li++) {
    for (const s of normalizedLines[li]) {
      if (!stationLineMap.has(s)) stationLineMap.set(s, new Set());
      stationLineMap.get(s).add(li);
    }
  }
  const interchangeSet = new Set(
    [...stationLineMap.entries()]
      .filter(([, lineSet]) => lineSet.size >= 2)
      .map(([station]) => station)
  );

  // Build all four graphs once and cache them
  ({ graph: _distFastGraph  } = buildGraph(lines, distances, interchangeSet, INTERCHANGE_PENALTY_FAST,  "distance", null,         null));
  ({ graph: _distLeastGraph } = buildGraph(lines, distances, interchangeSet, INTERCHANGE_PENALTY_LEAST, "distance", null,         null));
  ({ graph: _distRawGraph   } = buildGraph(lines, distances, interchangeSet, 0,                         "distance", null,         null));
  ({ graph: _fareGraph      } = buildGraph(lines, distances, interchangeSet, 0,                         "fare",     fareStrategy, specialLineFares || null));

  const totalStations = new Set(lines.flat().map(norm)).size;

  _cityCache.set(fileName, {
    cityData:       _cityData,
    distFastGraph:  _distFastGraph,
    distLeastGraph: _distLeastGraph,
    distRawGraph:   _distRawGraph,
    fareGraph:      _fareGraph,
    totalStations,
  });

  return {
    success:       true,
    city:          _currentCity,
    totalStations,
    lines:         _cityData.lineNames,
    fareStrategy,
  };
}

// ─────────────────────────────────────────────────────────────
// SECTION 12 — getRoute()
// ─────────────────────────────────────────────────────────────

/**
 * Find a route between two stations in the loaded city.
 *
 * @param   {string} from
 * @param   {string} to
 * @param   {"fastest"|"least_interchange"|"cheapest"} mode
 * @returns {Object}
 */
function getRoute(from, to, mode = "fastest") {
  if (!_cityData) {
    return { error: "No city loaded. Call loadCity(cityName) first." };
  }

  const src  = norm(from);
  const dest = norm(to);

  if (src === dest) {
    return { error: "Source and destination are the same station." };
  }

  // Select which graph to run Dijkstra on
  let activeGraph;
  if      (mode === "fastest")            activeGraph = _distFastGraph;
  else if (mode === "least_interchange")  activeGraph = _distLeastGraph;
  else if (mode === "cheapest")           activeGraph = _fareGraph;
  else return {
    error: `Unknown mode "${mode}". Valid modes: "fastest", "least_interchange", "cheapest".`
  };

  // Interchange stations are stored as "name__LN" nodes, not plain names.
  // Check both the plain name AND any line-encoded variant.
  function existsInGraph(name, graph) {
    if (graph.hasNode(name)) return true;
    return Array.from(graph.nodes()).some(n => cleanStation(n) === name);
  }
  if (!existsInGraph(src, activeGraph)) {
    return { error: `Station "${from}" not found in ${_currentCity} metro network.` };
  }
  if (!existsInGraph(dest, activeGraph)) {
    return { error: `Station "${to}" not found in ${_currentCity} metro network.` };
  }

  try {
    // ── Resolve node names with __LN encoding ─────────────
    // src/dest may be interchange stations — try plain name first,
    // if not found try any __L variant.
    function resolveNode(name, graph) {
      if (graph.hasNode(name)) return name;
      // Try line-encoded variants
      const nodes = Array.from(graph.nodes());
      const match = nodes.find(n => n === name + "__L0" || n.startsWith(name + "__L"));
      return match || name;
    }
    const srcNode  = resolveNode(src, activeGraph);
    const destNode = resolveNode(dest, activeGraph);

    // ── Run Dijkstra ──────────────────────────────────────
    let rawPath = jsnx.dijkstraPath(activeGraph, {
      source: srcNode,
      target: destNode,
      weight: "weight",
    });

    // ── LEAST-INTERCHANGE OPTIMISATION ────────────────────
    // The 999,999 m penalty can produce a route that is physically
    // much longer yet achieves the SAME transfer count as the fastest
    // route (because both routes happen to need 1 transfer).
    // In that case the longer route is strictly worse — same transfers,
    // more time and distance.  Fix: after finding the least-interchange
    // path, also run the fastest graph.  If fastest.transfers <=
    // least_interchange.transfers, swap to the faster path.
    if (mode === "least_interchange") {
      try {
        const fSrc  = resolveNode(src,  _distFastGraph);
        const fDest = resolveNode(dest, _distFastGraph);
        const fastRaw    = jsnx.dijkstraPath(_distFastGraph, { source: fSrc, target: fDest, weight: "weight" });
        const fastXfers  = countTransfers(fastRaw, _distRawGraph);
        const leastXfers = countTransfers(rawPath,  _distRawGraph);
        if (fastXfers.count <= leastXfers.count) {
          // Fastest is at least as good in interchanges — use it.
          rawPath = fastRaw;
        }
      } catch (_) {
        // Fastest path failed (shouldn't happen) — keep least_interchange result.
      }
    }

    // Strip __LN suffixes and remove consecutive duplicates (same physical station)
    const routePath = [];
    for (const node of rawPath) {
      const clean = cleanStation(node);
      if (routePath.length === 0 || routePath[routePath.length - 1] !== clean) {
        routePath.push(clean);
      }
    }

    // Build a "resolved path" that maps back to actual graph nodes for edge lookups
    const resolvedPath = rawPath;

    // ── Transfer detection (use raw resolvedPath with __L nodes) ──
    const transferInfo = countTransfers(resolvedPath, _distRawGraph);

    // ── Real distance ──────────────────────────────────────
    const realMeters = getRealDistanceMeters(resolvedPath, _distRawGraph);

    // ── Travel time ────────────────────────────────────────
    const travelTime = calculateTravelTime(
      realMeters,
      _cityData.avg_speed,
      transferInfo.count
    );

    // ── Per-station colors and line names ─────────────────
    const { colors, lineNamePerStation } = getStationMeta(
      resolvedPath,
      _distRawGraph,
      _cityData.lineColors,
      _cityData.lineNames
    );

    // ── Fare ───────────────────────────────────────────────
    const fare = buildFareResult(resolvedPath, _distRawGraph, _cityData);

    return {
      success:        true,
      mode,
      city:           _currentCity,
      from:           routePath[0],
      to:             routePath[routePath.length - 1],
      route:          routePath,
      totalStations:  routePath.length,
      totalDistance:  `${(realMeters / 1000).toFixed(2)} km`,
      totalDistanceM: Math.round(realMeters),
      travelTime,
      transfers: {
        count:    transferInfo.count,
        stations: transferInfo.stations,
      },
      lineNames: lineNamePerStation,
      colors,
      fare: {
        regularToken:    `₹${fare.regular}`,
        smartCard:       fare.smartCard !== null ? `₹${fare.smartCard}` : "Not available",
        smartCardSaving: fare.smartCardSaving !== null
                           ? `Save ₹${fare.smartCardSaving} with Smart Card`
                           : null,
        basis:     fare.basis,
        breakdown: fare.breakdown,
      },
    };

  } catch (err) {
    return {
      error:   `No route found between "${from}" and "${to}".`,
      details: err.message,
      hint:    `Check station name spelling. Call listStations() to see all valid names.`,
    };
  }
}

// ─────────────────────────────────────────────────────────────
// SECTION 13 — UTILITY FUNCTIONS
// ─────────────────────────────────────────────────────────────

/** All normalised station names for the loaded city (sorted) */
function listStations() {
  if (!_cityData) return { error: "No city loaded." };
  return [...new Set(_cityData.lines.flat().map(norm))].sort();
}
// Also remove __L suffix from getMinWeightEdge helper if present

/** Interchange stations for the loaded city */
function listInterchanges() {
  if (!_cityData) return { error: "No city loaded." };
  return _cityData.interchange_stations;
}

/** All supported city names (aliases hidden) */
function listCities() {
  return Object.keys(CITY_FILE_MAP)
    .filter(k => !["ncr", "bengaluru"].includes(k));
}

/** Check if a station name is valid in the loaded city */
function stationExists(stationName) {
  if (!_distRawGraph) return false;
  const n = norm(stationName);
  if (_distRawGraph.hasNode(n)) return true;
  // Check __L variants for interchange stations
  return Array.from(_distRawGraph.nodes()).some(node => cleanStation(node) === n);
}

/** Currently loaded city */
function getCurrentCity() {
  return _currentCity;
}

// ─────────────────────────────────────────────────────────────
// SECTION 14 — EXPORTS
// ─────────────────────────────────────────────────────────────

module.exports = {
  loadCity,           // loadCity("delhi")
  getRoute,           // getRoute("kashmere gate", "hauz khas", "fastest")
  listStations,       // All station names in loaded city
  listInterchanges,   // Interchange stations in loaded city
  listCities,         // All supported cities
  stationExists,      // stationExists("rajiv chowk") → true/false
  getCurrentCity,     // Currently loaded city name
};

// ─────────────────────────────────────────────────────────────
// EXPRESS INTEGRATION EXAMPLE
// ─────────────────────────────────────────────────────────────
//
//   const metro = require("./Metro_system_engine");
//
//   // Route query
//   app.get("/api/route", (req, res) => {
//     const { city, from, to, mode } = req.query;
//     const load = metro.loadCity(city);
//     if (!load.success) return res.status(404).json(load);
//     res.json(metro.getRoute(from, to, mode));
//   });
//
//   // Station list (for frontend search / autocomplete)
//   app.get("/api/stations", (req, res) => {
//     const { city } = req.query;
//     const load = metro.loadCity(city);
//     if (!load.success) return res.status(404).json(load);
//     res.json({ stations: metro.listStations() });
//   });
//
//   // Supported cities list
//   app.get("/api/cities", (_req, res) => {
//     res.json({ cities: metro.listCities() });
//   });
//
// ─────────────────────────────────────────────────────────────
// SAMPLE API RESPONSE — getRoute("kashmere gate","hauz khas","fastest")
// ─────────────────────────────────────────────────────────────
//
//  {
//    "success": true,
//    "mode": "fastest",
//    "city": "delhi",
//    "from": "kashmere gate",
//    "to": "hauz khas",
//    "route": ["kashmere gate", "rajiv chowk", ..., "hauz khas"],
//    "totalStations": 9,
//    "totalDistance": "10.56 km",
//    "totalDistanceM": 10560,
//    "travelTime": {
//      "display": "26 min 10 sec",
//      "totalSeconds": 1570,
//      "rideSeconds": 1120,
//      "penaltySeconds": 450
//    },
//    "transfers": { "count": 1, "stations": ["rajiv chowk"] },
//    "lineNames": ["Yellow", "Yellow", ..., "Magenta"],
//    "colors":    ["#FFD700", "#FFD700", ..., "#FF00FF"],
//    "fare": {
//      "regularToken": "₹30",
//      "smartCard": "₹27",
//      "smartCardSaving": "Save ₹3 with Smart Card",
//      "basis": "10.56 km",
//      "breakdown": "10.56 km → ₹30 (token) / ₹27 (smart card)"
//    }
//  }
//
// ─────────────────────────────────────────────────────────────