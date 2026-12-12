// server.js — Sloty Backend
require("dns").setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1"]);
require("node:dns/promises").setDefaultResultOrder("ipv4first");
require("dotenv").config();

const express   = require("express");
const http      = require("http");
const cors      = require("cors");
const helmet    = require("helmet");
const compression = require("compression");
const mongoSanitize = require("express-mongo-sanitize");
const morgan    = require("morgan");
const rateLimit = require("express-rate-limit");
const mongoose  = require("mongoose");
const { initSocket, emitToRoom } = require("./config/socket");
const { runReminderCheck } = require("./config/reminderJob");
const { runRevisitCheck } = require("./config/revisitJob");
const { runNoShowCheck }  = require("./config/noShowJob");
const { runAbandonedPaymentCleanup } = require("./config/abandonedPaymentJob");

// Tuned specifically for Render's free tier + MongoDB Atlas M0 combo:
// serverSelectionTimeoutMS is raised well above the driver default's
// failure window so a cold-started process has real time to finish
// establishing the connection, rather than failing fast the way a
// true serverless function would want to. maxPoolSize is kept modest
// since Atlas M0 caps concurrent connections at 500 total — no need
// to claim more than this app actually uses. family:4 avoids slow or
// failed connection attempts some networks hit on IPv6 SRV lookups.
mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  connectTimeoutMS: 30000,
  maxPoolSize: 10,
  minPoolSize: 1,
  family: 4,
})
  .then(() => {
    console.log("✅ MongoDB Connected");
    // One-time migration: the old (phone, role) index blocked every
    // second phone-less (Google-only) account — see models/User.js.
    require("./models/User").collection.dropIndex("phone_1_role_1")
      .then(() => console.log("✅ Dropped old phone_1_role_1 index"))
      .catch(() => {}); // already gone
    require("./utils/referralSystem").backfillReferralCodes(require("./models/User"))
      .then(n => { if (n) console.log(`✅ Issued referral codes to ${n} account(s)`); })
      .catch(err => console.error("Referral code backfill error:", err.message));
  })
  .catch(err => { console.error("❌ MongoDB Failed:", err.message); process.exit(1); });

// Lifecycle logging — without this, a dropped connection (Atlas M0 is
// known to silently close idle sockets after a few hours) shows up to
// users only as a vague, unexplained failure, with nothing in the
// logs pointing at the database as the actual cause.
mongoose.connection.on("disconnected", () => console.warn("⚠️  MongoDB disconnected"));
mongoose.connection.on("reconnected",  () => console.log("✅ MongoDB reconnected"));
mongoose.connection.on("error",        (e) => console.error("❌ MongoDB connection error:", e.message));

const app = express();

// Render (like most cloud hosts) sits in front of your app as a
// reverse proxy — without this, express-rate-limit can't safely
// determine a request's real IP from the X-Forwarded-For header and
// throws ERR_ERL_UNEXPECTED_X_FORWARDED_FOR. The value must equal the
// real number of proxies: trusting a hop that isn't there lets a client
// pick its own IP with X-Forwarded-For and dodge every rate limit. So
// it is 1 (Render) in production and 0 when the server is reached directly.
const trustProxy = Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === "production" ? 1 : 0));
app.set("trust proxy", Number.isInteger(trustProxy) && trustProxy >= 0 ? trustProxy : 0);

// Explicit CSP — the default helmet CSP would silently block Razorpay's
// checkout script and Google's OAuth/Maps scripts (both loaded from
// external domains), since it locks script-src to 'self' by default.
// This explicitly allows only the specific third-party domains this
// app actually uses, rather than either breaking payments/Google
// sign-in or disabling CSP entirely — the same directive is exactly
// what stops an attacker from injecting an unrelated ad/tracking
// script even if some other part of the app had an XSS bug, since the
// browser refuses to execute or load anything from a domain not
// explicitly listed here.
// Gzips every JSON/HTML response — cheap CPU cost, meaningfully smaller
// payloads over the wire, especially for the larger list endpoints
// (bookings/stores) and on mobile connections.
app.use(compression());

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://checkout.razorpay.com", "https://accounts.google.com", "https://apis.google.com"],
      connectSrc: ["'self'", "https://api.razorpay.com", "https://lumberjack.razorpay.com", "https://accounts.google.com", "https://www.googleapis.com"],
      frameSrc: ["https://api.razorpay.com", "https://accounts.google.com"],
      imgSrc: ["'self'", "data:", "https:"], // "https:" broad here since store/profile photos come from Cloudinary's dynamic URLs
      styleSrc: ["'self'", "'unsafe-inline'"], // inline styles are used throughout the frontend's component styling
    },
  },
}));

