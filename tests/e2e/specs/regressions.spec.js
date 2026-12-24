// Regressions fixed after the refactor: the app under a sub-path, and a second scrollbar.
const { test, expect, urls, notesDir, uid, rows, row, A, noteBody, editor, ik, openApp, openEditor, editorText, typeAtEnd, exportVia,
  fromMenu, writeFile, read, until, makePng, expectPicturesLoaded, path, fs } = require("../fixtures");

// E2E_PROXY_WRITE is E2E_WRITE seen through a proxy at /proxy/<port>/ that takes the prefix off (as code-server
// does). Anything the page asks for at the root (/pictures/..., /notes/...) is a 404 there, and the fixture fails it.
test.describe("served under a sub-path (/proxy/<port>/)", () => {
  const base = () => urls.proxyWrite();
  const disk = rel => path.join(notesDir.write(), rel);

  test("the list and the binary-search slideshow pictures load", async ({ page }) => {
    await openApp(page, base(), "algorithms/binary-search.md");
    await expect(page.locator('[data-count="all"]')).not.toHaveText("");
    await expect(noteBody(page).locator("h1")).toHaveText("Binary search");
    const imgs = noteBody(page).locator(".slideshow img");
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);
    for (const src of await imgs.evaluateAll(l => l.map(i => i.src))) expect(src).toContain("/proxy/");
  });

  test("picture upload works and shows", async ({ page }) => {
    const id = uid(), rel = "e2e/proxy-pic-" + id + ".md";
    writeFile(disk(rel), "# Proxy pic " + id + "\n\nText.\n");
    await openApp(page, base(), rel);
    await openEditor(page);
    const chooser = page.waitForEvent("filechooser");
    await ik(page, "picture").click();
    await (await chooser).setFiles({ name: "proxied.png", mimeType: "image/png", buffer: makePng() });
    await expect(ik(page, "status")).toHaveText(/Added the picture/);
    expect(fs.existsSync(disk("pictures/e2e/proxy-pic-" + id + "/proxied.png"))).toBe(true);
    await expectPicturesLoaded(ik(page, "preview"), 1);
    await ik(page, "save").click();
    await expect(ik(page, "status")).toHaveText(/^Saved \d/);
    await ik(page, "close").click();
    await expectPicturesLoaded(noteBody(page), 1);
  });

  test("live events, drafts, the assistant and export work", async ({ page }) => {
    test.setTimeout(90000);
    const id = uid(), rel = "e2e/proxy-" + id + ".md";
    await openApp(page, base());
    // Events: a file made on disk shows up.
    writeFile(disk(rel), "# Proxy " + id + "\n\nOriginal.\n");
    await expect(row(page, "Proxy " + id)).toHaveCount(1, { timeout: 10000 });
    // Drafts: the banner, then "Use as the note".
    writeFile(disk(".mdd/drafts/e2e/proxy-" + id + "/20260101T000000Z-beef.md"), "<!-- draft: by=e2e-bot | base=0 | request=r -->\n# Proxy " + id + "\n\nPROXY DRAFT.\n");
    await page.reload();
    await row(page, "Proxy " + id).click();
    await page.locator("[data-drafts]").getByRole("button", { name: "Use as the note" }).click();
    await expect(editor(page)).toBeVisible();
    await expect.poll(() => editorText(page)).toContain("PROXY DRAFT.");
    await until(() => (read(disk(rel)) || "").includes("PROXY DRAFT."), "the draft is saved into the note");
    // The assistant streams through the proxy.
    await editor(page).getByRole("button", { name: "✨ Ask" }).click();
    const panel = page.getByRole("complementary", { name: "Ask" });
    await panel.getByRole("textbox").fill("Through the proxy");
    await panel.getByRole("button", { name: "Send" }).click();
    await expect(panel.locator(".ask-msg.assistant:not(.ask-live)")).toContainText("FAKE-ASSISTANT-DONE", { timeout: 30000 });
    await ik(page, "close").click();
    await expect(editor(page)).toBeHidden();
    // Export downloads through the proxy.
    const d = await exportVia(page, fromMenu(page), "all", "html");
    expect(d.name).toMatch(/\.mdd\.html$/);
    expect(d.data.toString("utf8")).toContain("Proxy " + id);
  });
});

