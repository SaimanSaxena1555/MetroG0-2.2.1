"use strict";
// ============================================================
//  SERVER.JS  —  MetroGo Express API
//  Backend for the MetroGo Indian Metro Route Finder
//
//  START:   node server.js
//  DEV:     nodemon server.js
//
//  BASE URL (dev):  http://localhost:3000
//
//  ENDPOINTS
//  ─────────────────────────────────────────────────────────
//  POST  /api/route          Find a route between two stations
//  GET   /api/stations       List all stations for a city
//  GET   /api/interchanges   List interchange stations for a city
//  GET   /api/cities         List all supported cities
//  GET   /api/health         Health check
// ============================================================

const express = require("express");
const cors    = require("cors");
const metro   = require("./Metro_System_Engine");

const app  = express();
const PORT = process.env.PORT || 3000;

app.disable("x-powered-by");
app.set("trust proxy", 1);

// ─────────────────────────────────────────────────────────────
// MIDDLEWARE — Security Headers, CORS, Body Limit, Rate Limiter
// ─────────────────────────────────────────────────────────────

const ALLOWED_LOCAL_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:4173",
  "http://127.0.0.1:4173",
]);
const EXTRA_ORIGINS = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow non-browser clients (curl, server healthchecks) with no Origin header
    if (!origin) return callback(null, true);
    if (
      ALLOWED_LOCAL_ORIGINS.has(origin) ||
      EXTRA_ORIGINS.includes("*") ||
      EXTRA_ORIGINS.includes(origin) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error("CORS origin not allowed"), false);
  },
  methods: ["GET", "POST", "OPTIONS"],
}));

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "geolocation=(), microphone=(), camera=()");
  next();
});

app.use(express.json({ limit: "16kb" }));

// Simple sliding-window in-memory rate limiter (120 req/min per IP)
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX_REQ   = 120;
const rateBuckets    = new Map();

const rateCleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [ip, bucket] of rateBuckets.entries()) {
    if (now >= bucket.resetAt) rateBuckets.delete(ip);
  }
}, RATE_WINDOW_MS);
rateCleanupTimer.unref();

app.use("/api/", (req, res, next) => {
  const ip  = req.ip || "unknown";
  const now = Date.now();
  let bucket = rateBuckets.get(ip);

  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
    rateBuckets.set(ip, bucket);
  }

  bucket.count += 1;
  res.setHeader("X-RateLimit-Limit", String(RATE_MAX_REQ));
  res.setHeader("X-RateLimit-Remaining", String(Math.max(0, RATE_MAX_REQ - bucket.count)));

  if (bucket.count > RATE_MAX_REQ) {
    const retryAfterSec = Math.ceil((bucket.resetAt - now) / 1000);
    res.setHeader("Retry-After", String(retryAfterSec));
    return res.status(429).json({
      success: false,
      error: "Too many requests. Please slow down and try again shortly.",
    });
  }
  return next();
});

// ─────────────────────────────────────────────────────────────
// REQUEST LOGGER (dev only)
// ─────────────────────────────────────────────────────────────

app.use((req, _res, next) => {
  if (process.env.NODE_ENV !== "production") {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  }
  next();
});

// ─────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────

const MAX_FIELD_LENGTH = 120;

/**
 * Validate that required fields are present, non-empty strings within bounds.
 * Returns an error message string, or null if all fields are valid.
 */
function validateRequired(body, fields) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Request body must be a JSON object.";
  }
  for (const field of fields) {
    if (!body[field] || typeof body[field] !== "string" || !body[field].trim()) {
      return `Missing or empty required field: "${field}"`;
    }
    if (body[field].trim().length > MAX_FIELD_LENGTH) {
      return `Field "${field}" exceeds maximum length (${MAX_FIELD_LENGTH} characters).`;
    }
  }
  return null;
}

/**
 * Standard error response.
 */
function sendError(res, status, message, details = null) {
  const body = { success: false, error: message };
  if (details) body.details = details;
  return res.status(status).json(body);
}

// ─────────────────────────────────────────────────────────────
// ROUTE HELPERS — Load city once per request
// (Metro engine is stateful: loadCity() must be called before
//  getRoute(). Since Node.js is single-threaded, this is safe
//  for a single-server setup. For multi-instance deployments,
//  each instance keeps its own state.)
// ─────────────────────────────────────────────────────────────

/**
 * Loads a city into the engine.
 * Returns { ok: true } or { ok: false, res: already-sent response }.
 */
function loadCityOrFail(res, city) {
  if (!city || typeof city !== "string" || !city.trim()) {
    sendError(res, 400, 'Missing or empty required field: "city"');
    return { ok: false };
  }
  if (city.trim().length > 64) {
    sendError(res, 400, 'Field "city" exceeds maximum length.');
    return { ok: false };
  }

  const result = metro.loadCity(city.trim());

  if (!result.success) {
    sendError(res, 404, result.error, { available: result.available });
    return { ok: false };
  }

  return { ok: true, cityInfo: result };
}

