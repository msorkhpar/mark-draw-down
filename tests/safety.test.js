// The renderer's limits on HTML, links and pictures (FORMAT.md, "Text" and "Pictures"): a note from someone else
// can show text, never run anything.
const test = require("node:test");
const assert = require("node:assert");

const { browser } = require("./helpers.js");
const MD = browser().md;
const r = t => MD.render(t);

test("a fold stays a fold", () => {
  const html = r("<details><summary>Answer</summary>\n\n`5 9`\n\n</details>");
  assert.match(html, /<details><summary>Answer<\/summary>/);
  assert.match(html, /<code>5 9<\/code>/);
  assert.match(html, /<\/details>/);
});

test("tags that run or load things are shown as text", () => {
  for (const tag of ["<script>alert(1)</script>", "<iframe src=x></iframe>", "<style>body{}</style>", "<svg onload=alert(1)>", "<form action=x>", "<object data=x>", "<a href=x>a</a>", "<div onclick=x>d</div>"]) {
    const html = r(tag);
    assert.doesNotMatch(html, /<(script|iframe|style|svg|form|object|a|div)\b/i, tag + " -> " + html);
  }
});

test("allowed tags lose attributes that could act", () => {
  const html = r('<details open ontoggle="alert(1)"><summary onclick="x">S</summary>t</details> <kbd style="x">K</kbd> <abbr title="Hypertext">HT</abbr>');
  assert.match(html, /<details open>/);
  assert.doesNotMatch(html, /ontoggle|onclick|style=/);
  assert.match(html, /<abbr title="Hypertext">/);
});

test("raw pictures keep safe sources only", () => {
  assert.doesNotMatch(r('<img src="javascript:alert(1)" onerror="alert(1)">'), /javascript:|onerror/);
  assert.match(r('<img src="/pictures/a/b.png" alt="b" width="200">'), /<img src="\/pictures\/a\/b.png" alt="b" width="200">/);
  assert.doesNotMatch(r('<img src="x" width="100px;background:url(y)">'), /width=/);
});

test("comments are dropped, the header and tags lines are not shown", () => {
  const html = r("<!-- note: a/b | B | https://x -->\n<!-- tags: java, x -->\n# B\n\ntext <!-- hidden --> more");
  assert.doesNotMatch(html, /note:|tags:|hidden/);
  assert.match(html, /<h1>B<\/h1>/);
});

test("links: the web, mail and the same site; never javascript:, even disguised", () => {
  for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "java\tscript:alert(1)", " javascript:alert(1)", "vbscript:x", "data:text/html,x"]) {
    assert.strictEqual(MD.safeLink(bad), "#blocked", JSON.stringify(bad));
  }
  for (const ok of ["https://example.com", "http://x.y/z", "mailto:a@b.c", "#part", "/notes/a.md", "other.md", "../a/b.md"]) {
    assert.strictEqual(MD.safeLink(ok), ok, ok);
  }
  assert.doesNotMatch(r("[x](javascript:alert(1))"), /href="javascript/);
  assert.match(r("[x](https://example.com)"), /href="https:\/\/example.com" target="_blank" rel="noopener"/);
});

test("Markdown pictures keep safe sources only", () => {
  assert.doesNotMatch(r("![x](javascript:alert(1))"), /<img/);
  assert.doesNotMatch(r("![x](//evil.example/a.png)"), /<img/);
  assert.match(r("![x](/pictures/a/b.png)"), /<img src="\/pictures\/a\/b.png" alt="x">/);
});

test("a host can point picture addresses elsewhere (an export)", () => {
  MD.configure({ resolve: src => src.startsWith("/pictures/") ? "https://cdn.example/n" + src : src });
  try {
    assert.match(r("![x](/pictures/a/b.png)"), /src="https:\/\/cdn.example\/n\/pictures\/a\/b.png"/);
  } finally {
    MD.configure({ resolve: src => src });
  }
});
