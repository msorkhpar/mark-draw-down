// The sign-in Worker (worker/auth-worker.js): what it refuses, and that it passes on only the token.
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const { pathToFileURL } = require("url");

const env = {
  ALLOWED_ORIGINS: "https://notes.example.com", REDIRECT_URIS: "https://notes.example.com/",
  GITHUB_CLIENT_ID: "Iv23client", GITHUB_CLIENT_SECRET: "the-secret", TURNSTILE_SECRET: "ts-secret",
};
const verifier = "a".repeat(43);
let handle;
test.before(async () => { ({ handle } = await import(pathToFileURL(path.join(__dirname, "..", "worker", "auth-worker.js")).href)); });

/** A fetch standing in for Turnstile and GitHub; records what was sent. */
function upstream({ human = true, hostname = "notes.example.com", github = { access_token: "ghu_x", token_type: "bearer", expires_in: 28800, refresh_token: "ghr_y", refresh_token_expires_in: 15897600, scope: "" } } = {}) {
  const sent = [];
  const f = async (url, init) => {
    sent.push({ url, body: String(init.body) });
    if (url.includes("siteverify")) return new Response(JSON.stringify({ success: human, hostname }));
    return new Response(JSON.stringify(github));
  };
  return { f, sent };
}
const req = (p, body, o = {}) => new Request("https://auth.example.com" + p, {
  method: o.method || "POST",
  headers: { Origin: o.origin ?? "https://notes.example.com", "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.5" },
  body: o.method === "OPTIONS" || o.method === "GET" ? undefined : typeof body === "string" ? body : JSON.stringify(body),
});
const good = { code: "abc123", code_verifier: verifier, redirect_uri: "https://notes.example.com/", turnstile: "tt-token" };

test("a sign-in from the app, with a passing Turnstile check, gets only the token fields", async () => {
  const u = upstream();
  const res = await handle(req("/token", good), env, u.f);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.headers.get("Access-Control-Allow-Origin"), "https://notes.example.com");
  assert.deepStrictEqual(await res.json(), { access_token: "ghu_x", token_type: "bearer", expires_in: 28800, refresh_token: "ghr_y", refresh_token_expires_in: 15897600 });
  assert.match(u.sent[0].url, /siteverify/);
  assert.match(u.sent[0].body, /remoteip=203\.0\.113\.5/);
  assert.match(u.sent[1].body, /client_secret=the-secret/);
  assert.match(u.sent[1].body, /code_verifier=a{43}/);
});

test("other sites are refused before anything else happens", async () => {
  for (const origin of ["https://evil.example", "", "null", "https://notes.example.com.evil.example"]) {
    const u = upstream();
    const res = await handle(req("/token", good, { origin }), env, u.f);
    assert.strictEqual(res.status, 403, origin);
    assert.strictEqual(res.headers.get("Access-Control-Allow-Origin"), null);
    assert.strictEqual(u.sent.length, 0, "no call to Turnstile or GitHub");
  }
});

test("a failed Turnstile check never reaches GitHub", async () => {
  for (const u of [upstream({ human: false }), upstream({ hostname: "evil.example" })]) {
    const res = await handle(req("/token", good), env, u.f);
    assert.strictEqual(res.status, 403);
    assert.strictEqual(u.sent.length, 1);
  }
});

test("only POST /token and /refresh, small bodies, expected values, allowed redirects", async () => {
  const u = upstream();
  assert.strictEqual((await handle(req("/token", null, { method: "OPTIONS" }), env, u.f)).status, 204);
  assert.strictEqual((await handle(req("/token", null, { method: "GET" }), env, u.f)).status, 404);
  assert.strictEqual((await handle(req("/anything", good), env, u.f)).status, 404);
  assert.strictEqual((await handle(req("/token", "x".repeat(5000)), env, u.f)).status, 413);
  assert.strictEqual((await handle(req("/token", "not json"), env, u.f)).status, 400);
  assert.strictEqual((await handle(req("/token", { ...good, code: "a b" }), env, u.f)).status, 400);
  assert.strictEqual((await handle(req("/token", { ...good, code_verifier: "short" }), env, u.f)).status, 400);
  assert.strictEqual((await handle(req("/token", { ...good, redirect_uri: "https://evil.example/" }), env, u.f)).status, 400);
  assert.strictEqual(u.sent.length, 0);
});

test("refresh: a refresh token in GitHub's form only; GitHub's errors pass on without the secret", async () => {
  let u = upstream();
  const ok = await handle(req("/refresh", { refresh_token: "ghr_" + "b".repeat(40) }), env, u.f);
  assert.strictEqual(ok.status, 200);
  assert.match(u.sent[0].body, /grant_type=refresh_token/);
  assert.strictEqual((await handle(req("/refresh", { refresh_token: "nope" }), env, u.f)).status, 400);
  u = upstream({ github: { error: "bad_refresh_token", error_description: "The refresh token passed is incorrect or expired." } });
  const bad = await handle(req("/refresh", { refresh_token: "ghr_" + "b".repeat(40) }), env, u.f);
  assert.strictEqual(bad.status, 400);
  const body = await bad.text();
  assert.match(body, /bad_refresh_token/);
  assert.ok(!body.includes("the-secret"));
});