// Allow both localhost (browser testing on this PC) and any LAN IP
// (phone testing on the same WiFi) — CORS checks the exact origin
// string, so a fixed single value would silently block the other one.
// DEV ONLY — accepts requests from any origin, so any device on your
// local network (phone, tablet, another laptop) can reach the API
// during testing. Tighten this back to a specific origin before
// deploying to production.
// CORS: reads allowed origins from ALLOWED_ORIGINS (comma-separated)
// when set — this is what you configure once you deploy to production,
// e.g. ALLOWED_ORIGINS=https://sloty.app,https://www.sloty.app
// Until then (no env var set), falls back to accepting localhost and
// any local network IP, so local dev + phone testing over WiFi keeps
// working exactly as it does today without any extra setup.
const configuredOrigins = (process.env.ALLOWED_ORIGINS || "")
  .split(",").map(o => o.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true); // same-origin/non-browser requests (e.g. curl, mobile app webviews)
    if (configuredOrigins.length > 0) {
      // Production mode — strict allowlist only.
      return configuredOrigins.includes(origin)
        ? callback(null, true)
        : callback(new Error("Not allowed by CORS"));
    }
    // No ALLOWED_ORIGINS configured. In production this must NOT fall
    // through to the permissive dev regex below — that would silently
    // accept any localhost/LAN-shaped origin from the public internet
    // (combined with credentials:true) simply because someone forgot to
    // set the env var. Fail closed instead of failing open.
    if (process.env.NODE_ENV === "production") {
      return callback(new Error("Not allowed by CORS — ALLOWED_ORIGINS is not configured"));
    }
    // Dev mode fallback — localhost + any local network IP.
    const isDevOrigin = origin === "http://localhost:5173"
      || /^http:\/\/192\.168\.\d+\.\d+:5173$/.test(origin)
      || /^http:\/\/10\.\d+\.\d+\.\d+:5173$/.test(origin);
    callback(null, isDevOrigin);
  },
  credentials: true,
}));

// Razorpay's server-to-server payment webhook: needs the raw body for its
// signature, and Razorpay's retries mustn't count against client limits.
app.post("/api/payments/webhook", express.raw({ type: "application/json", limit: "1mb" }), require("./controllers/paymentController").razorpayWebhook);

const limiter = rateLimit({ windowMs: 15*60*1000, max: 200, message: { success: false, message: "Too many requests." } });
app.use("/api/", limiter);

// Sensitive endpoints get a much tighter budget than the general API
// limiter above — 200 req/15min per IP is fine for normal browsing but
// does almost nothing to slow down password/OTP guessing.
//
// Only the sign-in steps are limited this tightly. This used to cover all
// of /api/auth and /api/payments, including GET /auth/me, which runs on
// every page load: a few reloads (or several people on one Wi-Fi/mobile
// network sharing an IP) used up the 20, /auth/me failed, and the app
// logged the user out.
const tooMany = { success: false, message: "Too many attempts. Please try again later." };
// Login: only failed attempts count, so guessing is still capped but many
// people signing in successfully from one network are never blocked.
const loginLimiter = rateLimit({ windowMs: 15*60*1000, max: 20, skipSuccessfulRequests: true, message: tooMany });
app.post(["/api/auth/login", "/api/auth/google", "/api/auth/firebase-login"], loginLimiter);
// Sign-up: every attempt counts (each success creates an account).
const registerLimiter = rateLimit({ windowMs: 15*60*1000, max: 20, message: tooMany });
app.post("/api/auth/register", registerLimiter);
// Payments are signed-in requests, so count them per account (by token)
// rather than per IP. Requests with no token fall back to the IP.
const paymentLimiter = rateLimit({
  windowMs: 15*60*1000, max: 30, message: tooMany,
  keyGenerator: (req) => {
    const auth = req.headers.authorization || "";
    return auth.startsWith("Bearer ")
      ? "tok:" + require("crypto").createHash("sha256").update(auth.slice(7)).digest("hex")
      : "ip:" + req.ip;
  },
});
app.use("/api/payments", paymentLimiter);

// Images go to Cloudinary and only their links come here, so 1 MB is plenty
// (12 MB let one request push a 5 MB avatar into the database).
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Strips out any request body/query/param keys starting with "$" or
// containing "." — MongoDB's own query-operator syntax. Without this,
// a maliciously crafted JSON body (e.g. {"email": {"$ne": null}})
// could manipulate a query's actual logic instead of being treated as
// a literal value to search for, since Express's JSON parser has no
// way to know the difference on its own. MUST run after the body
// parsers above — mongoSanitize only sees req.body once express.json()
// has actually populated it; running it earlier silently sanitizes
// nothing but req.query/req.params.
app.use(mongoSanitize());

