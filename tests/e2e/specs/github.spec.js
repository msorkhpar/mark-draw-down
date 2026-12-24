// Notes in a GitHub repository, in the browser-only page: sign in (through the real sign-in helper code, with GitHub
// and Turnstile played by fakes), see only the repositories given to the app, edit, commit, pull, and be stopped when
// GitHub has newer commits. Everything runs on 127.0.0.1: the fake GitHub is tests/fake-github.js.
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { test, expect } = require("../fixtures");
const { fakeGitHub } = require("../../fake-github");

const ROOT = path.join(__dirname, "..", "..", "..");
const BASE = +(process.env.E2E_PORT_BASE || 4661) + 10;
const P_APP = BASE, P_GH = BASE + 1, P_AUTH = BASE + 2;
const APP = "http://127.0.0.1:" + P_APP + "/";
let gh, servers = [], dir;

const listen = (handler, port) => new Promise(r => { const s = http.createServer(handler); s.listen(port, "127.0.0.1", () => r(s)); servers.push(s); });

test.beforeAll(async () => {
  // The app: the built page, set up for GitHub, in a folder of its own.
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "mdd-github-"));
  const cfg = { clientId: "Iv23test", app: "markdrawdown-test", auth: "http://127.0.0.1:" + P_AUTH, turnstile: "site-key",
    api: "http://127.0.0.1:" + P_GH, authorize: "http://127.0.0.1:" + P_GH + "/login/oauth/authorize" };
  const page = fs.readFileSync(path.join(ROOT, "app", "index.html"), "utf8").replace('data-mode="auto"', 'data-mode="auto" data-github="' + JSON.stringify(cfg).replace(/"/g, "&quot;") + '"');
  fs.writeFileSync(path.join(dir, "index.html"), page);
  const types = { ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
  await listen((req, res) => {
    const u = new URL(req.url, APP);
    const file = u.pathname === "/" ? path.join(dir, "index.html") : path.join(ROOT, decodeURIComponent(u.pathname));
    if (!file.startsWith(ROOT) && !file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  }, P_APP);

  // GitHub: the API, and a sign-in page that agrees at once and sends the user back with a code.
  gh = fakeGitHub();
  gh.addRepo("octo/notes", { "welcome.md": "# Welcome\n\nFirst words.\n", "ideas/one.md": "# One\n", ".github/workflows/ci.yml": "on: push\n" });
  gh.addRepo("octo/not-given", { "secret.md": "# Not for the app\n" }, { granted: false });
  await listen((req, res) => {
    const u = new URL(req.url, "http://x");
    if (u.pathname === "/login/oauth/authorize") {
      const back = new URL(u.searchParams.get("redirect_uri"));
      back.searchParams.set("code", "good-code"); back.searchParams.set("state", u.searchParams.get("state"));
      res.writeHead(302, { Location: back.toString() }); return res.end();
    }
    gh.handle(req, res);
  }, P_GH);

  // The sign-in helper: the real Worker code, with Turnstile and GitHub's token endpoint faked.
  const { handle } = await import(pathToFileURL(path.join(ROOT, "worker", "auth-worker.js")).href);
  const env = { ALLOWED_ORIGINS: "http://127.0.0.1:" + P_APP, REDIRECT_URIS: APP, GITHUB_CLIENT_ID: "Iv23test", GITHUB_CLIENT_SECRET: "secret", TURNSTILE_SECRET: "ts" };
  const upstream = async (url, init) => {
    const body = new URLSearchParams(String(init.body));
    if (url.includes("siteverify")) return new Response(JSON.stringify({ success: body.get("response") === "turnstile-ok", hostname: "127.0.0.1" }));
    if (body.get("code") === "good-code" && body.get("code_verifier")) return new Response(JSON.stringify({ access_token: "user-token", expires_in: 28800, refresh_token: "ghr_" + "r".repeat(40), refresh_token_expires_in: 15897600 }));
    return new Response(JSON.stringify({ error: "bad_verification_code" }));
  };
  await listen(async (req, res) => {
    let body = "";
    req.on("data", c => { body += c; });
    req.on("end", async () => {
      const r = await handle(new Request("http://127.0.0.1:" + P_AUTH + req.url, { method: req.method, headers: req.headers, body: req.method === "POST" ? body : undefined }), env, upstream);
      res.writeHead(r.status, Object.fromEntries(r.headers));
      res.end(Buffer.from(await r.arrayBuffer()));
    });
  }, P_AUTH);
});
test.afterAll(async () => {
  await Promise.all(servers.map(s => new Promise(r => s.close(r))));
  fs.rmSync(dir, { recursive: true, force: true });
});

const shot = (page, name) => process.env.E2E_SHOTS ? page.screenshot({ path: path.join(process.env.E2E_SHOTS, "github-" + name + ".png") }) : null;

test("sign in, pick a repository, edit, commit, pull; never more than was given", async ({ page }) => {
  const said = [];
  page.on("dialog", d => { said.push(d.message()); d.accept(); });
  // Turnstile, as a stand-in that passes the visitor.
  await page.route("https://challenges.cloudflare.com/**", r => r.fulfill({ contentType: "text/javascript", body: "window.turnstile={render(el,o){setTimeout(()=>o.callback('turnstile-ok'),50);return 'w';}};" }));
  await page.goto(APP);
  await shot(page, "1-start");
  await page.locator('[data-c="github"]').click();

  // Back from "GitHub" with a code: the check, the token, then the repositories given to the app, and only those.
  await expect(page.locator('[data-repo="octo/notes"]')).toBeVisible();
  await expect(page.locator("[data-repo]")).toHaveCount(1);
  await shot(page, "2-repos");
  expect(page.url(), "no code left in the address").toBe(APP);
  const stored = await page.evaluate(() => ({ session: sessionStorage.getItem("markdrawdown/github"), local: Object.keys(localStorage).join(",") }));
  expect(stored.session).toContain("user-token");
  expect(stored.local, "the token is never kept beyond this tab").not.toContain("markdrawdown/github\"");
  expect(await page.evaluate(() => localStorage.getItem("markdrawdown/github"))).toBeNull();

  await page.locator('[data-repo="octo/notes"]').click();
  await expect(page.locator(".mdd-where")).toHaveText("🐙 octo/notes");
  await expect(page.locator("[data-notes] > li")).toHaveCount(2);

  // Edit a note: the commit button counts it.
  await page.locator("[data-notes] > li", { hasText: "Welcome" }).click();
  await page.locator('[data-a="edit"]').click();
  await page.waitForFunction(() => document.querySelector("dialog[open] .CodeMirror")?.CodeMirror.getValue().includes("First words"));
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.replaceRange("\nWritten in the browser.\n", { line: cm.lastLine() }); });
  await page.keyboard.press("Control+s");
  await expect(page.locator('dialog[open] [data-mdd="status"]')).toContainText("Saved");
  await page.locator('dialog.note-editor[open] button:has-text("Close")').click();
  await expect(page.locator("[data-changes]")).toHaveText("1");
  await shot(page, "3-library");

  // Commit: one commit on GitHub with the message, the other files of the repository untouched.
  await page.locator('[data-a="commit"]').click();
  const msg = page.locator("dialog.mdd-dialog[open] input");
  await expect(msg).toHaveValue("Update notes: welcome.md");
  await shot(page, "4-commit");
  await msg.fill("Add a line from the browser");
  await page.locator('dialog.mdd-dialog[open] button:has-text("Commit")').click();
  await expect.poll(() => gh.log("octo/notes")).toEqual(["Add a line from the browser", "First"]);
  await expect(page.locator("[data-changes]")).toBeHidden();
  const files = gh.filesAt("octo/notes");
  expect(files["welcome.md"]).toContain("Written in the browser.");
  expect(files[".github/workflows/ci.yml"]).toBe("on: push\n");

  // Pull a commit made elsewhere.
  gh.pushElsewhere("octo/notes", { "ideas/two.md": "# Two\n" }, "From the laptop");
  await page.locator('[data-a="pull"]').click();
  await expect(page.locator("[data-notes] > li")).toHaveCount(3);

  // GitHub moved on while a change waited here: the commit is refused, nothing is forced.
  gh.pushElsewhere("octo/notes", { "ideas/three.md": "# Three\n" }, "From the phone");
  await page.locator("[data-notes] > li", { hasText: "One" }).click();
  await page.locator('[data-a="edit"]').click();
  await page.waitForFunction(() => document.querySelector("dialog[open] .CodeMirror")?.CodeMirror.getValue().includes("# One"));
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.replaceRange("\nMore.\n", { line: cm.lastLine() }); });
  await page.keyboard.press("Control+s");
  await expect(page.locator('dialog[open] [data-mdd="status"]')).toContainText("Saved");
  await page.locator('dialog.note-editor[open] button:has-text("Close")').click();
  await page.locator('[data-a="commit"]').click();
  await page.locator('dialog.mdd-dialog[open] button:has-text("Commit")').click();
  await expect.poll(() => said.join("\n")).toContain("Pull first");
  expect(gh.log("octo/notes")[0]).toBe("From the phone");

  // After a pull the same change commits on top.
  await page.locator('[data-a="pull"]').click();
  await expect(page.locator("[data-notes] > li")).toHaveCount(4);
  await page.locator('[data-a="commit"]').click();
  await page.locator('dialog.mdd-dialog[open] button:has-text("Commit")').click();
  await expect(page.locator("[data-changes]")).toBeHidden();
  await expect.poll(() => gh.filesAt("octo/notes")["ideas/one.md"]).toContain("More.");
  expect(gh.log("octo/notes").length).toBe(5);

  expect(gh.calls.filter(c => /^DELETE|\/repos\/octo\/not-given/.test(c)), "nothing deleted, nothing outside what was given").toEqual([]);
});
