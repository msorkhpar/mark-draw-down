// Notes in a GitHub repository, in the browser-only page: sign in (through the real sign-in helper code, with GitHub
// and Turnstile played by fakes), see only the repositories given to the app, edit, commit, pull, and be stopped when
// GitHub has newer commits. Everything runs on 127.0.0.1: the fake GitHub is tests/fake-github.js.
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { pathToFileURL } = require("url");
const { test, expect, makePng, expectPicturesLoaded } = require("../fixtures");
const { fakeGitHub } = require("../../fake-github");

const ROOT = path.join(__dirname, "..", "..", "..");
const BASE = +(process.env.E2E_PORT_BASE || 4661) + 10;
const P_APP = BASE, P_GH = BASE + 1, P_AUTH = BASE + 2;
const APP = "http://127.0.0.1:" + P_APP + "/";
let gh, servers = [], dir, renewed = 0, refreshNow = "ghr_" + "r".repeat(40);

// One set of fake servers on fixed ports: the tests of this file run one after another.
test.describe.configure({ mode: "serial" });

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
  gh = fakeGitHub({ renewed: () => "user-token-" + renewed });   // a renewed token is good too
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
    if (body.get("grant_type") === "refresh_token") return new Response(JSON.stringify(body.get("refresh_token") === refreshNow
      ? { access_token: "user-token-" + ++renewed, expires_in: 28800, refresh_token: (refreshNow = "ghr_" + String(renewed).repeat(40)), refresh_token_expires_in: 15897600 }
      : { error: "bad_refresh_token" }));
    if (body.get("code") === "good-code" && body.get("code_verifier")) return new Response(JSON.stringify({ access_token: "user-token", expires_in: 28800, refresh_token: refreshNow, refresh_token_expires_in: 15897600 }));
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

const commitMsg = page => page.locator('dialog.mdd-commit[open] label:has-text("What changed") input');
const commitGo = page => page.locator("dialog.mdd-commit[open] button[type=submit]");
const toastText = page => page.locator(".mdd-toast .mdd-toast-text");
async function editNote(page, title, has, append) {
  await page.locator("[data-notes] > li", { hasText: title }).click();
  await page.locator('[data-a="edit"]').click();
  await page.waitForFunction(h => document.querySelector("dialog[open] .CodeMirror")?.CodeMirror.getValue().includes(h), has);
  await page.evaluate(t => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; if (typeof t === "string") cm.replaceRange(t, { line: cm.lastLine() }); }, append);
}
async function saveClose(page) {
  await page.keyboard.press("Control+s");
  await expect(page.locator('dialog[open] [data-mdd="status"]')).toContainText("Saved");
  await page.locator('dialog.note-editor[open] button:has-text("Close")').click();
}
async function signInAndOpen(page, repo = "octo/notes") {
  // Turnstile, as a stand-in that passes the visitor.
  await page.route("https://challenges.cloudflare.com/**", r => r.fulfill({ contentType: "text/javascript", body: "window.turnstile={render(el,o){setTimeout(()=>o.callback('turnstile-ok'),50);return 'w';}};" }));
  await page.goto(APP);
  await shot(page, "1-start");
  await page.locator('[data-c="github"]').click();

  // Back from "GitHub" with a code: the check, the token, then the repositories given to the app, and only those.
  await expect(page.locator('[data-repo="octo/notes"]')).toBeVisible();
  await expect(page.locator('[data-repo="octo/not-given"]'), "a repository not given to the app is never listed").toHaveCount(0);
  await shot(page, "2-repos");
  expect(page.url(), "no code left in the address").toBe(APP);
  const stored = await page.evaluate(() => ({ session: sessionStorage.getItem("markdrawdown/github"), local: Object.keys(localStorage).join(",") }));
  expect(stored.session).toContain("user-token");
  expect(stored.session, "the renewing token is never stored").not.toContain("ghr_");
  expect(stored.local, "the token is never kept beyond this tab").not.toContain("markdrawdown/github\"");
  expect(await page.evaluate(() => localStorage.getItem("markdrawdown/github"))).toBeNull();

  await page.locator('[data-repo="' + repo + '"]').click();
  await expect(page.locator(".mdd-where")).toHaveText("🐙 " + repo);
}

