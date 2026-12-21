"use strict";

const assert = require("node:assert");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vmo31-auth-test-"));
const tmpDb = path.join(tmpDir, "test.sqlite");
const TEST_PORT = 3987;
const BASE = `http://127.0.0.1:${TEST_PORT}`;

function extractCookie(res) {
  const setCookie = res.headers.get("set-cookie") || "";
  assert(setCookie.includes("HttpOnly"), "Cookie обязана иметь флаг HttpOnly");
  assert(setCookie.includes("SameSite=Lax"), "Cookie обязана иметь SameSite=Lax");
  return setCookie.split(";")[0];
}

async function req(urlPath, { method = "GET", body, cookie, headers = {}, redirect = "manual" } = {}) {
  const h = { ...headers };
  if (cookie) h.Cookie = cookie;
  let payload;
  if (body !== undefined) {
    h["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(BASE + urlPath, { method, headers: h, body: payload, redirect });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (_) {}
  return { status: res.status, headers: res.headers, text, json };
}

(async () => {
  const proc = spawn(process.execPath, ["server.js"], {
    cwd: path.resolve(__dirname, ".."),
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      HOST: "127.0.0.1",
      DB_PATH: tmpDb,
      INVITE_CODE: "SECRET_VMO31",
      SESSION_SECRET: "test_secret_64_chars_0123456789abcdef0123456789abcdef0123456789"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  // Wait for server startup
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Timeout waiting for server")), 6000);
    proc.stdout.on("data", (d) => {
      if (d.toString().includes("Запущен")) {
        clearTimeout(timer);
        resolve();
      }
    });
    proc.on("exit", (code) => reject(new Error("Server exited early: " + code)));
  });

  try {
    // 1. Public shell & route protection before login
    const home = await req("/");
    assert.strictEqual(home.status, 200);
    assert(home.text.includes('id="auth-gate"'), "Главная должна содержать форму входа");
    assert(!home.text.includes("Технология хранения и архитектура больших данных — конспект"), "Учебные данные не должны быть вшиты в публичный HTML");

    const meAnon = await req("/api/auth/me");
    assert.strictEqual(meAnon.status, 200);
    assert.deepStrictEqual(meAnon.json, { authenticated: false });

    const unauthProg = await req("/api/progress");
    assert.strictEqual(unauthProg.status, 401, "API прогресса обязан блокировать анонимов");

    const unauthKb = await req("/data/kb_data.js");
    assert.strictEqual(unauthKb.status, 401, "Бандлинг теории обязан быть закрыт без сессии");

    const unauthManual = await req("/база_знаний/просмотр_методичек/лекция_bd-c1-1.html");
    assert.strictEqual(unauthManual.status, 302, "Прямые ссылки на методички обязаны редиректить на вход");

    // 2. Invite code protection
    const badInvite = await req("/api/auth/register", {
      method: "POST",
      body: { username: "alice", password: "password123", inviteCode: "WRONG" }
    });
    assert.strictEqual(badInvite.status, 403);

    // 3. Register Alice & Bob
    const regAlice = await req("/api/auth/register", {
      method: "POST",
      body: { username: "alice", password: "AlicePassword1!", inviteCode: "SECRET_VMO31" }
    });
    assert.strictEqual(regAlice.status, 201);
    const aliceCookie = extractCookie(regAlice);
    assert.deepStrictEqual(regAlice.json, { ok: true, username: "alice" });

    const regBob = await req("/api/auth/register", {
      method: "POST",
      body: { username: "bob", password: "BobPassword2!", inviteCode: "SECRET_VMO31" }
    });
    assert.strictEqual(regBob.status, 201);
    const bobCookie = extractCookie(regBob);

    // 4. Verify zero metadata / zero account list / zero sequential ID leakage
    const meAlice = await req("/api/auth/me", { cookie: aliceCookie });
    assert.deepStrictEqual(meAlice.json, { authenticated: true, username: "alice" });
    assert.strictEqual(Object.keys(meAlice.json).length, 2, "Никаких id/count в /api/auth/me!");

    for (const forbiddenEndpoint of ["/api/users", "/api/leaderboard", "/api/stats", "/.env", "/server.js", "/весь_семестр_из_тг_чата_экспорт/result.json"]) {
      const r = await req(forbiddenEndpoint, { cookie: aliceCookie });
      assert(r.status === 404 || r.status === 403, `Маршрут ${forbiddenEndpoint} должен быть недоступен (${r.status})`);
    }
    const blockedRoster = await req("/база_знаний/02_Программирование_C++_Скляренко/03_Методички_лабораторных_и_практик/Ведомость_посещаемости_и_баллов_Скляренко.pdf", { cookie: aliceCookie });
    assert.strictEqual(blockedRoster.status, 404, "Ведомость с ФИО одногруппников должна быть заблокирована");

    // 5. Strict progress isolation between Alice and Bob
    await req("/api/progress/topic", {
      method: "PATCH",
      cookie: aliceCookie,
      body: { topicId: "bd-c1-1", status: "learned", note: "Шпаргалка Алисы" }
    });
    await req("/api/progress/prefs", {
      method: "PATCH",
      cookie: aliceCookie,
      body: { theme: "light", expressMode: true }
    });

    await req("/api/progress/topic", {
      method: "PATCH",
      cookie: bobCookie,
      body: { topicId: "bd-c1-1", status: "review", note: "Заметка Боба" }
    });
    await req("/api/progress/topic", {
      method: "PATCH",
      cookie: bobCookie,
      body: { topicId: "cpp-oop-5", status: "know" }
    });

    const aliceProg = (await req("/api/progress", { cookie: aliceCookie })).json;
    const bobProg = (await req("/api/progress", { cookie: bobCookie })).json;

    assert.strictEqual(aliceProg.statuses["bd-c1-1"], "learned");
    assert.strictEqual(aliceProg.statuses["cpp-oop-5"], undefined);
    assert.strictEqual(aliceProg.notes["bd-c1-1"], "Шпаргалка Алисы");
    assert.strictEqual(aliceProg.theme, "light");
    assert.strictEqual(aliceProg.expressMode, true);

    assert.strictEqual(bobProg.statuses["bd-c1-1"], "review");
    assert.strictEqual(bobProg.statuses["cpp-oop-5"], "know");
    assert.strictEqual(bobProg.notes["bd-c1-1"], "Заметка Боба");
    assert.strictEqual(bobProg.theme, "dark");
    assert.strictEqual(bobProg.expressMode, false);

    // 6. Bulk PUT import for Alice does not affect Bob
    await req("/api/progress", {
      method: "PUT",
      cookie: aliceCookie,
      body: { statuses: { "cpp-exam-1": "learned" }, notes: { "cpp-exam-1": "Билет 5 готов" }, theme: "dark", expressMode: false }
    });
    const bobProgAfter = (await req("/api/progress", { cookie: bobCookie })).json;
    assert.strictEqual(bobProgAfter.statuses["bd-c1-1"], "review");
    assert.strictEqual(bobProgAfter.statuses["cpp-exam-1"], undefined);

    // 7. Protected assets accessible WITH valid cookie, and immediately revoked AFTER logout
    const authKb = await req("/data/kb_data.js", { cookie: aliceCookie });
    assert.strictEqual(authKb.status, 200);
    const authManual = await req("/база_знаний/просмотр_методичек/лекция_bd-c1-1.html", { cookie: aliceCookie });
    assert.strictEqual(authManual.status, 200);

    await req("/api/auth/logout", { method: "POST", cookie: aliceCookie, body: {} });
    const afterLogout = await req("/api/progress", { cookie: aliceCookie });
    assert.strictEqual(afterLogout.status, 401, "Сессия после выхода обязана мгновенно аннулироваться в БД");

    console.log("ALL 7 SECURITY & MULTI-USER ISOLATION TESTS PASSED 100%!");
  } finally {
    proc.kill("SIGTERM");
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
})().catch((err) => {
  console.error("TEST FAILED:", err);
  process.exit(1);
});
