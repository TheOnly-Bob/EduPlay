// Smoke test for the Google Classroom integration.
//
// Usage: start the app first (npm run dev, or npm run build && npm start), then:
//   node scripts/smoke-classroom.mjs
// Target another port with: BASE_URL=http://localhost:3001 node scripts/smoke-classroom.mjs
//
// Covers: demo login, middleware protection, OAuth entry point, demo catalogue
// mode, OAuth notices, broken/expired Google sessions, disconnect and logout.
// Requires no real Google credentials.

const BASE = process.env.BASE_URL || "http://localhost:3000";

let passed = 0;
let failed = 0;

function check(label, condition, extra = "") {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${label}`);
  } else {
    failed += 1;
    console.log(`  FAIL  ${label}${extra ? ` -> ${extra}` : ""}`);
  }
}

async function get(path, cookie) {
  const res = await fetch(`${BASE}${path}`, {
    redirect: "manual",
    headers: cookie ? { cookie } : {},
  });
  const body = await res.text();
  return { res, body };
}

async function main() {
  console.log("\n[1] Public pages");
  {
    const { res } = await get("/");
    check("GET / returns 200", res.status === 200, `got ${res.status}`);
  }
  {
    const { res } = await get("/login");
    check("GET /login returns 200", res.status === 200, `got ${res.status}`);
  }

  console.log("\n[2] Auth gate (middleware)");
  {
    const { res } = await get("/subjects");
    const location = res.headers.get("location") || "";
    check(
      "GET /subjects without session redirects to /login",
      [302, 307].includes(res.status) && location.includes("/login"),
      `${res.status} ${location}`
    );
  }
  {
    const { res } = await get("/classroom/123");
    check(
      "GET /classroom/:id without session redirects to /login",
      [302, 307].includes(res.status),
      `got ${res.status}`
    );
  }

  console.log("\n[3] Demo login still works");
  const login = await fetch(`${BASE}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: "student", password: "eduplay123" }),
  });
  const loginBody = await login.json();
  const sessionCookie = (login.headers.get("set-cookie") || "").split(";")[0];
  check("POST /api/auth/login succeeds", login.status === 200 && loginBody.success === true, JSON.stringify(loginBody));
  check("session cookie issued", sessionCookie.includes("eduplay_session"), sessionCookie);

  const cookie = sessionCookie;

  console.log("\n[4] /subjects without Google credentials");
  {
    const { res, body } = await get("/subjects", cookie);
    check("GET /subjects returns 200", res.status === 200, `got ${res.status}`);
    check(
      "connect prompt is rendered",
      body.includes("Connectez votre compte Google Classroom"),
      "missing connect headline"
    );
    check(
      "missing-credentials warning is rendered",
      body.includes("Configuration requise"),
      "missing env warning"
    );
    check(
      "demo catalogue still rendered below",
      body.includes("Explorez les matières"),
      "missing demo catalogue"
    );
  }

  console.log("\n[5] OAuth entry point without credentials");
  {
    const { res } = await get("/api/auth/google", cookie);
    const location = res.headers.get("location") || "";
    check(
      "GET /api/auth/google redirects with not_configured",
      [302, 307].includes(res.status) && location.includes("google=not_configured"),
      `${res.status} ${location}`
    );
  }

  console.log("\n[6] Classroom course page without a Google session");
  {
    const { res } = await get("/classroom/999", cookie);
    const location = res.headers.get("location") || "";
    check(
      "GET /classroom/:id redirects to connect",
      [302, 307].includes(res.status) && location.includes("google=required"),
      `${res.status} ${location}`
    );
  }

  console.log("\n[7] Demo catalogue mode");
  {
    const { res, body } = await get("/subjects?view=demo", cookie);
    check("GET /subjects?view=demo returns 200", res.status === 200, `got ${res.status}`);
    check(
      "demo catalogue rendered",
      body.includes("Explorez les matières"),
      "missing demo catalogue"
    );
    check(
      "connect prompt suppressed in demo mode",
      !body.includes("Connectez votre compte Google Classroom"),
      "connect prompt should be hidden"
    );
  }

  console.log("\n[8] OAuth notices");
  {
    const { body } = await get("/subjects?google=denied", cookie);
    check("denied notice rendered", body.includes("Autorisation refusée"));
  }
  {
    const { body } = await get("/subjects?google=exchange_failed&reason=invalid_client", cookie, );
    check("exchange_failed detail rendered", body.includes("invalid_client") || body.includes("Échec de la connexion"));
  }

  console.log("\n[9] Connected-but-broken Google sessions");

  const fakeGoogleCookie = (tokens) =>
    `${cookie}; eduplay_google=${encodeURIComponent(JSON.stringify(tokens))}`;

  {
    // Looks valid to the app, but Google will reject the token with 401.
    const brokenCookie = fakeGoogleCookie({
      access_token: "definitely-not-a-real-token",
      expires_at: Date.now() + 3600_000,
      email: "test@example.com",
      name: "Test Student",
    });
    const { res, body } = await get("/subjects", brokenCookie);
    check("GET /subjects with invalid token returns 200", res.status === 200, `got ${res.status}`);
    check(
      "API failure surfaces the error card",
      body.includes("Google a refusé l'accès à Classroom") ||
        body.includes("Impossible de charger vos classes"),
      "no error card rendered"
    );
    check(
      "error card shows technical detail",
      body.includes("Détail technique renvoyé par Google"),
      "missing technical detail block"
    );
    check(
      "demo catalogue still available as fallback",
      body.includes("Explorez les matières"),
      "missing fallback catalogue"
    );
  }

  {
    // Expired token and no refresh token -> cannot refresh.
    const expiredCookie = fakeGoogleCookie({
      access_token: "expired-token",
      expires_at: Date.now() - 3600_000,
      email: "test@example.com",
    });
    const { body } = await get("/subjects", expiredCookie);
    check(
      "expired session asks to reconnect",
      body.includes("Impossible de joindre Google"),
      "missing reconnect notice"
    );
  }

  console.log("\n[10] Disconnect + logout");
  {
    const res = await fetch(`${BASE}/api/auth/google/disconnect`, {
      method: "POST",
      headers: { cookie },
    });
    const body = await res.json();
    check("POST /api/auth/google/disconnect succeeds", res.status === 200 && body.success === true);
  }
  {
    const res = await fetch(`${BASE}/api/auth/logout`, { method: "POST", headers: { cookie } });
    check("POST /api/auth/logout succeeds", res.status === 200, `got ${res.status}`);
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("SMOKE TEST CRASHED:", error);
  process.exit(1);
});