test("sign in, pick a repository, edit, commit, pull; never more than was given", async ({ page }) => {
  await signInAndOpen(page);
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
  const msg = commitMsg(page);
  await expect(msg).toHaveValue("Update notes: welcome.md");
  await shot(page, "4-commit");
  await msg.fill("Add a line from the browser");
  await commitGo(page).click();
  await expect(toastText(page).last()).toContainText("Committed 1 change");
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
  await commitGo(page).click();
  await expect(toastText(page).last()).toContainText("pull them first");
  expect(gh.log("octo/notes")[0]).toBe("From the phone");

  // After a pull the same change commits on top.
  await page.locator('[data-a="pull"]').click();
  await expect(page.locator("[data-notes] > li")).toHaveCount(4);
  await page.locator('[data-a="commit"]').click();
  await commitGo(page).click();
  await expect(page.locator("[data-changes]")).toBeHidden();
  await expect.poll(() => gh.filesAt("octo/notes")["ideas/one.md"]).toContain("More.");
  expect(gh.log("octo/notes").length).toBe(5);

  expect(gh.calls.filter(c => /^DELETE|\/repos\/octo\/not-given/.test(c)), "nothing deleted, nothing outside what was given").toEqual([]);
});

test("pictures in a repository: uploaded, shown, committed as files; one taken out again stays out", async ({ page }) => {
  gh.addRepo("octo/pics", { "trip.md": "# Trip\n" });
  gh.pushElsewhere("octo/pics", { "pictures/trip/from-laptop.png": makePng(20, 20, [10, 200, 90]), "trip.md": "# Trip\n\n![From the laptop](/pictures/trip/from-laptop.png)\n" }, "A picture from elsewhere");
  await signInAndOpen(page, "octo/pics");
  await page.locator("[data-notes] > li", { hasText: "Trip" }).click();
  await expectPicturesLoaded(page.locator("[data-body]"), 1);   // cloned pictures show

  // Two pictures uploaded in the editor: the preview shows them, the commit counts note + 2 pictures.
  await editNote(page, "Trip", "from-laptop", null);
  for (const name of ["keep.png", "oops.png"]) {
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.locator('dialog[open] [data-mdd="picture"]').click()]);
    await chooser.setFiles({ name, mimeType: "image/png", buffer: makePng(32, 18) });
  }
  await expectPicturesLoaded(page.locator("dialog[open] .note-preview"), 3);
  // Then the second one is taken out of the note; Ctrl+Z brings it back, shown (its file was never deleted); out again.
  const takeOut = () => page.evaluate(() => {
    const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror, text = cm.getValue();
    const m = /!\[[^\]]*\]\(\/pictures\/trip\/oops\.png\)/.exec(text);
    cm.replaceRange("", cm.posFromIndex(m.index), cm.posFromIndex(m.index + m[0].length));
  });
  await takeOut();
  await expect(page.locator("dialog[open] .note-preview img")).toHaveCount(2);
  await page.locator("dialog[open] .CodeMirror textarea").focus();
  await page.keyboard.press("Control+z");
  await expectPicturesLoaded(page.locator("dialog[open] .note-preview"), 3);
  await takeOut();
  await saveClose(page);
  await expect(page.locator("[data-changes]")).toHaveText("3");

  // The dialog leaves the picture no note shows unticked, and says why.
  await page.locator('[data-a="commit"]').click();
  const oops = page.locator('.mdd-commit-row:has(code:text-is("pictures/trip/oops.png"))');
  await expect(oops.locator("input")).not.toBeChecked();
  await expect(oops).toContainText("not in any note");
  await expect(page.locator('.mdd-commit-row:has(code:text-is("pictures/trip/keep.png")) input')).toBeChecked();
  await expect(commitGo(page)).toHaveText("⇡ Commit 2");
  await shot(page, "5-commit-pictures");
  await commitGo(page).click();
  await expect(toastText(page).last()).toContainText("1 still waiting");
  await shot(page, "6-toast");
  await expect.poll(() => gh.rawAt("octo/pics", "pictures/trip/keep.png")?.subarray(1, 4).toString()).toBe("PNG");
  expect(gh.rawAt("octo/pics", "pictures/trip/oops.png")).toBeNull();
  await expect(page.locator("[data-changes]")).toHaveText("1");

  // Discard: the leftover picture goes, nothing waits.
  await page.locator('[data-a="commit"]').click();
  const drop = page.locator('.mdd-commit-row:has(code:text-is("pictures/trip/oops.png")) .mdd-commit-drop');
  await drop.click();
  await expect(drop).toHaveText("Discard? Click again");
  await drop.click();
  await expect(page.locator("dialog.mdd-commit[open]")).toHaveCount(0);
  await expect(page.locator("[data-changes]")).toBeHidden();
  expect(gh.log("octo/pics").slice(1)).toEqual(["A picture from elsewhere", "First"]);
});