// ─────────────────────────────────────────────────────────────
// ENDPOINT 1 — POST /api/route
// ─────────────────────────────────────────────────────────────
//
//  Request body (JSON):
//  {
//    "city": "delhi",
//    "from": "kashmere gate",
//    "to":   "hauz khas",
//    "mode": "fastest"          // "fastest" | "least_interchange" | "cheapest"
//  }
//
//  Response (success):
//  {
//    "success": true,
//    "mode": "fastest",
//    "city": "delhi",
//    "from": "kashmere gate",
//    "to":   "hauz khas",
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
//    "lineNames": ["Yellow", ..., "Magenta"],
//    "colors":    ["#FFD700", ..., "#FF00FF"],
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

app.post("/api/route", (req, res) => {
  // ── Validate required fields ──────────────────────────────
  const validErr = validateRequired(req.body, ["city", "from", "to"]);
  if (validErr) return sendError(res, 400, validErr);

  const { city, from, to } = req.body;
  const mode = (req.body.mode || "fastest").trim().toLowerCase();

  // ── Validate mode ─────────────────────────────────────────
  const validModes = ["fastest", "least_interchange", "cheapest"];
  if (!validModes.includes(mode)) {
    return sendError(
      res, 400,
      `Invalid mode "${mode}". Valid modes: ${validModes.join(", ")}.`
    );
  }

  // ── Same station check ────────────────────────────────────
  if (from.trim().toLowerCase() === to.trim().toLowerCase()) {
    return sendError(res, 400, "Source and destination cannot be the same station.");
  }

  // ── Load city ─────────────────────────────────────────────
  const { ok } = loadCityOrFail(res, city);
  if (!ok) return;

  // ── Calculate route ───────────────────────────────────────
  const result = metro.getRoute(from.trim(), to.trim(), mode);

  if (result.error) {
    // Station not found OR no path exists
    const status = result.error.includes("not found") ? 404 : 422;
    return sendError(res, status, result.error, {
      details: result.details || null,
      hint:    result.hint    || null,
    });
  }

  return res.status(200).json(result);
});

// ─────────────────────────────────────────────────────────────
// ENDPOINT 2 — GET /api/stations?city=delhi
// Returns sorted list of all station names for the city.
// Used by the frontend for search autocomplete.
// ─────────────────────────────────────────────────────────────

app.get("/api/stations", (req, res) => {
  const { ok } = loadCityOrFail(res, req.query.city);
  if (!ok) return;

  const stations = metro.listStations();

  return res.status(200).json({
    success:  true,
    city:     metro.getCurrentCity(),
    count:    stations.length,
    stations,
  });
});

// ─────────────────────────────────────────────────────────────
// ENDPOINT 3 — GET /api/interchanges?city=delhi
// Returns interchange station list for the city.
// ─────────────────────────────────────────────────────────────

app.get("/api/interchanges", (req, res) => {
  const { ok } = loadCityOrFail(res, req.query.city);
  if (!ok) return;

  const interchanges = metro.listInterchanges();

  return res.status(200).json({
    success:      true,
    city:         metro.getCurrentCity(),
    count:        interchanges.length,
    interchanges,
  });
});

// ─────────────────────────────────────────────────────────────
// ENDPOINT 4 — GET /api/cities
// Returns list of all supported city names.
// ─────────────────────────────────────────────────────────────

app.get("/api/cities", (_req, res) => {
  const cities = metro.listCities();
  return res.status(200).json({
    success: true,
    count:   cities.length,
    cities,
  });
});

// ─────────────────────────────────────────────────────────────
// ENDPOINT 5 — GET /api/health
// Simple health check. Used by deployment platforms.
// ─────────────────────────────────────────────────────────────

app.get("/api/health", (_req, res) => {
  return res.status(200).json({
    success:     true,
    status:      "ok",
    service:     "MetroGo API",
    timestamp:   new Date().toISOString(),
    cities:      metro.listCities().length,
    currentCity: metro.getCurrentCity() || "none",
  });
});

// ─────────────────────────────────────────────────────────────
// 404 — Unknown routes
// ─────────────────────────────────────────────────────────────

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    error:   `Endpoint not found: ${req.method} ${req.url}`,
    hint:    "Available: POST /api/route | GET /api/stations | GET /api/interchanges | GET /api/cities | GET /api/health",
  });
});

// ─────────────────────────────────────────────────────────────
// GLOBAL ERROR HANDLER
// Catches any unhandled errors thrown inside route handlers.
// ─────────────────────────────────────────────────────────────

app.use((err, _req, res, _next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ success: false, error: "Malformed JSON payload." });
  }
  if (err && err.message === "CORS origin not allowed") {
    return res.status(403).json({ success: false, error: "CORS origin not allowed." });
  }
  console.error("[SERVER ERROR]", err);
  return res.status(500).json({
    success: false,
    error:   "Internal server error.",
    details: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

// ─────────────────────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────────────────────

if (require.main === module) {
  app.listen(PORT, () => {
    console.log("─────────────────────────────────────────");
    console.log(`  MetroGo API running on port ${PORT}`);
    console.log(`  http://localhost:${PORT}/api/health`);
    console.log("─────────────────────────────────────────");
  });
}

module.exports = app; // for testing & serverless