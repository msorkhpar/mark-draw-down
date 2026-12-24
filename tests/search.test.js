// The search index: fields and weights, prefix and typo matching, filters, groups, tags, snippets, sorting.
const test = require("node:test");
const assert = require("node:assert");
const { searchIndex, analyse } = require("./helpers.js").node;

const day = 864e5;
function sample() {
  const ix = searchIndex();
  const now = Date.now();
  ix.set("java/streams.md", "<!-- tags: java, functional -->\n# Java streams\n\nA stream pipeline is lazy.\n\n```java\nlist.stream().map(x -> x * 2).toList();\n```\n", { version: "1", updated: new Date(now - 2 * day).toISOString() });
  ix.set("java/concurrency/locks.md", "<!-- tags: java, concurrency -->\n# Locks\n\n## Reentrant locks\n\nA thread can take the same lock again.\n\n```mermaid\nflowchart LR\n  a[Waiting thread] --> b[Owner]\n```\n", { version: "2", updated: new Date(now - 20 * day).toISOString() });
  ix.set("systems/caching.md", "# Caching\n\nWrite-through vs write-back. Cost is $O(1)$ per lookup.\n\n```sketch\n{\"nodes\": [{\"id\": \"r\", \"label\": \"Redis cluster\", \"kind\": \"redis\"}]}\n```\n", { version: "3", updated: new Date(now - 1 * day).toISOString() });
  ix.set("inbox.md", "# Ideas\n\nSomething about streams of water.\n", { version: "4", updated: new Date(now).toISOString() });
  return ix;
}

test("analyse: title, tags, headings, code by language, picture labels as text, has", () => {
  const a = analyse("<!-- note: x | Given title |  -->\n<!-- tags: a, b -->\n# Heading one\n\n```python\nprint(1)\n```\n\n```mermaid\nflowchart LR\n  q[Queue label]\n```\n![a caption](/pictures/x/p.png)\n", "x.md");
  assert.strictEqual(a.title, "Given title");
  assert.deepStrictEqual(a.tags, ["a", "b"]);
  assert.match(a.headings, /Heading one/);
  assert.match(a.code, /print/);
  assert.match(a.text, /Queue label/);
  assert.match(a.text, /a caption/);
  assert.deepStrictEqual(a.has.sort(), ["code:python", "mermaid", "pictures"]);
});

test("a word matches by prefix and with a typo; the title ranks first", () => {
  const ix = sample();
  assert.deepStrictEqual(ix.query({ q: "stream" }).notes.map(n => n.path), ["java/streams.md", "inbox.md"]);
  assert.strictEqual(ix.query({ q: "strem" }).notes[0].path, "java/streams.md");
  assert.strictEqual(ix.query({ q: "reentr" }).notes[0].path, "java/concurrency/locks.md");
  assert.strictEqual(ix.query({ q: "zzzz" }).notes.length, 0);
});

test("every word must match; -word and phrases", () => {
  const ix = sample();
  assert.deepStrictEqual(ix.query({ q: "stream lazy" }).notes.map(n => n.path), ["java/streams.md"]);
  assert.deepStrictEqual(ix.query({ q: "stream -water" }).notes.map(n => n.path), ["java/streams.md"]);
  assert.deepStrictEqual(ix.query({ q: '"write-through vs"' }).notes.map(n => n.path), ["systems/caching.md"]);
});

test("labels in diagrams and sketches are found", () => {
  const ix = sample();
  assert.deepStrictEqual(ix.query({ q: "owner" }).notes.map(n => n.path), ["java/concurrency/locks.md"]);
  assert.deepStrictEqual(ix.query({ q: "redis cluster" }).notes.map(n => n.path), ["systems/caching.md"]);
});

test("filters: group, tag, has, lang, updated", () => {
  const ix = sample();
  const paths = q => ix.query({ q }).notes.map(n => n.path).sort();
  assert.deepStrictEqual(paths("group:java/"), ["java/concurrency/locks.md", "java/streams.md"]);
  assert.deepStrictEqual(paths("tag:concurrency"), ["java/concurrency/locks.md"]);
  assert.deepStrictEqual(paths("has:mermaid"), ["java/concurrency/locks.md"]);
  assert.deepStrictEqual(paths("has:sketch"), ["systems/caching.md"]);
  assert.deepStrictEqual(paths("has:math"), ["systems/caching.md"]);
  assert.deepStrictEqual(paths("lang:java"), ["java/streams.md"]);
  assert.deepStrictEqual(paths("updated:<7d"), ["inbox.md", "java/streams.md", "systems/caching.md"]);
  assert.deepStrictEqual(paths("updated:>7d"), ["java/concurrency/locks.md"]);
  assert.deepStrictEqual(ix.query({ group: "java/concurrency", q: "" }).notes.map(n => n.path), ["java/concurrency/locks.md"]);
});

test("groups count their subfolders; tags by count", () => {
  const { groups, tags } = sample().query({});
  assert.deepStrictEqual(groups, [
    { path: "java/", name: "java", count: 2 }, { path: "java/concurrency/", name: "concurrency", count: 1 }, { path: "systems/", name: "systems", count: 1 }]);
  assert.deepStrictEqual(tags[0], { tag: "java", count: 2 });
});

test("snippets mark the match and give the file line", () => {
  const ix = sample();
  const n = ix.query({ q: "lazy" }).notes[0];
  const s = n.snippets[0];
  assert.strictEqual(s.line, 4);
  const [a, b] = s.ranges[0];
  assert.strictEqual(s.text.slice(a, b).toLowerCase(), "lazy");
});

test("sorting: updated by default, title, manual order, pins first", () => {
  const ix = sample();
  assert.strictEqual(ix.query({}).notes[0].path, "inbox.md");
  assert.deepStrictEqual(ix.query({ sort: "title" }).notes.map(n => n.title), ["Caching", "Ideas", "Java streams", "Locks"]);
  assert.strictEqual(ix.query({ pins: ["java/concurrency/locks.md"] }).notes[0].path, "java/concurrency/locks.md");
  assert.deepStrictEqual(ix.query({ group: "java", sort: "manual", order: { "java/": ["streams.md"] } }).notes.map(n => n.path)[0], "java/streams.md");
});

test("remove and replace keep the index exact", () => {
  const ix = sample();
  ix.remove("inbox.md");
  assert.deepStrictEqual(ix.query({ q: "water" }).notes, []);
  ix.set("java/streams.md", "# Renamed\n\nnothing\n", {});
  assert.deepStrictEqual(ix.query({ q: "lazy" }).notes, []);
  assert.strictEqual(ix.size, 3);
});

test("1000 notes index and answer quickly", () => {
  const ix = searchIndex();
  const t0 = Date.now();
  for (let i = 0; i < 1000; i++) ix.set("g" + (i % 10) + "/n" + i + ".md", "# Note " + i + "\n\n" + "lorem ipsum dolor sit amet consectetur ".repeat(40) + " word" + i, {});
  const t1 = Date.now();
  const r = ix.query({ q: "word77 lorem" });
  const t2 = Date.now();
  assert.strictEqual(r.notes[0].path, "g7/n77.md");
  assert.ok(t1 - t0 < 3000, "index " + (t1 - t0) + "ms");
  assert.ok(t2 - t1 < 1000, "query " + (t2 - t1) + "ms");
});
