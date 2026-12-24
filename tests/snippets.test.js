// The editor's palette (src/browser/snippets.ts): every snippet renders, and placeholders can be found.
const test = require("node:test");
const assert = require("node:assert");

const { browser } = require("./helpers.js");
const ctx = {};
ctx.MarkDrawDown = browser(ctx);
const S = ctx.MarkDrawDown.snippets;

test("the palette has math, diagram and markdown groups", () => {
  for (const tab of ["math", "diagram", "markdown"]) assert.ok(S.groups[tab].length >= 2, tab);
  const math = S.groups.math.flatMap(g => g.items);
  assert.ok(math.length >= 50, "math items " + math.length);
  for (const tex of ["\\frac", "\\sqrt", "\\sum", "\\log", "\\le", "\\in", "\\alpha", "\\begin{cases}", "\\begin{bmatrix}", "O(n \\log n)"]) {
    assert.ok(math.some(i => i.tex.includes(tex)), tex);
  }
});

test("every math snippet draws in KaTeX", () => {
  for (const g of S.groups.math) for (const i of g.items) {
    assert.doesNotThrow(() => ctx.katex.renderToString(i.tex, { throwOnError: true, displayMode: !!i.block }), i.tex);
  }
});

test("every snippet's placeholder is inside it", () => {
  for (const tab of Object.keys(S.groups)) for (const g of S.groups[tab]) for (const i of g.items) {
    const text = i.tex || i.text;
    assert.ok(typeof text === "string" && text.length, tab + " " + i.label);
    if (i.pick) assert.ok(text.includes(i.pick), tab + " " + (i.label || text) + " pick " + i.pick);
    assert.ok(i.label || i.tex, "a face");
  }
});

test("diagrams are whole mermaid blocks; markdown snippets render", () => {
  for (const g of S.groups.diagram) for (const i of g.items) {
    if (i.whole) assert.match(i.text, /^```mermaid\n[\s\S]+\n```$/, i.label);
  }
  for (const g of S.groups.markdown) for (const i of g.items) {
    const html = ctx.MarkDrawDown.md.render(i.text);
    assert.ok(html.trim().length > 0, i.label);
    assert.doesNotMatch(html, /math-error/, i.label);
  }
});

test("insideMath tells whether the cursor sits in a formula", () => {
  assert.strictEqual(S.insideMath("so $a + ", ""), true);
  assert.strictEqual(S.insideMath("so $a$ and ", ""), false);
  assert.strictEqual(S.insideMath("x", "$$\nF(n) = \n"), true);
  assert.strictEqual(S.insideMath("x", "$$\na\n$$\n"), false);
  assert.strictEqual(S.insideMath("", "```math\n"), true);
  assert.strictEqual(S.insideMath("cost `$", ""), false);
});

test("a table of any size, header row included", () => {
  assert.strictEqual(S.tableText(2, 3), "| Column 1 | Column 2 | Column 3 |\n|---|---|---|\n|  |  |  |\n|  |  |  |");
  const html = ctx.MarkDrawDown.md.render(S.tableText(3, 2));
  assert.strictEqual((html.match(/<tr>/g) || []).length, 4);
  assert.strictEqual((html.match(/<th>/g) || []).length, 2);
});

test("fenceAt names the code block the cursor is in", () => {
  assert.strictEqual(S.fenceAt("# x\n```mermaid\nflowchart TD\n"), "mermaid");
  assert.strictEqual(S.fenceAt("```mermaid\na\n```\n"), null);
  assert.strictEqual(S.fenceAt("```\n"), "");
  assert.strictEqual(S.fenceAt(""), null);
});

test("each group of diagram pieces says which diagram it belongs to", () => {
  for (const g of S.groups.diagram) if (!g.items[0].whole) assert.match(g.head, /^(flowchart|sequenceDiagram|classDiagram)/, g.name);
});

