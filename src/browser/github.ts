// Notes in a GitHub repository, from a page with no server: sign-in through the GitHub App (with a small helper,
// worker/auth-worker.js, for the one step that needs the app's secret), a list of the repositories the user gave the
// app, and a working copy in this browser that commits to the repository.
//
// The token (8 hours) is kept for this browser tab only (sessionStorage) and is sent to nobody but api.github.com.
// The token that renews it (months) is never stored: it lives in this page's memory, is sent only to the helper, and
// is gone on a reload (then, once the 8 hours are over, the user signs in again). The tokens reach only the
// repositories the user picked when installing the app, and cannot delete one.
import * as G from "../core/github";
import { esc } from "../core/text";
import { browserBackend } from "./backends";
import { el } from "./dom";

export interface GitHubConfig {
  /** The GitHub App's client id, and its URL name (github.com/apps/<app>). */
  clientId: string; app: string;
  /** The sign-in helper's address, e.g. https://auth.example.com */
  auth: string;
  /** The Cloudflare Turnstile site key the helper checks. */
  turnstile: string;
  /** For tests: other API and sign-in addresses. */
  api?: string; authorize?: string;
}
interface Tokens { access: string; expires: number; login?: string }
/** The renewing token: in memory only, never in any storage. */
let renewal: { token: string; expires?: number } | null = null;

const TOKENS = "markdrawdown/github", SIGNIN = "markdrawdown/github-signin", LAST = "markdrawdown/github-last";
const baseKey = (r: G.Repo) => "markdrawdown/github-base:" + r.owner + "/" + r.name + "@" + r.branch;

/** The settings on the page (data-github='{"clientId":…}'), or null when this copy has none. */
export function githubConfig(root: HTMLElement): GitHubConfig | null {
  try {
    const c = JSON.parse(root.dataset.github || "null");
    return c && c.clientId && c.app && c.auth && c.turnstile ? c : null;
  } catch { return null; }
}

const redirectUri = () => location.origin + location.pathname;
const b64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = (n: number) => b64url(crypto.getRandomValues(new Uint8Array(n)));
const readJson = <T>(s: Storage, k: string): T | null => { try { return JSON.parse(s.getItem(k) || "null"); } catch { return null; } };

function saveTokens(t: { access_token: string; expires_in?: number; refresh_token?: string; refresh_token_expires_in?: number }, login?: string) {
  const now = Date.now(), tokens: Tokens = { access: t.access_token, expires: t.expires_in ? now + t.expires_in * 1000 : now + 8 * 3600e3, login };
  renewal = t.refresh_token ? { token: t.refresh_token, expires: t.refresh_token_expires_in ? now + t.refresh_token_expires_in * 1000 : undefined } : null;
  sessionStorage.setItem(TOKENS, JSON.stringify(tokens));
  return tokens;
}
// Sessions from before the renewing token left storage: take it out.
try {
  const old = typeof sessionStorage !== "undefined" ? readJson<Record<string, unknown>>(sessionStorage, TOKENS) : null;
  if (old && "refresh" in old) { delete old.refresh; delete old.refreshExpires; sessionStorage.setItem(TOKENS, JSON.stringify(old)); }
} catch { /* no storage */ }
export const signedIn = () => !!readJson<Tokens>(sessionStorage, TOKENS);
export function signOut() { sessionStorage.removeItem(TOKENS); renewal = null; }

/** To GitHub's sign-in page; it comes back to this page with ?code=…&state=… */
export async function signIn(cfg: GitHubConfig) {
  const state = random(16), verifier = random(48);
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
  sessionStorage.setItem(SIGNIN, JSON.stringify({ state, verifier, hash: location.hash }));
  const u = new URL(cfg.authorize || "https://github.com/login/oauth/authorize");
  u.search = new URLSearchParams({ client_id: cfg.clientId, redirect_uri: redirectUri(), state, code_challenge: challenge, code_challenge_method: "S256", allow_signup: "true" }).toString();
  location.assign(u.toString());
}

