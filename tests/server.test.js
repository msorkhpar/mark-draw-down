// The HTTP server against PROTOCOL.md: the page header, notes and conflicts, search, move, pins, drafts, pictures,
// live events, the password, the app's files and the assistant command.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { createServer } = require("./helpers.js").node;

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
async function start(options) {
  const notes = fs.mkdtempSync(path.join(os.tmpdir(), "markdrawdown-srv-"));
  const s = await createServer({ notes, rescan: 1, ...(options || {}) });
  await new Promise(r => s.server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + s.server.address().port;
  const page = { "X-MDD": "1" };
  const call = (p, init) => fetch(base + p, { ...(init || {}), headers: { ...page, ...((init || {}).headers || {}) } });
  return { ...s, notes, base, call };
}

test("the page header is required to change anything; pictures read without it", async () => {
  const s = await start();
  try {
    assert.strictEqual((await fetch(s.base + "/notes/", {})).status, 403);
    assert.strictEqual((await fetch(s.base + "/notes/a.md", { method: "PUT", body: "x" })).status, 403);
    assert.strictEqual((await s.call("/notes/")).status, 200);
    fs.mkdirSync(path.join(s.notes, "pictures/a"), { recursive: true });
    fs.writeFileSync(path.join(s.notes, "pictures/a/p.png"), PNG);
    const r = await fetch(s.base + "/pictures/a/p.png");
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.headers.get("content-type"), "image/png");
    assert.strictEqual(r.headers.get("content-security-policy"), "sandbox");
  } finally { await s.close(); }
});

test("notes: create, read, conflict, update, list with search, delete", async () => {
  const s = await start();
  try {
    let r = await s.call("/notes/java/streams.md", { method: "PUT", headers: { "X-Note-Version": "0" }, body: "<!-- tags: java -->\n# Streams\n\nlazy\n" });
    assert.strictEqual(r.status, 204);
    const v1 = r.headers.get("x-note-version");
    r = await s.call("/notes/java/streams.md");
    assert.strictEqual(r.headers.get("x-note-version"), v1);
    assert.match(await r.text(), /lazy/);
    r = await s.call("/notes/java/streams.md", { method: "PUT", headers: { "X-Note-Version": "0" }, body: "other" });
    assert.strictEqual(r.status, 409);
    assert.strictEqual(r.headers.get("x-note-version"), v1);
    assert.match(await r.text(), /lazy/);
    r = await s.call("/notes/java/streams.md", { method: "PUT", headers: { "X-Note-Version": v1 }, body: "# Streams\n\neager\n" });
    const v2 = r.headers.get("x-note-version");
    const list = await (await s.call("/notes/?q=eager")).json();
    assert.deepStrictEqual(list.notes.map(n => n.path), ["java/streams.md"]);
    assert.deepStrictEqual(list.groups.map(g => g.path), ["java/"]);
    assert.ok(list.notes[0].snippets.length);
    assert.strictEqual((await s.call("/notes/java/streams.md", { method: "DELETE", headers: { "X-Note-Version": v2 } })).status, 204);
    assert.strictEqual((await s.call("/notes/java/streams.md")).status, 404);
    assert.ok(!fs.existsSync(path.join(s.notes, "java")), "the empty folder is removed");
    assert.strictEqual((await s.call("/notes/a%2F..%2F..%2Fx.md")).status, 400);
  } finally { await s.close(); }
});

test("a file written by another program shows up in the list", async () => {
  const s = await start();
  try {
    fs.writeFileSync(path.join(s.notes, "outside.md"), "# From the IDE\n");
    let found = false;
    for (let i = 0; i < 30 && !found; i++) {
      await new Promise(r => setTimeout(r, 150));
      found = (await (await s.call("/notes/?q=ide")).json()).notes.length === 1;
    }
    assert.ok(found);
  } finally { await s.close(); }
});

test("move, pins and drafts", async () => {
  const s = await start();
  try {
    const v = (await s.call("/notes/a/n.md", { method: "PUT", headers: { "X-Note-Version": "0" }, body: "# N\n" })).headers.get("x-note-version");
    assert.strictEqual((await s.call("/notes/move", { method: "POST", body: JSON.stringify({ from: "a/n.md", to: "b/n.md", version: v }) })).status, 204);
    assert.strictEqual((await s.call("/notes/b/n.md")).status, 200);
    let r = await s.call("/notes/.pins");
    const pv = r.headers.get("x-note-version");
    assert.deepStrictEqual(await r.json(), { pins: [] });
    assert.strictEqual((await s.call("/notes/.pins", { method: "PUT", headers: { "X-Note-Version": pv }, body: JSON.stringify({ pins: ["b/n.md"] }) })).status, 204);
    assert.strictEqual((await (await s.call("/notes/")).json()).notes[0].pinned, true);
    const { id } = await s.store.proposeDraft("b/n.md", "# N, drafted\n", { by: "test", request: "make it better" });
    const drafts = await (await s.call("/notes/b/n.md?drafts")).json();
    assert.strictEqual(drafts[0].id, id);
    assert.deepStrictEqual(await (await s.call("/drafts/")).json(), [{ path: "b/n.md", id }]);
    assert.strictEqual(await (await s.call("/drafts/b/n.md/" + id)).text(), "# N, drafted\n");
    assert.strictEqual((await s.call("/drafts/b/n.md/" + id, { method: "DELETE" })).status, 204);
    assert.strictEqual((await s.call("/drafts/b/n.md/" + id)).status, 404);
  } finally { await s.close(); }
});