// A repository someone else can write to is untrusted input: every trick below must stay text or be dropped, in the
// list, the reader, the editor's preview, search and the commit dialog. Any of them running sets top.__pwned (or
// opens an alert), and none of the dangerous markup may reach the page.
const P = "top.__pwned=1";
const EVIL = [
  "# Evil <img src=x onerror=" + P + ">",
  "<!-- tags: <img src=x onerror=" + P + ">, ok -->",
  "<script>" + P + "</script>",
  "<img src=x onerror=\"" + P + "\">",
  "<img/src=\"x\"/onerror=" + P + ">",
  "<img src=\"x\" title=\"&quot; onerror=" + P + " x=&quot;\">",
  "<img src=\"javascript:" + P + "\">",
  "<details open ontoggle=\"" + P + "\"><summary>s</summary>d</details>",
  "<svg onload=" + P + "><circle r=5 /></svg>",
  "<math><mi xlink:href=\"javascript:" + P + "\">m</mi></math>",
  "<iframe src=\"javascript:" + P + "\"></iframe>",
  "<object data=\"javascript:" + P + "\"></object><embed src=\"javascript:" + P + "\">",
  "<a href=\"javascript:" + P + "\">raw link</a>",
  "<form action=\"javascript:" + P + "\"><button>go</button></form>",
  "<base href=\"https://evil.example/\"><meta http-equiv=\"refresh\" content=\"0;url=javascript:" + P + "\">",
  "<link rel=\"stylesheet\" href=\"https://evil.example/x.css\"><style>body{display:none}</style>",
  "<div onmouseover=\"" + P + "\" style=\"position:fixed;inset:0\">cover</div>",
  "[a](javascript:" + P + ") [b](JaVaScRiPt:" + P + ") [c](java&#x09;script:" + P + ") [d](  javascript:" + P + ")",
  "[e](data:text/html,<script>" + P + "</script>) [f](vbscript:" + P + ")",
  "<javascript:" + P + "> [ref][r]",
  "",
  "[r]: javascript:" + P,
  "",
  "![p](javascript:" + P + ") ![q](data:text/html;base64,PHNjcmlwdD50b3AuX19wd25lZD0xPC9zY3JpcHQ+) ![s](//evil.example/x.png)",
  "",
  "Math: $\\href{javascript:" + P + "}{click}$ and $\\htmlId{x}{y}$ and $\\url{javascript:" + P + "}$",
  "",
  "```\"><img src=x onerror=" + P + ">",
  "</code></pre><img src=x onerror=" + P + ">",
  "```",
  "",
  "`<img src=x onerror=" + P + ">`",
  "",
  "```mermaid",
  "flowchart LR",
  "  A[\"<img src=x onerror=" + P + ">\"] --> B",
  "  click A \"javascript:" + P + "\"",
  "  click B callback",
  "```",
  "",
  "```slides",
  "![<img src=x onerror=" + P + ">](javascript:" + P + ")",
  "<img src=x onerror=" + P + ">",
  "```",
  "",
].join("\n");

