// MarkDrawDown.md.render (src/browser/render.ts): Markdown with Prism colours and KaTeX math, run in a vm with the vendored libraries.
const test = require("node:test");
const assert = require("node:assert");

const { browser } = require("./helpers.js");
const MD = browser().md;
const r = (text, opts) => MD.render(text, opts);

test("a python fence is coloured by Prism", () => {
  const html = r("```python\ndef fib(n):\n    return n\n```");
  assert.match(html, /<span class="token keyword">def<\/span>/);
  assert.match(html, /class="language-python"/);
});

test("fence aliases map to grammars", () => {
  for (const [tag, id] of [["py", "python"], ["ts", "typescript"], ["js", "javascript"], ["kt", "kotlin"], ["sh", "bash"], ["shell", "bash"], ["java", "java"]]) {
    assert.strictEqual(MD.langOf(tag), id, tag);
  }
  assert.strictEqual(MD.langOf("nope"), null);
});

test("an unknown fence tag stays plain and escaped", () => {
  const html = r("```nope\n<b>x</b>\n```");
  assert.match(html, /&lt;b&gt;x&lt;\/b&gt;/);
  assert.doesNotMatch(html, /class="token/);
});

test("inline math $...$", () => {
  assert.match(r("Runs in $O(\\varphi^n)$ time."), /class="katex"/);
});

test("display math $$ and ```math", () => {
  assert.match(r("$$\n\\sum_i x_i\n$$"), /katex-display/);
  assert.match(r("```math\n\\frac{a}{b}\n```"), /katex-display/);
});

test("GitLab's $`x`$ form", () => {
  const html = r("Index $`x_{i}`$ here.");
  assert.match(html, /class="katex"/);
  assert.doesNotMatch(html, /<code>/);
});

test("dollar amounts and shell variables stay text", () => {
  assert.doesNotMatch(r("costs $5 and $6"), /katex/);
  assert.doesNotMatch(r("echo $HOME and $ PATH"), /katex/);
  assert.doesNotMatch(r("set $HOME and $PATH here"), /katex/);
});

test("math inside code stays code", () => {
  const html = r("Use `$x$` literally.\n\n```bash\necho $a$b\n```");
  assert.doesNotMatch(html, /katex/);
  assert.match(html, /<code>\$x\$<\/code>/);
});

test("a formula KaTeX refuses shows as an error", () => {
  assert.match(r("bad $\\frac{a$ here"), /class="math-error"/);
});

test("inline code is coloured only when a language is given", () => {
  assert.match(r("`int x = 1`", { inlineLang: "java" }), /<code[^>]*><span class="token keyword">int<\/span>/);
  assert.doesNotMatch(r("`int x = 1`"), /token/);
});

test("the note header comment is not shown", () => {
  const html = r("<!-- note: algorithms/fib | Fib | https://x -->\n# Fib\n");
  assert.doesNotMatch(html, /note: algorithms/);
  assert.match(html, /<h1[^>]*>Fib<\/h1>/);
});

test("GFM tables, emphasis and lists", () => {
  const html = r("| a | b |\n|---|---|\n| 1 | 2 |\n\n*it* and **bo**\n\n1. one\n2. two\n   - nested");
  assert.match(html, /<table>/);
  assert.match(html, /<em>it<\/em>/);
  assert.match(html, /<ol>/);
  assert.match(html, /<ul>\s*<li>nested/);
});

test("math off leaves dollars alone", () => {
  assert.doesNotMatch(r("$a^2$", { math: false }), /katex/);
});

test("a mermaid fence becomes a diagram placeholder with its source", () => {
  const html = r("```mermaid\ngraph TD\n  A-->B<C\n```");
  assert.match(html, /<div class="mermaid-diagram" data-src="graph TD\n  A--&gt;B&lt;C">/);
  assert.doesNotMatch(html, /<pre/);
});

test("Node.js and other language tags", () => {
  assert.strictEqual(MD.langOf("node"), "javascript");
  assert.strictEqual(MD.langOf("nodejs"), "javascript");
  assert.strictEqual(MD.langOf("sql"), "sql");
  assert.strictEqual(MD.langOf("kotlin"), "kotlin");
  assert.strictEqual(MD.langOf("typescript"), "typescript");
  assert.strictEqual(MD.langOf("bash"), "bash");
});

test("links open in a new tab, anchors stay", () => {
  assert.match(r("see https://example.com/x and [doc](https://a.b/c)"), /<a href="https:\/\/example.com\/x" target="_blank" rel="noopener">/);
  assert.match(r("[doc](https://a.b/c)"), /<a href="https:\/\/a.b\/c" target="_blank" rel="noopener">doc<\/a>/);
  assert.doesNotMatch(r("[here](#notes)"), /target=/);
});

test("shell and Kotlin dollars in prose stay text", () => {
  for (const t of ["$HOME/$USER", "\"$first$last\"", "$name/${expr}", "$a=$b", "x$y$ z"]) assert.doesNotMatch(r(t), /katex/, t);
  assert.match(r("so $a=b$ holds"), /katex/);
});

test("defang: text from an assistant cannot run on the page, code is left alone", () => {
  const d = MD.defang;
  assert.match(d("hi <script>alert(1)</script>"), /&lt;script>alert\(1\)&lt;\/script>/);
  assert.strictEqual(d('<img src=x onerror="alert(1)">'), "<img src=x>");
  assert.match(d('<a href="javascript:alert(1)">x</a>'), /href="#blocked:alert/);
  assert.strictEqual(d("[x](javascript:alert(1))"), "[x](#blocked:alert(1))");
  const code = "```html\n<script>keep()</script>\n```\nand `<iframe>` inline";
  assert.strictEqual(d(code), code);
  assert.strictEqual(d("plain [link](https://a.b/c) text"), "plain [link](https://a.b/c) text");
});

test("a ```slides fence is a slideshow: one slide shown, captions from the alt text", () => {
  const html = r("```slides\n![x and `y` point to objects](/pictures/n/swap-steps-1.png)\n![swap is called](/pictures/n/swap-steps-2.png)\nOnly text here\n```");
  assert.match(html, /<div class="slideshow" tabindex="0" data-at="1" data-n="3">/);
  assert.strictEqual((html.match(/<figure class="slide"/g) || []).length, 3);
  assert.strictEqual((html.match(/<figure class="slide" hidden>/g) || []).length, 2);
  assert.match(html, /<img src="\/pictures\/n\/swap-steps-1.png" alt="x and `y` point to objects">/);
  assert.match(html, /<figcaption>x and <code>y<\/code> point to objects<\/figcaption>/);
  assert.match(html, /<figure class="slide" hidden><figcaption>Only text here<\/figcaption><\/figure>/);
  assert.match(html, /<b>1<\/b> \/ 3/);
  assert.doesNotMatch(html, /loading="lazy"/);   // a slide loaded only when first shown blinked
});

test("a slideshow keeps only safe sources and escapes its captions", () => {
  const html = r("```slides\n![<img src=x onerror=alert(1)>](javascript:alert(1))\n![ok](data:image/png;base64,AAAA)\n![no](data:text/html;base64,AAAA)\n![ok](//evil.example/x.png)\n![web](https://example.com/a.png)\n```");
  assert.doesNotMatch(html, /<img src=x/);
  assert.doesNotMatch(html, /src="(javascript:|data:text|\/\/)/);
  // An embedded picture is kept (an offline export carries its pictures that way); an <img> runs nothing.
  assert.match(html, /<img src="data:image\/png;base64,AAAA"/);
  assert.match(html, /<img src="https:\/\/example.com\/a.png"/);
});

test("a sketch fence is a placeholder holding its JSON, escaped, for MarkDrawDown.sketch.draw", () => {
  const html = r("```sketch\n{\"title\": \"<b>x</b>\", \"nodes\": [{\"id\": \"a\"}]}\n```");
  assert.match(html, /^<div class="sketch-diagram" data-src="\{&quot;title&quot;: &quot;&lt;b&gt;x&lt;\/b&gt;&quot;, &quot;nodes&quot;: \[\{&quot;id&quot;: &quot;a&quot;\}\]\}"><\/div>/);
  assert.doesNotMatch(html, /<b>x/);
});