/** A Turnstile check in a small dialog: its token, or null when the visitor closes it. */
function turnstile(siteKey: string): Promise<string | null> {
  return new Promise(resolve => {
    const dlg = el("dialog", "markdrawdown mdd-dialog mdd-turnstile");
    dlg.innerHTML = '<h2>One moment</h2><p>A quick check that you are not a bot, then GitHub signs you in.</p><div data-box></div><div class="mdd-form-acts"><button type="button" class="btn" data-x>Cancel</button></div>';
    document.body.append(dlg);
    let done = false;
    const finish = (v: string | null) => { if (done) return; done = true; dlg.close(); dlg.remove(); resolve(v); };
    dlg.querySelector("[data-x]")!.addEventListener("click", () => finish(null));
    dlg.addEventListener("cancel", () => finish(null));
    dlg.showModal();
    type TS = { render(el: Element, o: object): string };
    const draw = () => (window as unknown as { turnstile: TS }).turnstile.render(dlg.querySelector("[data-box]")!, {
      sitekey: siteKey, callback: (t: string) => finish(t), "error-callback": () => { dlg.querySelector("p")!.textContent = "The check failed. Reload the page to try again."; },
    });
    if ((window as unknown as { turnstile?: TS }).turnstile) return draw();
    const s = el("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = draw;
    s.onerror = () => { dlg.querySelector("p")!.textContent = "The check could not load. Is something blocking challenges.cloudflare.com?"; };
    document.head.append(s);
  });
}

async function helper(cfg: GitHubConfig, path: string, body: object) {
  const res = await fetch(cfg.auth.replace(/\/$/, "") + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), credentials: "omit", cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.access_token) throw new Error(data.error_description || data.error || "Sign-in failed (" + res.status + ")");
  return data;
}

/** Back from GitHub's sign-in page: the token, then the address without ?code. false when this load is not one. */
export async function finishSignIn(cfg: GitHubConfig): Promise<boolean> {
  const q = new URLSearchParams(location.search), code = q.get("code"), state = q.get("state");
  if (!code && !q.get("error")) return false;
  const saved = readJson<{ state: string; verifier: string; hash: string }>(sessionStorage, SIGNIN);
  sessionStorage.removeItem(SIGNIN);
  history.replaceState(null, "", redirectUri() + (saved?.hash || ""));
  if (!code || !saved || state !== saved.state) throw new Error(q.get("error_description") || "The sign-in did not finish. Try again.");
  const ts = await turnstile(cfg.turnstile);
  if (!ts) throw new Error("Sign-in cancelled.");
  const t = await helper(cfg, "/token", { code, code_verifier: saved.verifier, redirect_uri: redirectUri(), turnstile: ts });
  const tokens = saveTokens(t);
  try { tokens.login = (await G.githubApi(tokens.access, { base: cfg.api }).user()).login; sessionStorage.setItem(TOKENS, JSON.stringify(tokens)); } catch { /* shown without a name */ }
  return true;
}

/** A token that is good for a while yet: renewed through the helper when it is about to expire. */
function tokenSource(cfg: GitHubConfig) {
  let renewing: Promise<string> | null = null;
  return async (): Promise<string> => {
    const t = readJson<Tokens>(sessionStorage, TOKENS);
    if (!t) throw new NeedSignIn();
    if (t.expires > Date.now() + 60e3) return t.access;
    if (!renewal || (renewal.expires && renewal.expires < Date.now())) { signOut(); throw new NeedSignIn(); }
    renewing ||= helper(cfg, "/refresh", { refresh_token: renewal.token }).then(d => saveTokens(d, t.login).access, e => { signOut(); throw new NeedSignIn(String(e.message || e)); }).finally(() => { renewing = null; });
    return renewing;
  };
}
export class NeedSignIn extends Error { constructor(why = "Sign in to GitHub again.") { super(why); } }

export function lastRepo(): G.Repo | null { return readJson<G.Repo>(localStorage, LAST); }

