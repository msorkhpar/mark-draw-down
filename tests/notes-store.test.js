// The notes store, run on the memory backend and on a real folder: versions and conflicts, listing and search,
// moving notes with their pictures and drafts, pins, drafts, picture uploads.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { notesStore, memoryBackend, fsBackend } = require("./helpers.js").node;

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const backends = {
  memory: () => memoryBackend({}),
  disk: () => fsBackend(fs.mkdtempSync(path.join(os.tmpdir(), "markdrawdown-"))),
};

for (const [kind, make] of Object.entries(backends)) {
  test(kind + ": write, read, versions and conflicts", async () => {
    const s = await notesStore(make()).ready();
    const a = await s.write("java/streams.md", "# Streams\n", "0");
    assert.notStrictEqual(a.version, "0");
    assert.deepStrictEqual(await s.read("java/streams.md"), { text: "# Streams\n", version: a.version });
    await assert.rejects(s.write("java/streams.md", "x", "0"), e => e.conflict && e.text === "# Streams\n" && e.version === a.version);
    const b = await s.write("java/streams.md", "# Streams\n\nmore\n", a.version);
    assert.notStrictEqual(b.version, a.version);
    await assert.rejects(s.write("java/streams.md", "y", a.version), e => e.conflict);
    await assert.rejects(s.write("../escape.md", "x", "0"), e => e.status === 400);
    await assert.rejects(s.write("pictures/x.md", "x", "0"), e => e.status === 400);
    await s.remove("java/streams.md", b.version);
    assert.strictEqual(await s.read("java/streams.md"), null);
  });

  test(kind + ": list and search follow every change", async () => {
    const s = await notesStore(make()).ready();
    await s.write("java/streams.md", "<!-- tags: java -->\n# Streams\n\nlazy pipelines\n", "0");
    await s.write("inbox.md", "# Inbox\n", "0");
    let r = await s.list({ q: "lazy" });
    assert.deepStrictEqual(r.notes.map(n => n.path), ["java/streams.md"]);
    assert.deepStrictEqual(r.groups.map(g => g.path), ["java/"]);
    assert.deepStrictEqual(r.tags, [{ tag: "java", count: 1 }]);
    const v = (await s.read("java/streams.md")).version;
    await s.write("java/streams.md", "# Streams\n\neager now\n", v);
    r = await s.list({ q: "lazy" });
    assert.strictEqual(r.notes.length, 0);
  });

  test(kind + ": a change made outside shows after refresh", async () => {
    const b = make();
    const s = await notesStore(b).ready();
    await b.write("outside.md", "# Written by another program\n");
    assert.deepStrictEqual(await s.refresh(), ["outside.md"]);
    assert.strictEqual((await s.list({ q: "another" })).notes[0].path, "outside.md");
    await b.remove("outside.md");
    await s.refresh();
    assert.strictEqual((await s.list({})).notes.length, 0);
  });

  test(kind + ": moving a note takes its pictures and drafts and fixes its addresses", async () => {
    const s = await notesStore(make()).ready();
    const text = "<!-- note: java/swap | Swap |  -->\n# Swap\n\n![one](/pictures/java/swap/one.png)\n";
    const { version } = await s.write("java/swap.md", text, "0");
    await s.files.upload("/pictures/java/swap/one.png", PNG);
    await s.proposeDraft("java/swap.md", "# Swap, better\n", { by: "test", request: "tidy it" });
    await s.move("java/swap.md", "basics/swap.md", version);
    assert.strictEqual(await s.read("java/swap.md"), null);
    const moved = (await s.read("basics/swap.md")).text;
    assert.match(moved, /^<!-- note: basics\/swap \| Swap \|/);
    assert.match(moved, /\/pictures\/basics\/swap\/one\.png/);
    assert.ok(await s.files.exists("/pictures/basics/swap/one.png"));
    assert.ok(!(await s.files.exists("/pictures/java/swap/one.png")));
    assert.strictEqual((await s.drafts("basics/swap.md")).length, 1);
    assert.deepStrictEqual((await s.list({})).groups.map(g => g.path), ["basics/"]);
  });

  test(kind + ": moving a group moves every note in it; refusals", async () => {
    const s = await notesStore(make()).ready();
    await s.write("a/one.md", "# One\n", "0");
    await s.write("a/b/two.md", "# Two\n", "0");
    await s.write("c/three.md", "# Three\n", "0");
    await s.move("a/", "z/", null);
    assert.deepStrictEqual((await s.list({})).notes.map(n => n.path).sort(), ["c/three.md", "z/b/two.md", "z/one.md"]);
    await assert.rejects(s.move("z/", "z/inner/", null), e => e.status === 400);
    await assert.rejects(s.move("z/one.md", "c/three.md", null), e => e.status === 409);
  });

  test(kind + ": pins and manual order", async () => {
    const s = await notesStore(make()).ready();
    await s.write("g/a.md", "# A\n", "0");
    await s.write("g/b.md", "# B\n", "0");
    const p = await s.pins.read();
    await s.pins.write(["g/b.md"], p.version);
    assert.strictEqual((await s.list({ sort: "title" })).notes[0].path, "g/b.md");
    await assert.rejects(s.pins.write([], p.version), e => e.conflict);
    await s.backend.write("g/.mdd-order.json", JSON.stringify(["b.md", "a.md"]));
    await s.pins.write([], (await s.pins.read()).version);
    await s.refresh();
    assert.deepStrictEqual((await s.list({ group: "g", sort: "manual" })).notes.map(n => n.path), ["g/b.md", "g/a.md"]);
  });

  test(kind + ": drafts are proposed, listed, read and dropped", async () => {
    const s = await notesStore(make()).ready();
    await s.write("n.md", "# N\n", "0");
    const { id } = await s.proposeDraft("n.md", "# N, by an assistant\n", { by: "helper | x", request: "line one\nline two" });
    const [d] = await s.drafts("n.md");
    assert.strictEqual(d.id, id);
    assert.strictEqual(d.by, "helper / x");
    assert.strictEqual(d.request, "line one line two");
    assert.notStrictEqual(d.base, "0");
    assert.strictEqual(await s.readDraft("n.md", id), "# N, by an assistant\n");
    assert.deepStrictEqual(await s.allDrafts(), [{ path: "n.md", id }]);
    assert.strictEqual((await s.list({})).notes.length, 1, "drafts are not notes");
    await s.dropDraft("n.md", id);
    assert.deepStrictEqual(await s.drafts("n.md"), []);
    await assert.rejects(s.readDraft("n.md", "../../n"), e => e.status === 400);
  });

  test(kind + ": pictures: never replaced, checked by their bytes; drawings replaced", async () => {
    const s = await notesStore(make()).ready();
    await s.files.upload("/pictures/n/a.png", PNG);
    await assert.rejects(s.files.upload("/pictures/n/a.png", PNG), e => e.taken);
    await assert.rejects(s.files.upload("/pictures/n/b.jpg", PNG), e => e.status === 415);
    await assert.rejects(s.files.upload("/pictures/../x.png", PNG), e => e.status === 400);
    await assert.rejects(s.files.upload("/pictures/n/c.svg", PNG), e => e.status === 400);
    await s.files.write("/pictures/n/d.excalidraw", JSON.stringify({ type: "excalidraw", elements: [] }));
    await s.files.write("/pictures/n/d.excalidraw", JSON.stringify({ type: "excalidraw", elements: [1] }));
    assert.match(await s.files.read("/pictures/n/d.excalidraw"), /\[1\]/);
    await assert.rejects(s.files.write("/pictures/n/e.excalidraw", "{}"), e => e.status === 400);
    assert.deepStrictEqual([...(await s.files.bytes("/pictures/n/a.png"))], [...PNG]);
  });
}

test("read-only backend refuses changes", async () => {
  const s = await notesStore(memoryBackend({ "a.md": "# A\n" }, { readOnly: true })).ready();
  assert.strictEqual((await s.read("a.md")).text, "# A\n");
  await assert.rejects(s.write("a.md", "x", (await s.read("a.md")).version), e => e.status === 403);
});
