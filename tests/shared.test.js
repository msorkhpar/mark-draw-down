// The code shared since the TypeScript port: title and tags edits, fences, readable search snippets, read-only lists,
// the app page and the export's fallback when its code cannot load.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { ROOT, node: I } = require("./helpers.js");
const NF = I.noteFile;

test("withTags sets, replaces or removes the tags line, after the header", () => {
  const text = "<!-- note: a/b | B |  -->\n<!-- tags: x -->\n# B\n";
  assert.strictEqual(NF.withTags(text, ["Java", "streams"]), "<!-- note: a/b | B |  -->\n<!-- tags: java, streams -->\n# B\n");
  assert.strictEqual(NF.withTags(text, []), "<!-- note: a/b | B |  -->\n# B\n");
  assert.strictEqual(NF.withTags("# Plain\n", ["new tag"]), "<!-- tags: new-tag -->\n# Plain\n");
});

test("withMeta writes the title into the header (adding one), keeps the link, sets the tags", () => {
  const out = NF.withMeta("<!-- note: a/b | Old | https://x.y -->\n# B\n", "a/b.md", { title: "New | title", tags: ["t"] });
  const p = NF.parse(out);
  assert.strictEqual(p.header.title, "New / title");
  assert.strictEqual(p.header.url, "https://x.y");
  assert.deepStrictEqual(p.tags, ["t"]);
  assert.strictEqual(p.body, "# B\n");
  const added = NF.parse(NF.withMeta("# Hello\n", "g/hello.md", { title: "Hello there", tags: [] }));
  assert.deepStrictEqual([added.header.path, added.header.title, added.tags.length], ["g/hello.md", "Hello there", 0]);
});

test("fences: open and close lines, tags, unclosed ones, and which line is in which", () => {
  const lines = ["a", "```python", "x = 1", "```", "~~~", "```not a close", "~~~", "````md", "```inner", "````", "```"];
  const f = I.fences(lines);
  assert.deepStrictEqual(f.map(x => [x.lang, x.from, x.to, x.closed]), [["python", 1, 3, true], ["", 4, 6, true], ["md", 7, 9, true], ["", 10, 10, false]]);
  assert.strictEqual(f[0].body, "x = 1");
  assert.strictEqual(I.openFence("text\n```mermaid\nflowchart TD\n"), "mermaid");
  assert.strictEqual(I.openFence("```js\nx\n```\n"), null);
  assert.deepStrictEqual(I.splitFences("a\n```\n<b>\n```\nc").map(p => p.code), [false, true, false]);
});

test("search snippets read as text: Markdown, HTML and sketch JSON off, ranges on the words, the file line", () => {
  const ix = I.searchIndex();
  ix.set("keys.md", [
    "<!-- note: keys | Keys |  -->", "<!-- tags: shortcuts -->", "# Keys", "",
    "- [ ] Press <kbd>Ctrl</kbd>+<kbd>K</kbd> to **search**", "",
    "```sketch", '{ "nodes": [{ "id": "q1", "label": "Kafka queue", "kind": "kafka" }] }', "```",
  ].join("\n"), { version: "1", updated: new Date().toISOString() });
  const press = ix.query({ q: "press" }).notes[0].snippets[0];
  assert.strictEqual(press.text, "Press Ctrl+K to search");
  assert.strictEqual(press.line, 5);
  assert.deepStrictEqual(press.ranges.map(([a, b]) => press.text.slice(a, b)), ["Press"]);
  const kafka = ix.query({ q: "kafka queue" }).notes[0].snippets[0];
  assert.strictEqual(kafka.text, "Kafka queue");
  assert.strictEqual(kafka.line, 8);
  assert.deepStrictEqual(kafka.ranges.map(([a, b]) => kafka.text.slice(a, b)), ["Kafka", "queue"]);
});

test("a read-only backend's list says so", async () => {
  const s = await I.notesStore(I.memoryBackend({ "a.md": "# A\n" }, { readOnly: true })).ready();
  assert.strictEqual((await s.list()).readOnly, true);
  const w = await I.notesStore(I.memoryBackend({ "a.md": "# A\n" })).ready();
  assert.strictEqual((await w.list()).readOnly, undefined);
});

test("app/index.html is the page the build writes, loading dist/ by relative, versioned addresses", () => {
  const page = fs.readFileSync(path.join(ROOT, "app", "index.html"), "utf8");
  // Each address carries the version, so a new release is never served from a browser's cache of the last one.
  // and a hash of the built files, so a new deploy in the same release is not either.
  const crypto = require("crypto");
  const stamp = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "dist", "markdrawdown.js")))
    .update(fs.readFileSync(path.join(ROOT, "dist", "markdrawdown.css"))).digest("hex").slice(0, 10);
  const v = "?v=" + JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).version + "-" + stamp;
  for (const f of ["dist/markdrawdown.css", "dist/markdrawdown.js", "dist/vendor/marked.umd.js"]) assert.ok(page.includes('"' + f + v + '"'), f + v);
  assert.match(page, /data-mode="auto"/);
  assert.match(page, /data-mdd-theme|mddTheme/);
  assert.strictEqual(page, I.pageHtml({ assets: "dist/", stamp, attrs: { "data-mode": "auto" }, head: '<link rel="icon" href="app/favicon.svg" type="image/svg+xml">\n' }));
});

// The export's last script, run with a page that has no MarkDrawDown: a few DOM calls are enough to see what it shows.
function fakeDocument(html) {
  const made = [];
  const node = tag => ({ tag, children: [], style: {}, dataset: {}, textContent: "", className: "",
    appendChild(c) { this.children.push(c); return c; }, append(...c) { this.children.push(...c); }, replaceChildren(...c) { this.children = c; } });
  const scripts = [...html.matchAll(/<script type="text\/markdown" data-path="([^"]*)">([\s\S]*?)<\/script>/g)]
    .map(m => ({ textContent: m[2], dataset: { path: m[1] } }));
  const app = node("div");
  return { app, made, document: {
    getElementById: id => id === "markdrawdown-app" ? app : null,
    createElement: tag => { const n = node(tag); made.push(n); return n; },
    querySelectorAll: () => scripts,
  } };
}
test("an export that cannot load its code lists its notes instead of a blank page", () => {
  const html = I.exportBundle({ title: "T", assets: "https://cdn.example/markdrawdown/", files: {
    "a/one.md": "<!-- note: a/one | First note |  -->\n# First\n\n</script> stays text\n", "two.md": "# Two\n" } });
  const boot = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1];
  assert.match(boot, /^if\(window\.MarkDrawDown\)/);
  const { app, made, document } = fakeDocument(html);
  vm.runInNewContext(boot, { window: {}, document });
  const box = app.children[0];
  assert.match(box.children[0].textContent, /couldn't be loaded from https:\/\/cdn\.example\/markdrawdown\/ \(offline\?\)/);
  const summaries = made.filter(n => n.tag === "summary").map(n => n.textContent);
  assert.deepStrictEqual(summaries, ["First note  (a/one.md)", "Two  (two.md)"]);
  const first = made.find(n => n.tag === "pre").textContent;
  assert.ok(first.includes("</script> stays text"), first);
  // With the code there, the app starts as before.
  let started = false;
  vm.runInNewContext(boot, { window: { MarkDrawDown: 1 }, MarkDrawDown: { app: () => { started = true; } }, document });
  assert.ok(started);
});