/** The working copy of `repo` in this browser, with what it needs to commit and pull. */
export async function openRepo(cfg: GitHubConfig, repo: G.Repo) {
  const api = G.githubApi(tokenSource(cfg), { base: cfg.api });
  const backend = browserBackend("github:" + repo.owner + "/" + repo.name + "@" + repo.branch);
  let base = readJson<G.Base>(localStorage, baseKey(repo));
  const keep = (b: G.Base) => { base = b; localStorage.setItem(baseKey(repo), JSON.stringify(b)); };
  if (!base) keep(await G.clone(api, repo, backend));
  else await G.pull(api, repo, backend, base).then(r => keep(r.base), () => { /* offline: the working copy as it is */ });
  localStorage.setItem(LAST, JSON.stringify(repo));
  const sync = {
    repo,
    url: "https://github.com/" + repo.owner + "/" + repo.name,
    status: () => G.status(backend, base!),
    async commit(message: string, only?: string[]) { const r = await G.commit(api, repo, backend, base!, message, only); keep(r.base); return r; },
    discard: (paths: string[]) => G.discard(api, repo, backend, base!, paths),
    unused: (s: G.Status) => G.unusedPictures(backend, s),
    async pull() { const r = await G.pull(api, repo, backend, base!); keep(r.base); return r; },
    defaultMessage: G.defaultMessage,
    /** Errors the library tells apart. */
    BehindError: G.BehindError, NeedSignIn,
    signIn: () => signIn(cfg),
  };
  return { backend, sync };
}
export type GitHubSync = Awaited<ReturnType<typeof openRepo>>["sync"];

/** The repositories the user gave the app, to pick one; links to add more on GitHub. The one picked; null: back. */
export function pickRepo(root: HTMLElement, cfg: GitHubConfig): Promise<G.Repo | null> {
  return new Promise(resolve => {
    const api = G.githubApi(tokenSource(cfg), { base: cfg.api });
    const who = readJson<Tokens>(sessionStorage, TOKENS)?.login;
    root.innerHTML = `
      <div class="mdd-start">
        <div class="mdd-start-card">
          <div class="mdd-start-brand"><h1>Your GitHub repositories</h1><span class="mdd-grow"></span></div>
          <p class="mdd-tagline">${who ? "Signed in as <b>" + esc(who) + "</b>. " : ""}Only the repositories you gave MarkDrawDown are listed.
            It can read and commit notes in them, and nothing else: it cannot see your other repositories, or delete one.</p>
          <div class="mdd-start-choices" data-list><p>Loading…</p></div>
          <p class="mdd-start-foot">
            <a href="https://github.com/apps/${encodeURIComponent(cfg.app)}/installations/new" target="_blank" rel="noopener" data-add>＋ Give it a repository, or take one away</a> ·
            <a href="https://github.com/new?name=notes&visibility=private" target="_blank" rel="noopener" data-new>New repository on GitHub</a> ·
            <button type="button" class="mdd-link" data-reload>↻ Refresh the list</button> ·
            <button type="button" class="mdd-link" data-out>Sign out</button> ·
            <button type="button" class="mdd-link" data-back>← Back</button>
          </p>
        </div>
      </div>`;
    const list = root.querySelector<HTMLElement>("[data-list]")!;
    async function load() {
      list.innerHTML = "<p>Loading…</p>";
      try {
        const repos = await api.repos();
        list.replaceChildren();
        if (!repos.length) list.innerHTML = "<p>No repository yet. Give MarkDrawDown one with the first link below (make a new one first if you like), then refresh the list.</p>";
        for (const r of repos) {
          const b = el("button", "mdd-choice");
          b.type = "button"; b.dataset.repo = r.full!;
          b.innerHTML = "<b>" + (r.private ? "🔒 " : "📖 ") + esc(r.full!) + "</b><span>Branch " + esc(r.branch) + "</span>";
          b.addEventListener("click", () => resolve(r));
          list.append(b);
        }
      } catch (e) {
        if (e instanceof NeedSignIn) { signIn(cfg); return; }
        list.innerHTML = "<p>Could not list the repositories: " + esc((e as Error).message) + "</p>";
      }
    }
    root.querySelector("[data-reload]")!.addEventListener("click", load);
    root.querySelector("[data-out]")!.addEventListener("click", () => { signOut(); resolve(null); });
    root.querySelector("[data-back]")!.addEventListener("click", () => resolve(null));
    load();
  });
}