if (process.env.NODE_ENV === "development") app.use(morgan("dev"));

app.get("/", (req, res) => {
  res.json({ success: true, app: "Sloty API 🚀", status: "Running" });
});

app.use("/api/auth",          require("./routes/auth"));
app.use("/api/stores",        require("./routes/stores"));
app.use("/api/bookings",      require("./routes/bookings"));
app.use("/api/notifications", require("./routes/notifications"));
app.use("/api/support",       require("./routes/support"));
app.use("/api/chat",          require("./routes/chat"));
app.use("/api/referral",      require("./routes/referral"));
app.use("/api/assistant",     require("./routes/assistant"));
app.use("/api/offers",        require("./routes/offers"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/settlements", require("./routes/settlements"));
app.use("/api/analytics", require("./routes/analytics"));
app.use("/api/settings", require("./routes/settings"));

app.use("*", (req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// Hardened so an unexpected error (e.g. a raw database error, a bug
// somewhere that wasn't caught by that route's own try/catch) never
// leaks internal details like a connection string, file path, or stack
// trace to the client — only ever a generic message. Full detail still
// goes to your own server logs via console.error, just never in the
// HTTP response itself.
app.use((err, req, res, next) => {
  if (err.type === "entity.too.large") return res.status(413).json({ success: false, message: "That request is too large." });
  if (err.type === "entity.parse.failed") return res.status(400).json({ success: false, message: "The request body isn't valid JSON." });
  console.error("Unhandled error:", err.message);
  const isDev = process.env.NODE_ENV === "development";
  res.status(err.status || 500).json({
    success: false,
    message: isDev ? (err.message || "Something went wrong!") : "Something went wrong. Please try again.",
  });
});

// Socket.io needs the raw HTTP server, not just the Express app
const server = http.createServer(app);
initSocket(server);

// Location-aware "time to head out" reminders — checks every 60s for
// confirmed bookings today whose travel-time window has arrived, and
// pushes a reminder exactly once (uses the existing reminderSent flag).
setInterval(() => {
  runReminderCheck().catch(err => console.error("Reminder job error:", err.message));
}, 60 * 1000);

// Revisit nudges aren't time-critical to the minute — checking every 6
// hours is plenty, and keeps this cheap to run continuously.
setInterval(() => {
  runRevisitCheck().catch(err => console.error("Revisit job error:", err.message));
}, 6 * 60 * 60 * 1000);

// No-show detection — runs every 30 minutes to catch expired confirmed
// bookings and mark them as no_show, incrementing the customer's count.
setInterval(() => {
  runNoShowCheck().catch(err => console.error("No-show job error:", err.message));
}, 30 * 60 * 1000);

// checked every 10 minutes — frequent enough that an abandoned upi
// booking's slot doesn't stay locked for long, cheap enough to run
// continuously without concern.
setInterval(() => {
  runAbandonedPaymentCleanup().catch(err => console.error("abandoned payment cleanup error:", err.message));
}, 10 * 60 * 1000);

const PORT = process.env.PORT || 5001;

// The actual fix for the intermittent "database" error some new
// customers hit — previously the server started accepting requests
// immediately, with no guarantee MongoDB had finished connecting yet.
// On a Render free-tier cold start, that gap was real: a login request
// could land, and its User.findOne()/create() would either buffer and
// time out, or fail server selection outright, surfacing as a vague,
// hard-to-explain error. Now the server genuinely waits for a
// confirmed connection before opening the door to any request at all.
const startServer = () => {
  // Catch up immediately on boot rather than waiting for the first
  // 30-min tick — after a cold start (or a host that keeps sleeping
  // before 30 min of uptime) the interval alone may never fire.
  runNoShowCheck().catch(err => console.error("No-show job error:", err.message));
  server.listen(PORT, () => {
    console.log("═══════════════════════════════════════");
    console.log("  📍 Sloty Backend Server");
    console.log("═══════════════════════════════════════");
    console.log(`  🚀 Running on port ${PORT}`);
    console.log(`  📡 API: http://localhost:${PORT}`);
    console.log(`  🔌 Socket.io attached`);
    console.log("═══════════════════════════════════════");
  });
};

// readyState 1 means already connected — covers the normal case where
// the connection finishes well before the file reaches this point.
// Otherwise, wait for Mongoose's own "connected" event rather than
// guessing at a delay, so this works correctly whether the connection
// takes 200ms or 20 seconds on a cold start.
if (mongoose.connection.readyState === 1) {
  startServer();
} else {
  mongoose.connection.once("connected", startServer);
}