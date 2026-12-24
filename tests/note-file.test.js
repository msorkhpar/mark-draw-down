// A note file's first lines (src/note-file.js, FORMAT.md "A note file" and "Paths and groups").
const test = require("node:test");
const assert = require("node:assert");
const NF = require("./helpers.js").node.noteFile;

test("the header line round-trips, cleaning what would break it", () => {
  const h = NF.header("java/streams.md", "Streams | lazy --> fast", "https://x.y/a\nb");
  assert.strictEqual(h, "<!-- note: java/streams | Streams / lazy -> fast | https://x.y/a b -->");
  assert.deepStrictEqual(NF.parseHeader(h + "\n# x"), { path: "java/streams.md", title: "Streams / lazy -> fast", url: "https://x.y/a b" });
});

test("tags come after the header, or first; the body is what is left", () => {
  const p = NF.parse("<!-- note: a | A |  -->\n<!-- tags: Java, System Design, java -->\r\n# A\r\ntext");
  assert.deepStrictEqual(p.tags, ["java", "system-design"]);
  assert.strictEqual(p.body, "# A\ntext");
  assert.deepStrictEqual(NF.parse("<!-- tags: x -->\n# B").tags, ["x"]);
  assert.strictEqual(NF.tagsLine(["Kafka", "", "kafka", "event sourcing"]), "<!-- tags: kafka, event-sourcing -->");
});

test("the body keeps the tags line for the editor; shown() drops both lines", () => {
  const t = "\uFEFF<!-- note: a | A | -->\n<!-- tags: x -->\n# A";
  assert.strictEqual(NF.body(t), "<!-- tags: x -->\n# A");
  assert.strictEqual(NF.shown(t), "# A");
});

test("a title: the header's, else the first heading, else the file name", () => {
  assert.strictEqual(NF.titleOf("<!-- note: a | Mine | -->\n# Other", "a.md"), "Mine");
  assert.strictEqual(NF.titleOf("text\n# Heading #\n", "a.md"), "Heading");
  assert.strictEqual(NF.titleOf("text", "x/y/first-note.md"), "first-note");
});

test("paths: groups of letters, digits, spaces, - _ . up to 4 deep; nothing hidden or outside", () => {
  for (const ok of ["a.md", "System Design/Kafka basics.md", "java/collections/maps/tree-map.md", "日本語/メモ.md", "a/b/c/d/e.md"]) assert.ok(NF.validPath(ok), ok);
  for (const bad of ["a", "a.txt", "../a.md", "a/../b.md", ".mdd/x.md", "a/.hidden.md", "a /b.md", "a./b.md", "pictures/a.md", "a/b/c/d/e/f.md", "", "a//b.md", "a\\b.md"]) assert.ok(!NF.validPath(bad), bad);
});
