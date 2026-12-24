// Every example in FORMAT.md renders as FORMAT.md says: the guide assistants read cannot drift from the renderer.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const { ROOT, browser } = require("./helpers.js");
const MarkDrawDown = browser();
const MD = MarkDrawDown.md;
const format = fs.readFileSync(path.join(ROOT, "FORMAT.md"), "utf8");
// The examples: ````text blocks (a note's text shown with its fences) and ```text blocks.
const examples = [...format.matchAll(/^(`{3,4})text\n([\s\S]*?)\n\1$/gm)].map(m => m[2]);
const kinds = new Set(MarkDrawDown.sketch.kinds());
const aliases = MarkDrawDown.sketch.aliases();

test("FORMAT.md has examples", () => assert.ok(examples.length >= 5, "examples: " + examples.length));

test("every example renders, with no math or diagram errors", () => {
  for (const ex of examples) {
    const html = MD.render(ex);
    assert.ok(html.length > 0, ex);
    assert.doesNotMatch(html, /math-error/, ex);
  }
});

test("each fence in the examples becomes what FORMAT.md says", () => {
  const all = examples.join("\n\n");
  assert.match(MD.render(examples.find(e => e.startsWith("```mermaid\nxychart-beta"))), /^<div class="mermaid-diagram" data-src="xychart-beta/);
  assert.match(MD.render(examples.find(e => e.startsWith("```slides"))), /<div class="slideshow"[^>]*data-n="3"/);
  assert.match(MD.render(examples.find(e => e.startsWith("```sketch"))), /^<div class="sketch-diagram"/);
  assert.match(MD.render(examples.find(e => e.startsWith("<details>"))), /<details><summary>Answer<\/summary>/);
  assert.match(all, /<!-- note: /);
});

test("every Mermaid example uses a type from the diagrams table, and every type there has an example", () => {
  const table = format.slice(format.indexOf("## Diagrams and charts"), format.indexOf("## Pictures"));
  const types = [...table.matchAll(/^\| [^|]+ \| [^|]+ \| `([A-Za-z0-9-]+)/gm)].map(m => m[1]);
  assert.ok(types.length >= 20, "types: " + types.length);
  const used = examples.filter(e => e.startsWith("```mermaid\n")).map(e => e.split("\n")[1].trim().split(/\s/)[0]);
  for (const u of used) assert.ok(types.includes(u), "example type not in the table: " + u);
  for (const t of types) assert.ok(used.includes(t), "no example for: " + t);
});

test("the sketch example is valid: ids, groups, nodes and edges that meet; kinds that have icons", () => {
  const spec = JSON.parse(examples.find(e => e.startsWith("```sketch")).replace(/^```sketch\n|\n```$/g, ""));
  const groups = new Set(spec.groups.map(g => g.id)), nodes = new Set(spec.nodes.map(n => n.id));
  for (const g of spec.groups) if (g.parent) assert.ok(groups.has(g.parent), g.id);
  for (const n of spec.nodes) if (n.group) assert.ok(groups.has(n.group), n.id);
  for (const e of spec.edges) assert.ok(nodes.has(e.from) && nodes.has(e.to), e.from + "->" + e.to);
  for (const x of [...spec.groups, ...spec.nodes]) assert.ok(kinds.has(x.kind) && !aliases[x.kind], x.kind);
});

test("every kind FORMAT.md lists has an icon in the sketch kinds, and the other way round", () => {
  const listed = [...format.matchAll(/^  - (?:groups|messaging|compute|data|edge|people): (.*(?:\n    .*)*)/gm)]
    .flatMap(m => [...m[1].matchAll(/`([a-z0-9-]+)`/g)].map(k => k[1]));
  const defined = [...kinds].filter(k => !aliases[k]);
  assert.ok(listed.length > 40, "listed " + listed.length);
  assert.deepStrictEqual([...new Set(listed)].sort(), [...new Set(defined)].sort());
});
