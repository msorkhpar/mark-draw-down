// Sketch kinds (src/browser/sketch/kinds.ts): every kind's first icon source must be there, so no kind quietly draws a
// plain box. tests/fixtures/icon-libraries/ holds what the sources have: the item names of each Excalidraw library
// (config.ts ICON_LIBRARIES, not the drawings), the Simple Icons slugs with their colours and the Lucide names, at the
// versions config.ts pins.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const { ROOT } = require("./helpers.js");
const FIX = path.join(__dirname, "fixtures", "icon-libraries");
const fixture = f => JSON.parse(fs.readFileSync(path.join(FIX, f + ".json"), "utf8"));

// The TypeScript modules, bundled for Node.
function load(file) {
  const out = require("esbuild").buildSync({ entryPoints: [path.join(ROOT, file)], bundle: true, write: false, format: "cjs", platform: "node", logLevel: "silent" });
  const m = { exports: {} };
  new Function("module", "exports", "require", out.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}
const { KINDS, KIND_ALIASES, BRAND } = load("src/browser/sketch/kinds.ts");
const config = load("src/core/config.ts");
const simple = fixture("simple-icons"), lucide = fixture("lucide");
const lucideNames = new Set(lucide.icons);
const norm = s => String(s || "").toLowerCase().replace(/[\s_-]+/g, " ").trim();

test("the fixtures are of the pinned versions and libraries", () => {
  assert.strictEqual(simple.version, config.SIMPLE_ICONS_VERSION);
  assert.strictEqual(lucide.version, config.LUCIDE_VERSION);
  for (const lib of config.ICON_LIBRARIES) assert.ok(lib.url.endsWith("/" + fixture(lib.id).file), lib.id + " is " + lib.url);
});

test("every kind's first icon source has that icon", () => {
  for (const [kind, k] of Object.entries(KINDS)) {
    if (!k.icons.length) continue;
    const m = /^([\w-]+): (.+)$/.exec(k.icons[0]);
    assert.ok(m, kind + ": \"" + k.icons[0] + "\" is \"source: name\"");
    const [, from, name] = m;
    if (from === "simple") assert.ok(Object.hasOwn(simple.icons, name), kind + ": Simple Icons has " + name);
    else if (from === "lucide") assert.ok(lucideNames.has(name), kind + ": Lucide has " + name);
    else assert.ok(fixture(from).items.some(n => norm(n) === norm(name)), kind + ": the library " + from + " has an item named " + name);
  }
});

test("every other source names a known library or set, and the logos' colours are the brands'", () => {
  const libs = new Set(config.ICON_LIBRARIES.map(l => l.id));
  for (const [kind, k] of Object.entries(KINDS)) {
    for (const s of k.icons) {
      const [from, name] = s.split(": ");
      assert.ok(libs.has(from) || Object.hasOwn(config.ICON_SETS, from), kind + ": " + s);
      if (from === "simple") assert.strictEqual(BRAND[name], simple.icons[name], kind + ": the colour of " + name);
    }
  }
  for (const [slug, hex] of Object.entries(BRAND)) assert.strictEqual(hex, simple.icons[slug], slug);
});

test("aliases point at kinds", () => {
  for (const [a, k] of Object.entries(KIND_ALIASES)) assert.strictEqual(KINDS[a], KINDS[k], a + " -> " + k);
});