test.describe("one scrollbar", () => {
  // binary-search and bayes have KaTeX (whose hidden MathML used to stretch the page); caching-strategies has a sketch.
  for (const note of ["algorithms/binary-search.md", "systems/caching-strategies.md", "math/bayes-theorem.md"]) {
    test("only the reader scrolls on " + note, async ({ page }) => {
      await openApp(page, urls.main(), note);
      if (note !== "systems/caching-strategies.md") await expect(noteBody(page).locator(".katex").first()).toBeVisible();
      await expect(noteBody(page).locator(".mermaid-diagram svg").first()).toBeVisible();
      await page.waitForTimeout(500);   // diagrams and fonts settle
      const m = await page.evaluate(() => {
        const r = document.querySelector("main");
        return { doc: document.documentElement.scrollHeight, body: document.body.scrollHeight, inner: innerHeight,
          docW: document.documentElement.scrollWidth, innerW: innerWidth, reader: r.scrollHeight, readerBox: r.clientHeight, overflow: getComputedStyle(r).overflowY };
      });
      expect(m.doc, "the page itself does not scroll").toBeLessThanOrEqual(m.inner);
      expect(m.body).toBeLessThanOrEqual(m.inner);
      expect(m.docW, "nor sideways").toBeLessThanOrEqual(m.innerW);
      expect(["auto", "scroll"]).toContain(m.overflow);
      if (note !== "math/bayes-theorem.md") expect(m.reader, "the reader has more than fits, and scrolls").toBeGreaterThan(m.readerBox);
      // Scrolling the reader to the end leaves the page where it is.
      await page.locator("main").evaluate(r => { r.scrollTop = r.scrollHeight; });
      expect(await page.evaluate(() => scrollY)).toBe(0);
    });
  }
});

// The library styles its own buttons: a host without .btn rules (the standalone app) must not get browser defaults.
test("the editor's buttons are styled by the library, not the browser", async ({ page }) => {
  await openApp(page, urls.write(), "welcome.md");
  await page.locator('[data-a="edit"]').click();
  const look = await page.locator('dialog[open] button.btn').first().evaluate(b => { const s = getComputedStyle(b); return { radius: parseFloat(s.borderRadius), style: s.borderTopStyle, font: s.fontFamily }; });
  expect(look.radius, "rounded corners").toBeGreaterThan(0);
  expect(look.style, "not the outset default border").not.toBe("outset");
  // The diagram previews in the palette fit their buttons: no scrollbars.
  await page.locator('dialog[open] .note-tools [data-palette="diagram"]').click();
  await expect(page.locator("dialog[open] .pal-diagram").first()).toBeVisible();
  const overflowing = await page.locator("dialog[open] .pal-diagram").evaluateAll(xs => xs.filter(b => b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1).length);
  expect(overflowing, "diagram previews with scrollbars").toBe(0);
});

