// Shared test fixture and helpers. Every test gets a `page` that records page errors and failed requests to our own
// servers (127.0.0.1, file:); the test fails at the end if there were any. A test that expects an error status
// (a 409 conflict, a 403 refusal) declares it with page.allowHttp(status, /url part/).
const base = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const { expect } = base;

const env = name => {
  const v = process.env[name];
  if (!v) throw new Error(name + " is not set: start the suite with ./run.sh");
  return v;
};
const urls = { main: () => env("E2E_MAIN"), write: () => env("E2E_WRITE"), ro: () => env("E2E_RO"), static: () => env("E2E_STATIC"), proxyWrite: () => env("E2E_PROXY_WRITE") };
const notesDir = { main: () => env("E2E_NOTES_MAIN"), write: () => env("E2E_NOTES_WRITE"), ro: () => env("E2E_NOTES_RO") };
const work = () => env("E2E_WORK");

const ours = u => /^file:/.test(u) || /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(u);
// Answers that are part of the protocol, not failures: a note that does not exist yet (new notes are read first),
// the browser-only page looking for a server and for the sample notes.
const EXPECTED = [
  [404, /\/notes\/.+\.md(\?|$)/],
  [404, /\/notes\/$/, "GET"],
  [404, /\/samples\.mdd\.html$/],
];

const test = base.test.extend({
  page: async ({ page }, use) => {
    const problems = [];
    const allowed = [...EXPECTED];
    page.allowHttp = (status, re) => allowed.push([status, re]);
    page.on("pageerror", e => problems.push("page error: " + (e.stack || e.message || e)));
    const answered = new WeakSet();
    page.on("requestfailed", r => {
      const f = (r.failure() || {}).errorText || "";
      // Chromium reports ERR_ABORTED for a request whose answer came (e.g. a 204 to a PUT) but whose body the page
      // never read, and for a read (a GET: a list refresh, the event stream, a download) cut short by a navigation, a
      // reload or the page closing. A change (PUT, DELETE, POST) aborted before any answer still counts.
      if (/ERR_ABORTED/.test(f) && (answered.has(r) || r.method() === "GET" || /^blob:/.test(r.url()))) return;
      if (ours(r.url())) problems.push("request failed: " + r.method() + " " + r.url() + " " + f);
    });
    page.on("response", r => {
      answered.add(r.request());
      const s = r.status();
      if (s < 400 || !ours(r.url())) return;
      const m = r.request().method();
      if (allowed.some(([st, re, meth]) => st === s && re.test(r.url()) && (!meth || meth === m))) return;
      problems.push("HTTP " + s + ": " + m + " " + r.url());
    });
    await use(page);
    expect(problems, "page errors or failed requests").toEqual([]);
  },
});

let counter = 0;
const uid = () => Date.now().toString(36) + "-" + process.pid.toString(36) + "-" + (++counter);

// ---- The app ----
const rows = page => page.locator("[data-notes] > li > button");            // one per note in the list
const row = (page, title) => rows(page).filter({ hasText: title });
// The sidebar's tag filters ("#tag"), not their ⋯ menus.
const tagFilters = page => page.locator("[data-tags]").getByRole("button", { name: /^#/ });
const A = (page, name) => page.locator('[data-a="' + name + '"]');
const reader = page => page.locator("[data-note]");
const noteBody = page => page.locator("[data-body]");
const editor = page => page.locator('dialog:has([data-mdd="save"])');
const ik = (page, name) => editor(page).locator('[data-mdd="' + name + '"]');

async function openApp(page, baseUrl, notePath) {
  await page.goto(baseUrl + "/" + (notePath ? "#" + encodeURI(notePath) : ""));
  await expect(rows(page).first()).toBeVisible();
  if (notePath) await expect(reader(page)).toBeVisible();
}
// The editor's text (CodeMirror 5 keeps its instance on its wrapper element).
const editorText = page => editor(page).locator(".CodeMirror").evaluate(el => el.CodeMirror.getValue());
async function openEditor(page) {
  await A(page, "edit").click();
  await expect(editor(page)).toBeVisible();
  await expect(ik(page, "status")).toHaveText(/^(Saved|A new note)/);
}
async function typeAtEnd(page, text) {
  await editor(page).locator(".CodeMirror").evaluate(el => { el.CodeMirror.focus(); el.CodeMirror.execCommand("goDocEnd"); });
  await page.keyboard.type(text);
}

// ---- Files ----
function writeFile(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, data);
}
const read = file => fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
// Waits until `fn()` is truthy (files changed by the server), polling.
async function until(fn, message, timeout = 15000) {
  await expect.poll(fn, { message, timeout }).toBeTruthy();
}

// A small, valid PNG: w×h pixels of one colour.
function makePng(w = 24, h = 16, rgb = [200, 60, 120]) {
  const crc = buf => { let c = ~0; for (const b of buf) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1; } return ~c >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(rgb, y * (w * 3 + 1) + 1 + x * 3);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

// Every <img> under `scope` has loaded with real pixels.
/** Does `action`, waits for the toast it shows (dom.ts), closes it, and returns its text. */
async function toastAfter(page, action) {
  const before = await page.locator(".mdd-toast").count();
  await action();
  const t = page.locator(".mdd-toast").nth(before);
  await t.waitFor();
  const text = (await t.locator(".mdd-toast-text").textContent()).trim();
  await t.locator(".mdd-toast-x").click().catch(() => {});
  await expect(page.locator(".mdd-toast")).toHaveCount(before);   // gone, so the next call counts right
  return text;
}
async function expectPicturesLoaded(scope, min = 1) {
  const imgs = scope.locator("img");
  await expect.poll(() => imgs.count()).toBeGreaterThanOrEqual(min);
  await expect.poll(() => imgs.evaluateAll(list => list.every(i => i.complete && i.naturalWidth > 0)), { message: "pictures load" }).toBe(true);
}

// ⋯ → Export… → (what, as) → Export, and the download it makes.
async function exportVia(page, opener, what = "all", as = "html") {
  await opener();
  const dlg = page.getByRole("dialog").filter({ has: page.locator('[data-a="export-go"]') });
  await expect(dlg).toBeVisible();
  await dlg.locator('[data-a="export-' + what + '"]').check();
  await dlg.locator('[data-a="export-' + as + '"]').check();
  const d = page.waitForEvent("download");
  await dlg.locator('[data-a="export-go"]').click();
  const dl = await d;
  const file = path.join(work(), "dl-" + uid() + "-" + dl.suggestedFilename());
  await dl.saveAs(file);
  return { file, name: dl.suggestedFilename(), data: fs.readFileSync(file) };
}
const fromMenu = page => async () => { await A(page, "more").click(); await A(page, "export").click(); };

// The export file's app code comes from the CDN tag, not published yet: point it at a local server's /dist/.
const localAssets = (html, baseUrl) => html.replace(/https:\/\/cdn\.jsdelivr\.net\/gh\/msorkhpar\/mark-draw-down@cdn-v[^/"]+\//g, baseUrl + "/dist/");

module.exports = { test, expect, urls, notesDir, work, uid, rows, row, tagFilters, exportVia, fromMenu, A, reader, noteBody, editor, ik, openApp, editorText, openEditor,
  typeAtEnd, writeFile, read, until, makePng, expectPicturesLoaded, toastAfter, localAssets, path, fs };
