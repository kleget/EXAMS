"use strict";

const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const zlib = require("node:zlib");
const { DatabaseSync } = require("node:sqlite");

// 1. Load .env without external dependencies
function loadDotEnv(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadDotEnv(path.join(__dirname, ".env"));

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";
const DB_PATH = path.resolve(__dirname, process.env.DB_PATH || "./data/app.sqlite");
const INVITE_CODE = (process.env.INVITE_CODE || "").trim();
const SESSION_COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "vmo_sid";
const SESSION_TTL_DAYS = Math.max(1, Number(process.env.SESSION_TTL_DAYS || 30));
const SESSION_TTL_MS = SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;
const COOKIE_SECURE_MODE = (process.env.COOKIE_SECURE || "auto").toLowerCase(); // true | false | auto
const TRUST_PROXY = String(process.env.TRUST_PROXY || "true").toLowerCase() === "true";
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

// Prefer built dist/ directory if built, falling back to live site/ and база_знаний/
const DIST_PUBLIC = path.join(__dirname, "dist", "public");
const DIST_KB = path.join(__dirname, "dist", "база_знаний");
const PUBLIC_ROOT = fs.existsSync(path.join(DIST_PUBLIC, "index.html"))
  ? DIST_PUBLIC
  : path.join(__dirname, "site");
const KB_ROOT = fs.existsSync(DIST_KB)
  ? DIST_KB
  : path.join(__dirname, "база_знаний");

// Blocked sensitive files (e.g. attendance roster with classmates' names)
const BLOCKED_BASENAMES = new Set([
  "Ведомость_посещаемости_и_баллов_Скляренко.pdf",
  ".DS_Store"
]);

// 2. Initialize SQLite Database
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
  CREATE INDEX IF NOT EXISTS idx_sessions_exp ON sessions(expires_at);

  CREATE TABLE IF NOT EXISTS user_topic_progress (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    topic_id TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'none',
    note TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (user_id, topic_id)
  );

  CREATE TABLE IF NOT EXISTS user_preferences (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    theme TEXT NOT NULL DEFAULT 'dark',
    express_mode INTEGER NOT NULL DEFAULT 0,
    updated_at INTEGER NOT NULL
  );
`);

const stmts = {
  findUserByUsername: db.prepare("SELECT id, username, password_hash FROM users WHERE username = ?"),
  insertUser: db.prepare("INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, ?)"),
  insertSession: db.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"),
  findSessionUser: db.prepare(`
    SELECT u.id AS user_id, u.username AS username, s.expires_at AS expires_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ?
  `),
  deleteSession: db.prepare("DELETE FROM sessions WHERE token_hash = ?"),
  cleanupExpiredSessions: db.prepare("DELETE FROM sessions WHERE expires_at < ?"),
  getProgressRows: db.prepare("SELECT topic_id, status, note FROM user_topic_progress WHERE user_id = ?"),
  getPrefs: db.prepare("SELECT theme, express_mode FROM user_preferences WHERE user_id = ?"),
  upsertTopicStatus: db.prepare(`
    INSERT INTO user_topic_progress (user_id, topic_id, status, note, updated_at)
    VALUES (?, ?, ?, COALESCE((SELECT note FROM user_topic_progress WHERE user_id = ? AND topic_id = ?), ''), ?)
    ON CONFLICT(user_id, topic_id) DO UPDATE SET
      status = excluded.status,
      updated_at = excluded.updated_at
  `),
  upsertTopicNote: db.prepare(`
    INSERT INTO user_topic_progress (user_id, topic_id, status, note, updated_at)
    VALUES (?, ?, COALESCE((SELECT status FROM user_topic_progress WHERE user_id = ? AND topic_id = ?), 'none'), ?, ?)
    ON CONFLICT(user_id, topic_id) DO UPDATE SET
      note = excluded.note,
      updated_at = excluded.updated_at
  `),
  upsertTopicFull: db.prepare(`
    INSERT INTO user_topic_progress (user_id, topic_id, status, note, updated_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, topic_id) DO UPDATE SET
      status = excluded.status,
      note = excluded.note,
      updated_at = excluded.updated_at
  `),
  deleteAllUserProgress: db.prepare("DELETE FROM user_topic_progress WHERE user_id = ?"),
  upsertPrefs: db.prepare(`
    INSERT INTO user_preferences (user_id, theme, express_mode, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      theme = excluded.theme,
      express_mode = excluded.express_mode,
      updated_at = excluded.updated_at
  `)
};

// Periodic expired session cleanup every 30 minutes
setInterval(() => {
  try {
    stmts.cleanupExpiredSessions.run(Date.now());
  } catch (_) {}
}, 30 * 60 * 1000).unref();

// 3. Crypto helpers (scrypt password hashing + HMAC token hashing)
const SCRYPT_OPTS = { N: 16384, r: 8, p: 1 };
const DUMMY_SALT = crypto.randomBytes(16).toString("hex");
const DUMMY_KEY = crypto.scryptSync("dummy_password_constant_time", DUMMY_SALT, 64, SCRYPT_OPTS).toString("hex");

function scryptAsync(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, SCRYPT_OPTS, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt);
  return `scrypt:${salt}:${derived.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  const parts = String(storedHash || "").split(":");
  const salt = parts.length === 3 ? parts[1] : DUMMY_SALT;
  const expectedHex = parts.length === 3 ? parts[2] : DUMMY_KEY;
  const derived = await scryptAsync(password, salt);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function hashSessionToken(rawToken) {
  return crypto.createHmac("sha256", SESSION_SECRET).update(String(rawToken)).digest("hex");
}

function safeCompareStrings(a, b) {
  const ha = crypto.createHash("sha256").update(String(a)).digest();
  const hb = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

// 4. Simple in-memory IP rate limiter for auth endpoints (anti-bruteforce)
const authAttempts = new Map();
const RATE_WINDOW_MS = 5 * 60 * 1000;
const RATE_MAX_ATTEMPTS = 20;

function getClientIp(req) {
  if (TRUST_PROXY) {
    const xff = req.headers["x-forwarded-for"];
    if (typeof xff === "string" && xff.trim()) {
      return xff.split(",")[0].trim();
    }
  }
  return req.socket.remoteAddress || "unknown";
}

function checkRateLimit(ip) {
  const now = Date.now();
  const rec = authAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (rec.count >= RATE_MAX_ATTEMPTS) return false;
  rec.count += 1;
  return true;
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, rec] of authAttempts.entries()) {
    if (now > rec.resetAt) authAttempts.delete(ip);
  }
}, 10 * 60 * 1000).unref();

// 5. HTTP utilities, Cookies, Security headers
function parseCookies(req) {
  const header = req.headers.cookie;
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch (_) {
      out[k] = v;
    }
  }
  return out;
}