// A block button leaves the cursor on an empty line below the block, so pressing it again makes a second block,
// never one merged into the first.
test("block buttons pressed twice make two separate blocks", async ({ page }) => {
  await openApp(page, urls.write(), "welcome.md");
  await page.locator('[data-a="edit"]').click();
  await page.waitForFunction(() => { const e = document.querySelector("dialog[open] .CodeMirror"); return e && /tags:/.test(e.CodeMirror.getValue()); });
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.setValue("Intro line."); cm.setCursor({ line: 0, ch: 3 }); });
  const diagram = page.locator('dialog[open] .note-tools [data-palette="diagram"]');
  for (let i = 0; i < 2; i++) {
    if (!(await page.locator("dialog[open] .pal-diagram").first().isVisible())) await diagram.click();
    await page.locator("dialog[open] .pal-diagram").first().click();
  }
  // Even with the cursor put back inside the first diagram, a new block goes after it.
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.setCursor({ line: 3, ch: 0 }); });
  await page.locator("dialog[open] .pal-diagram").first().click();
  const r = await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; return { text: cm.getValue(), at: cm.getCursor(), line: cm.getLine(cm.getCursor().line) }; });
  const lines = r.text.split("\n");
  const opens = lines.filter(l => l.startsWith("```mermaid")).length, fences = lines.filter(l => l.startsWith("```")).length;
  expect(opens, r.text).toBe(3);
  expect(fences, "every block closed: " + r.text).toBe(6);
  expect(r.line, "cursor on an empty line").toBe("");
  expect(lines[r.at.line - 1], "right below a block").toBe("```");
  expect(lines[0], r.text).toBe("Intro line.");
  // Right after a table (its first cell selected to type over), a diagram goes below the whole table.
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.setValue("Intro."); cm.setCursor({ line: 0, ch: 6 }); });
  await page.locator('dialog[open] [data-mdd="table-open"]').click();
  await page.locator("dialog[open] .tg-cell").nth(9).click();
  if (!(await page.locator("dialog[open] .pal-diagram").first().isVisible())) await page.locator('dialog[open] .note-tools [data-palette="diagram"]').click();
  await page.locator("dialog[open] .pal-diagram").first().click();
  const t = await page.evaluate(() => document.querySelector("dialog[open] .CodeMirror").CodeMirror.getValue().split("\n"));
  const rows = t.map((l, i) => l.startsWith("|") ? i : -1).filter(i => i >= 0);
  expect(rows.length, t.join("\n")).toBeGreaterThan(2);
  expect(rows[rows.length - 1] - rows[0], "table rows stay together: " + t.join("\n")).toBe(rows.length - 1);
  expect(t.findIndex(l => l.startsWith("```mermaid")), t.join("\n")).toBeGreaterThan(rows[rows.length - 1]);
  // A word selected inside a list (as the To do item leaves it) is not replaced, and the list stays whole.
  await page.evaluate(() => { const cm = document.querySelector("dialog[open] .CodeMirror").CodeMirror; cm.setValue("- [ ] To do\n- [x] Done\n\nAfter."); cm.setSelection({ line: 0, ch: 6 }, { line: 0, ch: 11 }); });
  await page.locator("dialog[open] .pal-diagram").first().click();
  const u = await page.evaluate(() => document.querySelector("dialog[open] .CodeMirror").CodeMirror.getValue().split("\n"));
  expect(u.slice(0, 3), u.join("\n")).toEqual(["- [ ] To do", "- [x] Done", ""]);
  expect(u[3], u.join("\n")).toMatch(/^```mermaid/);
});

// Esc closes the layer on top: the table grid, then the palette, and only then the editor.
test("Esc closes the table grid and the palette before the editor", async ({ page }) => {
  await openApp(page, urls.write(), "welcome.md");
  await page.locator('[data-a="edit"]').click();
  const editor = page.locator("dialog.note-editor[open]");
  await page.locator('dialog[open] [data-mdd="table-open"], dialog[open] .note-tools button:has-text("Table")').first().click();
  const grid = page.locator('dialog[open] [data-mdd="table-grid"]');
  await expect(grid).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(grid).toBeHidden();
  await expect(editor).toBeVisible();
  await page.locator('dialog[open] .note-tools [data-palette="diagram"]').click();
  const pal = page.locator('dialog[open] [data-mdd="palette"]');
  await expect(pal).toBeVisible();
  await page.locator("dialog[open] .CodeMirror").click();
  await page.keyboard.press("Escape");
  await expect(pal).toBeHidden();
  await expect(editor).toBeVisible();
  await page.locator('dialog[open] [data-mdd="table-open"]').focus();
  await page.keyboard.press("Escape");
  await expect(editor).toBeHidden();
});

// Where no note is open, the demo shows what the editor does; it hides when it cannot load (offline).
test("the empty view shows the demo, and drops it when it cannot load", async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@v*/docs/media/demo.gif", r => r.fulfill({ contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64") }));
  await page.goto(urls.main() + "#");
  await expect(page.locator(".mdd-empty .mdd-demo img")).toHaveAttribute("src", /@v\d+\.\d+\.\d+\/docs\/media\/demo\.gif$/);
  await page.unroute("**/demo.gif");
  await page.route("https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@v*/docs/media/demo.gif", r => r.fulfill({ status: 404, body: "" }));
  await page.reload();
  await expect(page.locator(".mdd-empty")).toBeVisible();
  await expect(page.locator(".mdd-demo")).toHaveCount(0);
});

// The start screen of the browser-only page (what a visitor of the site sees first) shows it too.
test("the start screen shows the demo beside the choices", async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/gh/msorkhpar/mark-draw-down@v*/docs/media/demo.gif", r => r.fulfill({ contentType: "image/gif", body: Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64") }));
  await page.goto(urls.static() + "/");
  await expect(page.locator(".mdd-start > .mdd-demo img")).toHaveAttribute("src", /@v\d+\.\d+\.\d+\/docs\/media\/demo\.gif$/);
  await expect(page.getByRole("button", { name: /Keep notes in this browser/ })).toBeVisible();
});