test("pictures: uploaded once, never replaced, checked; drawings replaced", async () => {
  const s = await start();
  try {
    assert.strictEqual((await s.call("/pictures/n/a.png", { method: "PUT", body: PNG })).status, 204);
    assert.strictEqual((await s.call("/pictures/n/a.png", { method: "PUT", body: PNG })).status, 409);
    assert.strictEqual((await s.call("/pictures/n/b.gif", { method: "PUT", body: PNG })).status, 415);
    assert.strictEqual((await fetch(s.base + "/pictures/n/c.png", { method: "PUT", body: PNG })).status, 403);
    const drawing = JSON.stringify({ type: "excalidraw", elements: [] });
    assert.strictEqual((await s.call("/pictures/n/d.excalidraw", { method: "PUT", body: drawing })).status, 204);
    assert.strictEqual((await s.call("/pictures/n/d.excalidraw", { method: "PUT", body: drawing })).status, 204);
  } finally { await s.close(); }
});

test("live events tell the page what changed", async () => {
  const s = await start();
  try {
    const ctl = new AbortController();
    const res = await fetch(s.base + "/events", { signal: ctl.signal });
    const reader = res.body.getReader();
    await s.call("/notes/x.md", { method: "PUT", headers: { "X-Note-Version": "0" }, body: "# X\n" });
    let text = "";
    while (!text.includes("x.md")) text += new TextDecoder().decode((await reader.read()).value);
    assert.match(text, /data: \{"changed":\["x.md"\]\}/);
    ctl.abort();
  } finally { await s.close(); }
});

test("a password protects everything", async () => {
  const s = await start({ password: "s3cret" });
  try {
    assert.strictEqual((await s.call("/notes/")).status, 401);
    assert.strictEqual((await fetch(s.base + "/")).status, 401);
    const auth = { Authorization: "Basic " + Buffer.from("me:s3cret").toString("base64") };
    assert.strictEqual((await s.call("/notes/", { headers: auth })).status, 200);
    assert.strictEqual((await s.call("/notes/", { headers: { Authorization: "Basic " + Buffer.from("me:wrong").toString("base64") } })).status, 401);
  } finally { await s.close(); }
});

test("read-only server", async () => {
  const s = await start({ readOnly: true });
  try {
    assert.strictEqual((await s.call("/notes/a.md", { method: "PUT", headers: { "X-Note-Version": "0" }, body: "x" })).status, 403);
  } finally { await s.close(); }
});

test("the app and its files are served; nothing outside them", async () => {
  const s = await start();
  try {
    assert.strictEqual((await fetch(s.base + "/dist/..%2fserver%2fserver.js")).status, 404);
    assert.strictEqual((await fetch(s.base + "/dist/markdrawdown.js")).status, 200);
    assert.strictEqual((await fetch(s.base + "/healthz")).status, 200);
  } finally { await s.close(); }
});

test("the assistant: any command, the request on stdin, the note streamed from stdout", async () => {
  const script = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "markdrawdown-cmd-")), "fake.js");
  fs.writeFileSync(script, 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{process.stderr.write("thinking\\n");' +
    'const req=/<request>\\n([\\s\\S]*?)\\n<\\/request>/.exec(s)[1];const fmt=s.includes("<note-format>");' +
    'process.stdout.write("```markdown\\n# Answer\\n\\n"+req+(fmt?" (format seen)":"")+"\\n```\\n")})');
  const s = await start({ assistant: "node " + JSON.stringify(script) });
  try {
    assert.deepStrictEqual(await (await s.call("/ask")).json(), { available: true });
    const res = await s.call("/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "a.md", note: "# A\n", message: "summarize this" }) });
    assert.match(res.headers.get("content-type"), /ndjson/);
    const lines = (await res.text()).trim().split("\n").map(l => JSON.parse(l));
    assert.strictEqual(lines[0].type, "job");
    assert.ok(lines.some(l => l.type === "status" && l.text === "thinking"));
    const done = lines[lines.length - 1];
    assert.strictEqual(done.type, "done");
    assert.strictEqual(done.text, "# Answer\n\nsummarize this (format seen)");
    const again = (await (await s.call("/ask/" + lines[0].id)).text()).trim().split("\n").map(l => JSON.parse(l));
    assert.deepStrictEqual(again, lines);
  } finally { await s.close(); }
  const off = await start();
  try { assert.deepStrictEqual(await (await off.call("/ask")).json(), { available: false }); } finally { await off.close(); }
});
