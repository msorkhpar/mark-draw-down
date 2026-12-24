// Zip export and import: the format, zips from other tools, what each scope takes, the server and the CLI.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");
const { ROOT, node: I } = require("./helpers.js");

const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 1, 2, 3, 4, 5, 6, 7, 8]);
const tmp = name => fs.mkdtempSync(path.join(os.tmpdir(), "markdrawdown-" + name + "-"));
const text = b => new TextDecoder().decode(b);

test("zip round trip: text, binary, UTF-8 names, empty files; deflated only when smaller", async () => {
  const files = { "a.md": "# A\n" + "repeat ".repeat(500), "gruppe/über.md": "# Ü\n", "pictures/a/x.png": PNG, "empty.md": "" };
  const zip = await I.zipFiles(files);
  const back = await I.unzipFiles(zip);
  assert.deepStrictEqual(Object.keys(back).sort(), Object.keys(files).sort());
  assert.strictEqual(text(back["a.md"]), files["a.md"]);
  assert.strictEqual(text(back["gruppe/über.md"]), "# Ü\n");
  assert.deepStrictEqual([...back["pictures/a/x.png"]], [...PNG]);
  assert.ok(zip.length < files["a.md"].length, "the long note was deflated");
  assert.strictEqual(I.crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("a zip made by Python's zipfile reads: deflate, a top folder taken off, OS clutter left out", async t => {
  const dir = tmp("pyzip"), out = path.join(dir, "notes.zip");
  const py = spawnSync("python3", ["-c", `
import zipfile,sys
z=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED)
z.writestr("My Notes/", "")
z.writestr("My Notes/java/streams.md","# Streams\\n"*50)
z.writestr("My Notes/pictures/java/streams/a.png", bytes([0x89,0x50,0x4e,0x47,13,10,26,10]+[0]*40), zipfile.ZIP_STORED)
z.writestr("__MACOSX/My Notes/._x","junk")
z.writestr("My Notes/.DS_Store","junk")
z.close()`, out]);
  if (py.status !== 0) return t.skip("python3 is not here");
  const files = await I.unzipFiles(fs.readFileSync(out));
  assert.deepStrictEqual(Object.keys(files).sort(), ["java/streams.md", "pictures/java/streams/a.png"]);
  assert.strictEqual(text(files["java/streams.md"]), "# Streams\n".repeat(50));
  // The system zip tool, when it is installed: data descriptors from a stream.
  const z = spawnSync("sh", ["-c", "printf '# Piped\\n' | zip -q -fd - - > " + path.join(dir, "piped.zip")]);
  if (z.status === 0) {
    const piped = await I.unzipFiles(fs.readFileSync(path.join(dir, "piped.zip")));
    assert.strictEqual(text(Object.values(piped)[0]), "# Piped\n");
  }
});

test("a zip's paths may not leave the folder, and entries over the limits are refused", async () => {
  for (const bad of ["../evil.md", "/etc/passwd", "a/../../b.md", "C:/x.md"]) {
    await assert.rejects(I.unzipFiles(await I.zipFiles({ [bad]: "x" })), /not allowed/, bad);
  }
  await assert.rejects(I.unzipFiles(await I.zipFiles({ "big.md": "x".repeat(2000) }), { maxEntryBytes: 1000 }), /too large/);
  await assert.rejects(I.unzipFiles(new Uint8Array(40)), /Not a zip/);
});

test("export scopes: a note takes its own pictures, a group its subgroups and orders, never drafts", () => {
  const all = {
    "systems/caching.md": "#", "systems/caching-2.md": "#", "systems/deep/queues.md": "#", "systems/.mdd-order.json": "[]",
    "systems/deep/.mdd-order.json": "[]", "kitchen/bread.md": "#", ".mdd/pins.json": "{}", ".mdd-order.json": "[]",
    "pictures/systems/caching/a.png": PNG, "pictures/systems/caching-2/b.png": PNG, "pictures/systems/deep/queues/q.excalidraw": "{}",
    "pictures/kitchen/bread/c.png": PNG, ".mdd/drafts/systems/caching/1.md": "#",
  };
  const keys = scope => Object.keys(I.pickFiles(all, scope)).sort();
  assert.deepStrictEqual(keys({ note: "systems/caching.md" }), [".mdd/pins.json", "pictures/systems/caching/a.png", "systems/caching.md"]);
  assert.deepStrictEqual(keys({ group: "systems" }), [".mdd/pins.json", "pictures/systems/caching-2/b.png", "pictures/systems/caching/a.png",
    "pictures/systems/deep/queues/q.excalidraw", "systems/.mdd-order.json", "systems/caching-2.md", "systems/caching.md", "systems/deep/.mdd-order.json", "systems/deep/queues.md"]);
  assert.strictEqual(keys({}).length, Object.keys(all).length - 1);
  const day = new Date(2026, 11, 24);
  assert.strictEqual(I.exportName("zip", { group: "systems/" }, day), "systems-2026-12-24.zip");
  assert.strictEqual(I.exportName("html", { note: "systems/Caching Notes.md" }, day), "caching-notes.mdd.html");
  assert.strictEqual(I.exportName("zip", { title: "My notes" }, day), "my-notes-2026-12-24.zip");
});

test("import from a zip: new notes and pictures in, existing ones skipped, pins only when there are none", async () => {
  const backend = I.memoryBackend({ "systems/caching.md": "# Mine\n", "pictures/systems/caching/a.png": PNG });
  const store = await I.notesStore(backend).ready();
  const good = await I.zipFiles({
    "systems/caching.md": "# Theirs\n", "systems/queues.md": "# Queues\n", "systems/.mdd-order.json": '["queues.md"]',
    "pictures/systems/caching/a.png": PNG, "pictures/systems/queues/q.png": PNG,
    "pictures/systems/queues/d.excalidraw": JSON.stringify({ type: "excalidraw", elements: [] }),
    ".mdd/pins.json": JSON.stringify({ pins: ["systems/queues.md"] }),
  });
  const r = await I.importFiles(store, await I.unzipFiles(good), backend);
  assert.deepStrictEqual(r, { notes: 1, pictures: 2, skipped: 2 });
  assert.strictEqual(I.importReport(r), "Imported 1 note, 2 pictures; 2 skipped (already here, or not valid).");
  assert.strictEqual((await store.read("systems/caching.md")).text, "# Mine\n");
  assert.strictEqual((await store.read("systems/queues.md")).text, "# Queues\n");
  assert.deepStrictEqual((await store.pins.read()).pins, ["systems/queues.md"]);
  assert.strictEqual(await backend.read("systems/.mdd-order.json"), '["queues.md"]');
  // Pins already set are kept.
  await I.importFiles(store, { ".mdd/pins.json": JSON.stringify({ pins: ["other.md"] }) }, backend);
  assert.deepStrictEqual((await store.pins.read()).pins, ["systems/queues.md"]);
});

function folder() {
  const notes = tmp("zipsrv");
  fs.mkdirSync(path.join(notes, "systems"));
  fs.writeFileSync(path.join(notes, "systems", "caching.md"), "# Caching\n");
  fs.writeFileSync(path.join(notes, "welcome.md"), "# Welcome\n");
  fs.mkdirSync(path.join(notes, "pictures", "systems", "caching"), { recursive: true });
  fs.writeFileSync(path.join(notes, "pictures", "systems", "caching", "a.png"), PNG);
  return notes;
}
test("server: GET /export?format=zip by group or note, without the page header", async () => {
  const notes = folder();
  const { server, close } = await I.createServer({ notes, log: () => {} });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + server.address().port;
  try {
    const res = await fetch(base + "/export?format=zip&group=systems/");
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.headers.get("content-type"), "application/zip");
    assert.match(res.headers.get("content-disposition"), /filename="systems-\d{4}-\d\d-\d\d\.zip"/);
    const files = await I.unzipFiles(new Uint8Array(await res.arrayBuffer()));
    assert.deepStrictEqual(Object.keys(files).sort(), ["pictures/systems/caching/a.png", "systems/caching.md"]);
    const one = await fetch(base + "/export?path=welcome.md");
    assert.match(one.headers.get("content-disposition"), /welcome\.mdd\.html/);
    const html = await one.text();
    assert.match(html, /data-path="welcome\.md"/);
    assert.doesNotMatch(html, /systems\/caching\.md/);
    assert.strictEqual((await fetch(base + "/export?path=nope.md")).status, 404);
  } finally { await close(); server.close(); }
});

test("CLI: export --zip, or an --out ending in .zip; --note for one note", async () => {
  const notes = folder(), out = tmp("zipcli");
  const run = (...a) => spawnSync(process.execPath, [path.join(ROOT, "bin", "markdrawdown.js"), "export", "--notes", notes, ...a], { encoding: "utf8" });
  assert.strictEqual(run("--out", path.join(out, "all.zip")).status, 0);
  assert.deepStrictEqual(Object.keys(await I.unzipFiles(fs.readFileSync(path.join(out, "all.zip")))).sort(), ["pictures/systems/caching/a.png", "systems/caching.md", "welcome.md"]);
  const r = run("--out", path.join(out, "one.bin"), "--note", "systems/caching.md", "--zip");
  assert.strictEqual(r.status, 0, r.stderr);
  assert.deepStrictEqual(Object.keys(await I.unzipFiles(fs.readFileSync(path.join(out, "one.bin")))).sort(), ["pictures/systems/caching/a.png", "systems/caching.md"]);
  assert.strictEqual(run("--out", path.join(out, "w.mdd.html"), "--note", "welcome.md").status, 0);
  assert.match(fs.readFileSync(path.join(out, "w.mdd.html"), "utf8"), /data-path="welcome\.md"/);
});