function isHttpsRequest(req) {
  if (req.socket && req.socket.encrypted) return true;
  if (TRUST_PROXY) {
    const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim().toLowerCase();
    if (proto === "https") return true;
  }
  return false;
}

function shouldUseSecureCookie(req) {
  if (COOKIE_SECURE_MODE === "true") return true;
  if (COOKIE_SECURE_MODE === "false") return false;
  return isHttpsRequest(req);
}

function buildSessionCookie(req, token, maxAgeSec) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`
  ];
  if (shouldUseSecureCookie(req)) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

function setSecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "same-origin");
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  setSecurityHeaders(res);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  for (const [k, v] of Object.entries(extraHeaders)) {
    res.setHeader(k, v);
  }
  res.writeHead(statusCode);
  res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const ct = String(req.headers["content-type"] || "").toLowerCase();
    if (!ct.includes("application/json")) {
      return reject(Object.assign(new Error("Ожидается Content-Type: application/json"), { status: 415 }));
    }
    // Same-origin CSRF check when Origin header is present
    const origin = req.headers.origin;
    const host = req.headers.host;
    if (origin && host) {
      try {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return reject(Object.assign(new Error("Недопустимый Origin запроса"), { status: 403 }));
        }
      } catch (_) {
        return reject(Object.assign(new Error("Некорректный Origin"), { status: 403 }));
      }
    }

    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error("Слишком большой запрос"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        const raw = Buffer.concat(chunks).toString("utf8");
        resolve(raw ? JSON.parse(raw) : {});
      } catch (_) {
        reject(Object.assign(new Error("Некорректный JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function getAuthenticatedUser(req) {
  const cookies = parseCookies(req);
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 20) return null;
  const tokenHash = hashSessionToken(rawToken);
  const row = stmts.findSessionUser.get(tokenHash);
  if (!row) return null;
  if (Date.now() > row.expires_at) {
    stmts.deleteSession.run(tokenHash);
    return null;
  }
  return { id: row.user_id, username: row.username, tokenHash };
}

// 6. Validation helpers
const USERNAME_RE = /^[a-zA-Zа-яА-ЯёЁ0-9_.-]{3,32}$/;
const VALID_STATUSES = new Set(["none", "review", "know", "learned"]);
const TOPIC_ID_RE = /^[a-z0-9-]{3,40}$/;

function validateCredentials(usernameRaw, passwordRaw) {
  const username = String(usernameRaw || "").trim();
  const password = String(passwordRaw || "");
  if (!USERNAME_RE.test(username)) {
    return { error: "Логин должен быть от 3 до 32 символов (буквы, цифры, _, -, . без пробелов)." };
  }
  if (password.length < 6 || password.length > 128) {
    return { error: "Пароль должен содержать минимум 6 символов." };
  }
  return { username, password };
}

// 7. Static file serving with gzip & strict path containment
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".cpp": "text/plain; charset=utf-8",
  ".h": "text/plain; charset=utf-8",
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
};

const COMPRESSIBLE_EXT = new Set([".html", ".css", ".js", ".json", ".md", ".txt", ".cpp", ".svg"]);

function serveSafeFile(req, res, rootDir, relSubPath, isPrivate = false) {
  const normalizedRel = relSubPath.replace(/^\/+/, "");
  const resolved = path.resolve(rootDir, normalizedRel);
  const rootWithSep = rootDir.endsWith(path.sep) ? rootDir : rootDir + path.sep;
  if (resolved !== rootDir && !resolved.startsWith(rootWithSep)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }

  const base = path.basename(resolved);
  if (base.startsWith(".") || BLOCKED_BASENAMES.has(base)) {
    res.writeHead(404);
    return res.end("Not Found");
  }

  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch (_) {
    res.writeHead(404);
    return res.end("Not Found");
  }

  // Never expose directory listings!
  if (!stat.isFile()) {
    res.writeHead(404);
    return res.end("Not Found");
  }

  const ext = path.extname(resolved).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";
  setSecurityHeaders(res);
  res.setHeader("Content-Type", mime);
  res.setHeader("Cache-Control", isPrivate ? "private, no-cache" : "public, max-age=300");

  const etag = `W/"${stat.size}-${Math.floor(stat.mtimeMs)}"`;
  res.setHeader("ETag", etag);
  if (req.headers["if-none-match"] === etag) {
    res.writeHead(304);
    return res.end();
  }

  if (req.method === "HEAD") {
    res.writeHead(200);
    return res.end();
  }

  const acceptEnc = String(req.headers["accept-encoding"] || "");
  if (COMPRESSIBLE_EXT.has(ext) && stat.size > 1024 && acceptEnc.includes("gzip")) {
    res.setHeader("Content-Encoding", "gzip");
    res.writeHead(200);
    fs.createReadStream(resolved).pipe(zlib.createGzip()).pipe(res);
  } else {
    res.setHeader("Content-Length", stat.size);
    res.writeHead(200);
    fs.createReadStream(resolved).pipe(res);
  }
}

// 8. Request router
async function handleRequest(req, res) {
  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || "/", "http://localhost");
  } catch (_) {
    res.writeHead(400);
    return res.end("Bad Request");
  }

  let pathname;
  try {
    pathname = decodeURIComponent(parsedUrl.pathname);
  } catch (_) {
    res.writeHead(400);
    return res.end("Bad URI");
  }

  // --- API ROUTES ---
  if (pathname === "/api/health" && req.method === "GET") {
    return sendJson(res, 200, { ok: true });
  }

  if (pathname === "/api/auth/config" && req.method === "GET") {
    return sendJson(res, 200, { inviteRequired: Boolean(INVITE_CODE) });
  }

  if (pathname === "/api/auth/me" && req.method === "GET") {
    const user = getAuthenticatedUser(req);
    if (!user) return sendJson(res, 200, { authenticated: false });
    // Strict privacy: return ONLY authenticated flag and own username (never sequential IDs or other users!)
    return sendJson(res, 200, { authenticated: true, username: user.username });
  }

  if (pathname === "/api/auth/register" && req.method === "POST") {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return sendJson(res, 429, { error: "Слишком много попыток. Подождите пару минут." });
    }
    const body = await readJsonBody(req);
    if (INVITE_CODE) {
      const providedInvite = String(body.inviteCode || "").trim();
      if (!providedInvite || !safeCompareStrings(providedInvite, INVITE_CODE)) {
        return sendJson(res, 403, { error: "Неверный инвайт-код группы." });
      }
    }
    const cred = validateCredentials(body.username, body.password);
    if (cred.error) return sendJson(res, 400, { error: cred.error });

    const existing = stmts.findUserByUsername.get(cred.username);
    if (existing) {
      return sendJson(res, 409, { error: "Этот логин недоступен, выберите другой." });
    }

    const userId = crypto.randomUUID();
    const pwHash = await hashPassword(cred.password);
    const now = Date.now();
    try {
      stmts.insertUser.run(userId, cred.username, pwHash, now);
    } catch (_) {
      return sendJson(res, 409, { error: "Этот логин недоступен, выберите другой." });
    }

    const rawToken = crypto.randomBytes(32).toString("base64url");
    stmts.insertSession.run(hashSessionToken(rawToken), userId, now, now + SESSION_TTL_MS);
    const cookie = buildSessionCookie(req, rawToken, Math.floor(SESSION_TTL_MS / 1000));
    return sendJson(res, 201, { ok: true, username: cred.username }, { "Set-Cookie": cookie });
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return sendJson(res, 429, { error: "Слишком много попыток входа. Подождите пару минут." });
    }
    const body = await readJsonBody(req);
    const username = String(body.username || "").trim();
    const password = String(body.password || "");
    if (!username || !password || password.length > 128) {
      return sendJson(res, 401, { error: "Неверный логин или пароль." });
    }

    const userRow = stmts.findUserByUsername.get(username);
    // Always run scrypt even when userRow is missing to prevent username enumeration via timing!
    const valid = await verifyPassword(password, userRow ? userRow.password_hash : null);
    if (!userRow || !valid) {
      return sendJson(res, 401, { error: "Неверный логин или пароль." });
    }

    const now = Date.now();
    const rawToken = crypto.randomBytes(32).toString("base64url");
    stmts.insertSession.run(hashSessionToken(rawToken), userRow.id, now, now + SESSION_TTL_MS);
    const cookie = buildSessionCookie(req, rawToken, Math.floor(SESSION_TTL_MS / 1000));
    return sendJson(res, 200, { ok: true, username: userRow.username }, { "Set-Cookie": cookie });
  }

  if (pathname === "/api/auth/logout" && req.method === "POST") {
    const user = getAuthenticatedUser(req);
    if (user) {
      stmts.deleteSession.run(user.tokenHash);
    }
    const clearCookie = buildSessionCookie(req, "", 0);
    return sendJson(res, 200, { ok: true }, { "Set-Cookie": clearCookie });
  }

  // --- AUTHENTICATED PROGRESS API (100% isolated by session user.id!) ---
  if (pathname.startsWith("/api/progress")) {
    const user = getAuthenticatedUser(req);
    if (!user) {
      return sendJson(res, 401, { error: "Требуется авторизация." });
    }

    if (pathname === "/api/progress" && req.method === "GET") {
      const rows = stmts.getProgressRows.all(user.id);
      const statuses = {};
      const notes = {};
      for (const r of rows) {
        if (r.status && r.status !== "none") statuses[r.topic_id] = r.status;
        if (r.note) notes[r.topic_id] = r.note;
      }
      const pref = stmts.getPrefs.get(user.id);
      return sendJson(res, 200, {
        statuses,
        notes,
        theme: pref ? pref.theme : "dark",
        expressMode: pref ? Boolean(pref.express_mode) : false
      });
    }

    if (pathname === "/api/progress/topic" && req.method === "PATCH") {
      const body = await readJsonBody(req);
      const topicId = String(body.topicId || "").trim();
      if (!TOPIC_ID_RE.test(topicId)) {
        return sendJson(res, 400, { error: "Некорректный ID темы." });
      }
      const now = Date.now();
      if (body.status !== undefined) {
        const st = String(body.status);
        if (!VALID_STATUSES.has(st)) {
          return sendJson(res, 400, { error: "Некорректный статус темы." });
        }
        stmts.upsertTopicStatus.run(user.id, topicId, st, user.id, topicId, now);
      }
      if (body.note !== undefined) {
        const note = String(body.note).slice(0, 15000);
        stmts.upsertTopicNote.run(user.id, topicId, user.id, topicId, note, now);
      }
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === "/api/progress/prefs" && req.method === "PATCH") {
      const body = await readJsonBody(req);
      const cur = stmts.getPrefs.get(user.id) || { theme: "dark", express_mode: 0 };
      const theme = body.theme === "light" ? "light" : body.theme === "dark" ? "dark" : cur.theme;
      const express = body.expressMode !== undefined ? (body.expressMode ? 1 : 0) : cur.express_mode;
      stmts.upsertPrefs.run(user.id, theme, express, Date.now());
      return sendJson(res, 200, { ok: true });
    }

    if (pathname === "/api/progress" && req.method === "PUT") {
      const body = await readJsonBody(req);
      const statuses = body.statuses && typeof body.statuses === "object" ? body.statuses : {};
      const notes = body.notes && typeof body.notes === "object" ? body.notes : {};
      const theme = body.theme === "light" ? "light" : "dark";
      const express = body.expressMode ? 1 : 0;
      const now = Date.now();

      const topicIds = new Set([...Object.keys(statuses), ...Object.keys(notes)]);
      db.exec("BEGIN");
      try {
        stmts.deleteAllUserProgress.run(user.id);
        for (const tid of topicIds) {
          if (!TOPIC_ID_RE.test(tid)) continue;
          const st = VALID_STATUSES.has(statuses[tid]) ? statuses[tid] : "none";
          const nt = typeof notes[tid] === "string" ? notes[tid].slice(0, 15000) : "";
          if (st !== "none" || nt) {
            stmts.upsertTopicFull.run(user.id, tid, st, nt, now);
          }
        }
        stmts.upsertPrefs.run(user.id, theme, express, now);
        db.exec("COMMIT");
      } catch (err) {
        db.exec("ROLLBACK");
        throw err;
      }
      return sendJson(res, 200, { ok: true });
    }

    return sendJson(res, 405, { error: "Метод не поддерживается." });
  }

  if (pathname.startsWith("/api/")) {
    return sendJson(res, 404, { error: "API маршрут не найден." });
  }

  // --- STATIC & PROTECTED STUDY ROUTES ---
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end("Method Not Allowed");
  }

  // Alias legacy /site/... links (e.g. from standalone viewer headers) to root /...
  if (pathname === "/site" || pathname === "/site/" || pathname === "/site/index.html") {
    res.writeHead(302, { Location: "/" });
    return res.end();
  }
  if (pathname.startsWith("/site/")) {
    const stripped = pathname.slice("/site".length);
    res.writeHead(302, { Location: stripped });
    return res.end();
  }

  // Public shell assets needed to render the compact Login / Registration gate
  if (pathname === "/" || pathname === "/index.html") {
    return serveSafeFile(req, res, PUBLIC_ROOT, "index.html", true);
  }
  if (pathname === "/styles.css") {
    return serveSafeFile(req, res, PUBLIC_ROOT, "styles.css", false);
  }
  if (pathname === "/app.js") {
    return serveSafeFile(req, res, PUBLIC_ROOT, "app.js", true);
  }

  // Everything else (study data bundle, visualizations, manuals, PDFs, slides) REQUIRES authentication!
  const user = getAuthenticatedUser(req);
  if (!user) {
    if (pathname.endsWith(".js") || pathname.endsWith(".json")) {
      return sendJson(res, 401, { error: "Требуется вход в аккаунт." });
    }
    res.writeHead(302, { Location: "/" });
    return res.end();
  }

  if (pathname === "/data/kb_data.js" || pathname === "/visualizations.js") {
    return serveSafeFile(req, res, PUBLIC_ROOT, pathname.slice(1), true);
  }

  if (pathname.startsWith("/база_знаний/")) {
    const subPath = pathname.slice("/база_знаний/".length);
    return serveSafeFile(req, res, KB_ROOT, subPath, true);
  }

  res.writeHead(404);
  res.end("Not Found");
}

const server = http.createServer((req, res) => {
  handleRequest(req, res).catch((err) => {
    const status = err && err.status ? err.status : 500;
    const message = status < 500 && err.message ? err.message : "Внутренняя ошибка сервера.";
    if (!res.headersSent) {
      sendJson(res, status, { error: message });
    } else {
      res.end();
    }
  });
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`[VMO-31 Study Server] Запущен на http://${HOST === "0.0.0.0" ? "127.0.0.1" : HOST}:${PORT}`);
    console.log(`[VMO-31 Study Server] SQLite БД: ${DB_PATH} | Инвайт-код: ${INVITE_CODE ? "включён" : "отключён"}`);
  });
}

module.exports = { server, db };