test("an untrusted repository's notes never run script", async ({ page }) => {
  gh.addRepo("octo/evil", { "evil.md": EVIL, "evil-2.md": "# Second\n\n" + EVIL });
  const alerts = [];
  page.on("dialog", d => { alerts.push(d.message()); d.dismiss(); });
  page.allowHttp(404, /\/x$/);   // the tricks' <img src=x>, shown as harmless pictures that are not there
  await signInAndOpen(page, "octo/evil");
  const body = page.locator("[data-body]");
  const clean = async (where, scope) => {
    // Mermaid draws on its own time: wait for it before looking.
    await page.waitForFunction(s => [...document.querySelectorAll(s + " .mermaid-diagram")].every(b => b.querySelector("svg, pre")), scope).catch(() => {});
    const found = await page.evaluate(s => {
      const root = document.querySelector(s), bad = [];
      if (!root) return ["no " + s];
      for (const e of root.querySelectorAll("*")) {
        for (const a of e.attributes) {
          if (/^on/i.test(a.name)) bad.push(e.tagName + " " + a.name);
          if (/^(href|src|action|data|formaction|xlink:href)$/i.test(a.name) && /^\s*(javascript|vbscript|data:text)/i.test(a.value)) bad.push(e.tagName + " " + a.name + "=" + a.value);
        }
      }
      for (const t of ["script", "iframe", "object", "embed", "form:not(dialog > form)", "base", "meta", "link", "style:not(svg style)"]) if (root.querySelector(t)) bad.push("<" + t + ">");
      return bad;
    }, scope);
    expect(found, where + ": dangerous markup").toEqual([]);
    expect(await page.evaluate(() => top.__pwned), where + ": script ran").toBeUndefined();
  };

  await expect(page.locator("[data-notes] > li")).toHaveCount(2);
  await clean("the list", "[data-notes]");
  await page.locator("[data-notes] > li").first().click();
  await expect(body).toContainText("raw link");      // the raw HTML shows as text
  await clean("the reader", "[data-body]");
  await page.locator("[data-notes]").hover(); await body.hover();
  await body.locator("summary").first().click().catch(() => {});
  await body.locator("a").evaluateAll(as => as.forEach(a => a.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))));

  await page.locator('[data-a="edit"]').click();
  await page.waitForFunction(() => document.querySelector("dialog[open] .note-preview")?.textContent.includes("raw link"));
  await clean("the editor's preview", "dialog[open] .note-preview");
  await page.locator('dialog.note-editor[open] button:has-text("Close")').click();

  await page.locator('[data-a="q"]').fill("onerror");
  await expect(page.locator("[data-notes] > li").first()).toBeVisible();
  await clean("search results", "[data-notes]");
  await page.locator('[data-a="q"]').fill("");

  // The commit dialog, with a change to one of these notes waiting.
  await page.locator("[data-notes] > li").first().click();
  await page.locator('[data-a="edit"]').click();
  await page.waitForFunction(() => document.querySelector("dialog[open] .CodeMirror"));
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.replaceRange("\nmore\n", { line: cm.lastLine() }); });
  await saveClose(page);
  await page.locator('[data-a="commit"]').click();
  await expect(page.locator("dialog.mdd-commit[open]")).toBeVisible();
  await clean("the commit dialog", "dialog.mdd-commit[open]");
  await page.locator("dialog.mdd-commit[open]").getByRole("button", { name: "Cancel" }).click();

  expect(alerts, "no alert opened").toEqual([]);
  expect(await page.evaluate(() => top.__pwned)).toBeUndefined();
});

test("the renewing token lives in the page only: renews while the page is open, a reload asks to sign in again", async ({ page }) => {
  await signInAndOpen(page);
  const all = () => page.evaluate(() => JSON.stringify({ ...sessionStorage }) + JSON.stringify({ ...localStorage }));
  expect(await all()).not.toContain("ghr_");
  // The 8 hours are over: the next call renews through the helper, from memory.
  const expire = () => page.evaluate(() => { const k = "markdrawdown/github", t = JSON.parse(sessionStorage.getItem(k)); t.expires = Date.now() - 1000; sessionStorage.setItem(k, JSON.stringify(t)); });
  await expire();
  const before = renewed;
  await page.locator('[data-a="pull"]').click();
  await expect.poll(() => renewed).toBe(before + 1);
  await expect.poll(async () => JSON.parse(await page.evaluate(() => sessionStorage.getItem("markdrawdown/github"))).access).toBe("user-token-" + renewed);
  expect(await all()).not.toContain("ghr_");
  // After a reload nothing can renew it: once expired, the user is asked to sign in again (the changes stay).
  await page.reload();
  await page.locator('[data-c="github-last"]').click();
  await expect(page.locator(".mdd-where")).toBeVisible();
  await expire();
  await page.locator('[data-a="pull"]').click();
  await expect(page.locator(".mdd-toast .mdd-toast-text").last()).toContainText("sign-in ended");
  expect(renewed).toBe(before + 1);
});
