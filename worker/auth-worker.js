// The sign-in helper for MarkDrawDown's "GitHub repository" storage, as a Cloudflare Worker.
//
// A page with no server cannot finish GitHub's sign-in alone: turning the sign-in code into a token needs the GitHub
// App's client secret, and GitHub's sign-in endpoints refuse calls from web pages. This Worker does that one step,
// and the token renewal, and nothing else. It keeps nothing, logs nothing, and passes on only the token fields.
//
// What it refuses, before any other work: pages not in ALLOWED_ORIGINS, anything but POST /token and POST /refresh,
// bodies over 4 KB or with unexpected values, sign-in redirects not in REDIRECT_URIS, and (for /token) a visitor
// without a passing Cloudflare Turnstile check. Settings (wrangler.toml [vars]): ALLOWED_ORIGINS, REDIRECT_URIS,
// GITHUB_CLIENT_ID. Secrets (wrangler secret put): GITHUB_CLIENT_SECRET, TURNSTILE_SECRET.

const GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const MAX_BODY = 4096;
const list = s => String(s || "").split(",").map(x => x.trim()).filter(Boolean);

function reply(status, body, cors = {}) {
  return new Response(body == null ? null : JSON.stringify(body), {
    status,
    headers: { ...(body == null ? {} : { "Content-Type": "application/json" }), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", ...cors },
  });
}

/** Only the fields a page needs: never the secret, never GitHub's other headers. */
function tokenFields(data) {
  if (data && data.access_token) {
    const out = {};
    for (const k of ["access_token", "token_type", "expires_in", "refresh_token", "refresh_token_expires_in"]) if (data[k] != null) out[k] = data[k];
    return [200, out];
  }
  return [400, { error: String((data && data.error) || "sign_in_failed"), error_description: String((data && data.error_description) || "GitHub did not give a token.").slice(0, 300) }];
}

async function turnstileOk(token, request, env, f, hosts) {
  const form = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
  const ip = request.headers.get("CF-Connecting-IP");
  if (ip) form.set("remoteip", ip);
  try {
    const res = await f(SITEVERIFY_URL, { method: "POST", body: form });
    const data = await res.json();
    return !!data.success && (!data.hostname || hosts.includes(data.hostname));
  } catch { return false; }
}

async function github(f, fields) {
  const res = await f(GITHUB_TOKEN_URL, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields) });
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  return tokenFields(data);
}

export async function handle(request, env, f = fetch) {
  const origins = list(env.ALLOWED_ORIGINS), origin = request.headers.get("Origin") || "";
  if (!origins.includes(origin)) return reply(403, { error: "origin_not_allowed" });
  const cors = { "Access-Control-Allow-Origin": origin, Vary: "Origin", "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" };
  const path = new URL(request.url).pathname;
  if (request.method === "OPTIONS") return reply(204, null, cors);
  if (request.method !== "POST" || (path !== "/token" && path !== "/refresh")) return reply(404, { error: "not_found" }, cors);
  if (+(request.headers.get("Content-Length") || 0) > MAX_BODY) return reply(413, { error: "too_large" }, cors);
  const text = await request.text();
  if (text.length > MAX_BODY) return reply(413, { error: "too_large" }, cors);
  let body;
  try { body = JSON.parse(text); } catch { return reply(400, { error: "bad_request" }, cors); }
  if (!body || typeof body !== "object") return reply(400, { error: "bad_request" }, cors);
  const str = (v, re) => typeof v === "string" && re.test(v);

  if (path === "/token") {
    const { code, code_verifier, redirect_uri, turnstile } = body;
    if (!str(code, /^[\w-]{1,100}$/) || !str(code_verifier, /^[A-Za-z0-9._~-]{43,128}$/) || !str(turnstile, /^[\w.-]{1,2048}$/)) return reply(400, { error: "bad_request" }, cors);
    if (!list(env.REDIRECT_URIS).includes(redirect_uri)) return reply(400, { error: "redirect_not_allowed" }, cors);
    const hosts = origins.map(o => { try { return new URL(o).hostname; } catch { return ""; } });
    if (!(await turnstileOk(turnstile, request, env, f, hosts))) return reply(403, { error: "turnstile_failed" }, cors);
    const [status, out] = await github(f, { client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code, code_verifier, redirect_uri });
    return reply(status, out, cors);
  }
  const { refresh_token } = body;
  if (!str(refresh_token, /^ghr_[A-Za-z0-9_]{20,250}$/)) return reply(400, { error: "bad_request" }, cors);
  const [status, out] = await github(f, { client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, grant_type: "refresh_token", refresh_token });
  return reply(status, out, cors);
}

export default { fetch: (request, env) => handle(request, env) };
