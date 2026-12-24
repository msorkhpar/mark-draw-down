// The agent guide is a skill folder people copy as is: its reference must be the current FORMAT.md, and every
// sketch kind and Mermaid keyword it names must be real.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

test("the guide's reference is FORMAT.md (npm run build copies it)", () => {
  assert.strictEqual(read("agent-guide/reference/format.md"), read("FORMAT.md"));
});

test("the guide has skill front matter", () => {
  const m = read("agent-guide/SKILL.md").match(/^---\nname: ([a-z0-9-]+)\ndescription: (.+)\n---\n/);
  assert.ok(m, "front matter with name and description");
  assert.ok(m[2].length <= 1024);
});

test("the Mermaid keywords and sketch kinds in the guide are in the format", () => {
  const guide = read("agent-guide/SKILL.md"), format = read("FORMAT.md");
  for (const [, kw] of guide.matchAll(/^\s*\| [^|]+ \| `([a-zA-Z-]+)(?: LR)?` \|$/gm)) assert.ok(format.includes("`" + kw), kw + " is in FORMAT.md");
  const kinds = guide.slice(guide.indexOf("Kinds with icons:"), guide.indexOf("Any other kind"));
  for (const [, k] of kinds.matchAll(/`([a-z0-9-]+)`/g)) assert.ok(new RegExp("`" + k + "`").test(format.slice(format.indexOf("## Sketches"))), k + " is a sketch kind in FORMAT.md");
});