test("a placeholder is found where it is meant, not inside a command name", () => {
  assert.strictEqual(S.pickAt("$\\frac{a}{b}$", "a"), 7);
  assert.strictEqual(S.pickAt("\\binom{n}{k}", "n"), 7);
  assert.strictEqual(S.pickAt("x^{n}", "n"), 3);
  assert.strictEqual(S.pickAt("abc", "zz"), -1);
  for (const g of S.groups.math) for (const i of g.items) if (i.pick) {
    const at = S.pickAt(i.tex, i.pick);
    assert.ok(at >= 0, i.tex);
    assert.doesNotMatch(i.tex.slice(0, at), /\\[A-Za-z]*$/, i.tex + " picks inside a command");
  }
});

test("the connect helper writes a flowchart line from plain words", () => {
  assert.strictEqual(S.edgeText({ from: "Start", to: "Do this" }), 'Start["Start"] --> Do_this["Do this"]');
  assert.strictEqual(S.edgeText({ from: "a", to: "b", label: "yes", arrow: "dotted", shape: "round" }), 'a("a") -.->|"yes"| b("b")');
  assert.strictEqual(S.edgeText({ from: "x > 0?", to: "end", arrow: "thick", shape: "decision" }), 'x_0{"x > 0?"} ==> end_{"end"}');
  assert.strictEqual(S.edgeText({ from: "A", to: "B", arrow: "line", shape: "circle" }), 'A(("A")) --- B(("B"))');
  assert.strictEqual(S.edgeText({ from: "", to: "B" }), null);
  assert.match(S.edgeText({ from: "say \"hi\"", to: "B" }), /say_hi\["say #quot;hi#quot;"\]/);
});

test("the message helper writes a sequence line", () => {
  assert.strictEqual(S.messageText({ from: "Client", to: "API Server", text: "GET /users" }), 'Client->>API_Server: GET /users');
  assert.strictEqual(S.messageText({ from: "API Server", to: "Client", text: "200", reply: true }), 'API_Server-->>Client: 200');
  assert.strictEqual(S.messageText({ from: "A", to: "", text: "x" }), null);
});

test("a box already in the diagram keeps its shape when connected again", () => {
  assert.strictEqual(S.edgeText({ from: "Valid?", to: "Solve", label: "yes", known: 'flowchart TD\n    Read_input --> Valid{"Valid?"}' }), 'Valid -->|"yes"| Solve["Solve"]');
  assert.strictEqual(S.edgeText({ from: "A", to: "B", known: "A --> B" }), "A --> B");
  assert.strictEqual(S.edgeText({ from: "A", to: "AB", known: "AB --> C" }), 'A["A"] --> AB');
});

test("the formulas are CS, algorithms and basic maths ", () => {
  const names = S.groups.math.map(g => g.name);
  assert.strictEqual(names[0], "Problem statements");
  for (const n of ["Problem statements", "Complexity", "Recurrences", "Logs and powers", "Sums and series", "Counting and probability",
    "Integers and bits", "Sets, logic and graphs"]) assert.ok(names.includes(n), n);
  const math = S.groups.math.flatMap(g => g.items).map(i => i.tex);
  for (const tex of ["\\log_b a", "\\frac{n(n+1)}{2}", "\\frac{r^{n+1} - 1}{r - 1}", "\\gcd(a, b)", "\\mid", "\\binom{n}{k} = \\frac{n!}{k!(n-k)!}",
    "\\Pr[A]", "\\mathbb{E}", "\\ll", "\\gg", "\\oplus", "\\deg(v)", "dp[i]", "\\operatorname{argmin}", "a \\equiv b \\pmod{m}", "\\lg n", "H_n", "F(0) = 0", "F(n) = F(n - 1) + F(n - 2)", "1 \\le n \\le 10^{5}", "nums[i]", "n > 1"]) {
    assert.ok(math.some(t => t.includes(tex)), tex);
  }
  for (const off of ["\\int", "\\vec", "\\hat", "\\propto"]) assert.ok(!math.some(t => t.includes(off)), off + " is off topic");
});
