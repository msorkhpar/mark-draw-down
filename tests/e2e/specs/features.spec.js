// Features the TypeScript refactor added: title and tags from the reader, the sidebar tag menu, themes, the Export
// dialog with zips. (mDNS stays test.fixme, see the end.)
const { test, expect, urls, notesDir, work, uid, rows, row, tagFilters, exportVia, A, noteBody, openApp, writeFile, read, until,
  expectPicturesLoaded, makePng, toastAfter, path, fs } = require("../fixtures");

const disk = rel => path.join(notesDir.write(), rel);
function ownNote(kind, tags) {
  const id = uid();
  const rel = "e2e/" + kind + "-" + id + ".md";
  writeFile(disk(rel), (tags ? "<!-- tags: " + tags.join(", ") + " -->\n" : "") + "# " + kind + " " + id + "\n\nBody.\n");
  return { id, rel, title: kind + " " + id };
}
const noteTags = page => page.locator("[data-note-tags]");
const formDialog = (page, heading) => page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: heading }) });

// ---- Title and tags, edited from the reader ----
test.describe("title and tags", () => {
  test("the dialog: Enter adds a tag chip; saving rewrites the note: and tags: lines", async ({ page }) => {
    const n = ownNote("titled", ["first"]);
    await openApp(page, urls.write(), n.rel);
    await A(page, "meta").click();
    const dlg = formDialog(page, "Title and tags");
    await expect(dlg).toBeVisible();
    await dlg.getByLabel("Title", { exact: true }).fill("Renamed " + n.id);
    const tagInput = dlg.getByLabel("Add a tag", { exact: true });
    await tagInput.fill("Second Tag");
    await tagInput.press("Enter");
    await expect(dlg.getByText("#second-tag")).toBeVisible();
    await expect(dlg).toBeVisible();   // Enter in the chip input adds, it does not send the form
    await dlg.getByRole("button", { name: "Save" }).click();
    await expect(dlg).toBeHidden();
    await until(() => {
      const t = read(disk(n.rel)) || "";
      return t.startsWith("<!-- note: " + n.rel.replace(/\.md$/, "") + " | Renamed " + n.id + " | ") && t.includes("<!-- tags: first, second-tag -->");
    }, "the header and tags lines are rewritten");
    expect(read(disk(n.rel))).toContain("Body.");
    await expect(row(page, "Renamed " + n.id)).toContainText("#second-tag");
    await expect(page.locator("[data-title]")).toHaveText("Renamed " + n.id);
    await expect(noteTags(page)).toContainText("#second-tag");
  });

  test("in the reader: × removes a tag, \"+ tag\" adds one", async ({ page }) => {
    const n = ownNote("chips", ["alpha", "beta"]);
    await openApp(page, urls.write(), n.rel);
    await noteTags(page).locator('[data-a="remove-tag"][title="Remove alpha"]').click();
    await until(() => (read(disk(n.rel)) || "").includes("<!-- tags: beta -->"), "alpha is gone");
    await expect(noteTags(page)).not.toContainText("#alpha");
    await noteTags(page).locator('[data-a="add-tag"]').click();
    const input = noteTags(page).getByLabel("Add a tag", { exact: true });
    await input.fill("gamma");
    await input.press("Enter");
    // Enter on the empty input commits (if the first Enter did not already: the input is gone then).
    if (await input.count()) await input.press("Enter", { timeout: 3000 }).catch(() => {});
    await until(() => (read(disk(n.rel)) || "").includes("<!-- tags: beta, gamma -->"), "gamma is added");
    await expect(noteTags(page)).toContainText("#gamma");
  });
});

// ---- Tags in the sidebar ----
test.describe("tag menu", () => {
  const menuOf = (page, tag) => page.locator('[data-tags] [data-a="tag-menu"][title="Rename or remove #' + tag + '"]');

  test("Rename a tag across notes", async ({ page }) => {
    const tag = "tagx" + uid().replace(/-/g, "");
    const a = ownNote("tag-a", [tag, "keep"]), b = ownNote("tag-b", [tag]);
    await openApp(page, urls.write());
    await expect(menuOf(page, tag)).toBeVisible({ timeout: 10000 });
    await menuOf(page, tag).click();
    await page.locator('[data-a="tag-rename"]').click();
    const dlg = formDialog(page, "Rename #" + tag);
    await dlg.getByLabel("New name").fill(tag + "-renamed");
    await expect(dlg).toContainText("becomes #" + tag + "-renamed on 2 notes");
    await dlg.getByRole("button", { name: "Rename" }).click();
    await until(() => (read(disk(a.rel)) || "").includes("<!-- tags: " + tag + "-renamed, keep -->") && (read(disk(b.rel)) || "").includes("<!-- tags: " + tag + "-renamed -->"), "both notes have the new tag");
    await expect(tagFilters(page).filter({ hasText: new RegExp("^#" + tag + "-renamed$") })).toHaveCount(1);
    await expect(tagFilters(page).filter({ hasText: new RegExp("^#" + tag + "$") })).toHaveCount(0);
  });

  test("Remove a tag from every note (after a confirm)", async ({ page }) => {
    const tag = "tagy" + uid().replace(/-/g, "");
    const a = ownNote("untag-a", [tag, "keep"]), b = ownNote("untag-b", [tag]);
    await openApp(page, urls.write());
    await expect(menuOf(page, tag)).toBeVisible({ timeout: 10000 });
    await menuOf(page, tag).click();
    await page.locator('[data-a="tag-remove"]').click();
    const ask = page.locator(".mdd-toast.ask");
    await expect(ask).toContainText("#" + tag);
    await ask.getByRole("button", { name: "Take it off" }).click();
    await until(() => ![a, b].some(n => (read(disk(n.rel)) || "").includes(tag)), "the tag is gone from both");
    expect(read(disk(a.rel))).toContain("<!-- tags: keep -->");
    expect(read(disk(b.rel))).toContain("# untag-b");
    await expect(menuOf(page, tag)).toHaveCount(0);
  });

  test("a read-only server has no tag menus or tag editing", async ({ page }) => {
    await openApp(page, urls.ro(), "systems/circuit-breaker.md");
    await expect(tagFilters(page).first()).toBeVisible();
    await expect(page.locator('[data-a="tag-menu"]')).toHaveCount(0);
    await expect(page.locator('[data-a="remove-tag"], [data-a="add-tag"]')).toHaveCount(0);
    await expect(A(page, "meta")).toBeHidden();
  });
});

// ---- Themes ----
test.describe("theme", () => {
  const html = page => page.locator("html");
  test("the switch sets data-mdd-theme (and data-mdd-scheme) on <html>, remembered across reloads", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await openApp(page, urls.main(), "math/bayes-theorem.md");
    await expect(html(page)).toHaveAttribute("data-mdd-theme", "system");
    await expect(html(page)).toHaveAttribute("data-mdd-scheme", "dark");
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const dark = await bg();
    await A(page, "theme-light").click();
    await expect(html(page)).toHaveAttribute("data-mdd-theme", "light");
    await expect(html(page)).toHaveAttribute("data-mdd-scheme", "light");
    await expect(A(page, "theme-light")).toHaveAttribute("aria-pressed", "true");
    await expect.poll(bg).not.toBe(dark);
    const light = await bg();
    await page.reload();
    await expect(html(page)).toHaveAttribute("data-mdd-theme", "light");
    expect(await bg()).toBe(light);
    // Diagrams are drawn again for the theme.
    await expect(noteBody(page).locator(".mermaid-diagram svg")).toBeVisible();
    await A(page, "theme-dark").click();
    await expect(html(page)).toHaveAttribute("data-mdd-scheme", "dark");
    await expect.poll(bg).toBe(dark);
    // "system" follows the system's choice.
    await A(page, "theme-system").click();
    await page.emulateMedia({ colorScheme: "light" });
    await expect(html(page)).toHaveAttribute("data-mdd-theme", "system");
    await expect(html(page)).toHaveAttribute("data-mdd-scheme", "light");
    await page.reload();
    await expect(html(page)).toHaveAttribute("data-mdd-theme", "system");
    await expect(html(page)).toHaveAttribute("data-mdd-scheme", "light");
  });

  test("MarkDrawDown.setTheme / MarkDrawDown.theme()", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await openApp(page, urls.main());
    for (const t of ["light", "dark", "system"]) {
      await page.evaluate(t => window.MarkDrawDown.setTheme(t), t);
      expect(await page.evaluate(() => window.MarkDrawDown.theme())).toBe(t);
      await expect(page.locator("html")).toHaveAttribute("data-mdd-theme", t);
    }
    const ground = t => page.evaluate(t => { window.MarkDrawDown.setTheme(t); return getComputedStyle(document.documentElement).getPropertyValue("--mdd-ground").trim(); }, t);
    expect(await ground("light")).not.toBe(await ground("dark"));
    expect(await page.evaluate(() => { try { window.MarkDrawDown.setTheme("purple"); return "no error"; } catch (e) { return "refused"; } })).toBe("refused");
  });
});

// ---- The Export dialog: what (this note / this group / all), as (.mdd.html / .zip) ----
// A small zip reader (stored or deflated entries), so the suite needs no extra package.
function unzip(buf) {
  const zlib = require("zlib");
  const files = {};
  let eocd = buf.length - 22;
  while (eocd >= 0 && buf.readUInt32LE(eocd) !== 0x06054b50) eocd--;
  if (eocd < 0) throw new Error("not a zip");
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = buf.readUInt16LE(eocd + 10); n > 0; n--) {
    const method = buf.readUInt16LE(p + 10), size = buf.readUInt32LE(p + 20), nameLen = buf.readUInt16LE(p + 28);
    const extra = buf.readUInt16LE(p + 30), comment = buf.readUInt16LE(p + 32), local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    if (!name.endsWith("/")) files[name] = method === 8 ? zlib.inflateRawSync(data) : data;
    p += 46 + nameLen + extra + comment;
  }
  return files;
}
const readerExport = page => () => A(page, "export-note").click();

test.describe("export dialog and zip", () => {
  test("the dialog offers this note / this group / all, as a page or a zip", async ({ page }) => {
    await openApp(page, urls.main());
    await A(page, "more").click();
    await expect(A(page, "export")).toHaveText("⬇ Export…");
    await A(page, "export").click();
    const dlg = page.getByRole("dialog").filter({ has: page.locator('[data-a="export-go"]') });
    // No note open, no group picked: only "All notes".
    await expect(dlg.locator('[data-a="export-note"]')).toBeDisabled();
    await expect(dlg.locator('[data-a="export-group"]')).toBeDisabled();
    await expect(dlg.locator('[data-a="export-all"]')).toBeChecked();
    await expect(dlg.locator('[data-a="export-html"]')).toBeChecked();
    await dlg.getByRole("button", { name: "Cancel" }).click();
    await expect(dlg).toBeHidden();
    await row(page, "Circuit breaker").click();
    await A(page, "export-note").click();
    await expect(dlg.locator('[data-a="export-note"]')).toBeChecked();
    await expect(dlg.locator('[data-a="export-group"]')).toBeEnabled();
    await expect(dlg).toContainText("systems/ and its subgroups");
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
  });

  test("\"This note\" as a page: one note, its pictures inside", async ({ page }) => {
    await openApp(page, urls.main(), "algorithms/binary-search.md");
    const d = await exportVia(page, readerExport(page), "note", "html");
    expect(d.name).toBe("binary-search.mdd.html");
    const html = d.data.toString("utf8");
    expect(html.match(/<script type="text\/markdown" data-path="[^"]+">/g)).toEqual(['<script type="text/markdown" data-path="algorithms/binary-search.md">']);
    expect(html).toContain("pictures/algorithms/binary-search/steps-3.png");
  });

  test("zip of \"This note\": the note and only its pictures", async ({ page }) => {
    await openApp(page, urls.main(), "algorithms/binary-search.md");
    const d = await exportVia(page, readerExport(page), "note", "zip");
    expect(d.name).toMatch(/^binary-search-\d{4}-\d{2}-\d{2}\.zip$/);
    const files = unzip(d.data);
    expect(Object.keys(files).sort()).toEqual(["algorithms/binary-search.md", ...[1, 2, 3].map(i => "pictures/algorithms/binary-search/steps-" + i + ".png")]);
    const orig = path.join(process.env.E2E_REPO, "examples/notes/pictures/algorithms/binary-search/steps-1.png");
    expect(files["pictures/algorithms/binary-search/steps-1.png"].equals(fs.readFileSync(orig))).toBe(true);
    expect(files["algorithms/binary-search.md"].toString()).toContain("# Binary search");
  });

  test("zip of a group: its notes, subgroups and pictures, no drafts (dialog and /export?format=zip)", async ({ page, request }) => {
    const id = uid(), g = "zipgroup-" + id + "/";
    writeFile(disk(g + "top.md"), "# Top " + id + "\n\n![p](/pictures/" + g + "top/p.png)\n");
    writeFile(disk(g + "sub/inner.md"), "# Inner " + id + "\n");
    writeFile(disk("pictures/" + g + "top/p.png"), makePng());
    writeFile(disk(".mdd/drafts/" + g + "top/20260101T000000Z-abcd.md"), "<!-- draft: by=x | base=0 | request=y -->\n# D\n");
    await openApp(page, urls.write());
    await page.locator("[data-tree]").getByRole("button", { name: new RegExp("^zipgroup-" + id) }).click({ timeout: 10000 });
    await expect(rows(page)).toHaveCount(2);
    const want = [g + "sub/inner.md", g + "top.md", "pictures/" + g + "top/p.png"].sort();
    const d = await exportVia(page, async () => { await A(page, "more").click(); await A(page, "export").click(); }, "group", "zip");
    expect(d.name).toMatch(new RegExp("^zipgroup-" + id + "-\\d{4}-\\d{2}-\\d{2}\\.zip$"));
    // (.mdd/pins.json comes along when there are pins: other tests pin notes on this server.)
    const names = z => Object.keys(unzip(z)).filter(n => n !== ".mdd/pins.json").sort();
    expect(names(d.data)).toEqual(want);
    const res = await request.get(urls.write() + "/export?format=zip&group=" + encodeURIComponent(g));
    expect(res.ok()).toBe(true);
    expect(names(await res.body())).toEqual(want);
    const one = await request.get(urls.write() + "/export?format=zip&path=" + encodeURIComponent(g + "top.md"));
    expect(names(await one.body())).toEqual([g + "top.md", "pictures/" + g + "top/p.png"].sort());
  });

  test("a zip imported into a fresh browser library restores notes and pictures; importing again skips everything", async ({ page, request }) => {
    const res = await request.get(urls.main() + "/export?format=zip");
    expect(res.ok()).toBe(true);
    const zip = path.join(work(), "all-" + uid() + ".zip");
    fs.writeFileSync(zip, await res.body());
    await page.goto(urls.static() + "/");
    await page.getByRole("button", { name: /Keep notes in this browser/ }).click();
    await expect(A(page, "q")).toBeVisible();
    const importZip = async () => {
      return toastAfter(page, async () => {
        const chooser = page.waitForEvent("filechooser");
        await A(page, "more").click();
        await A(page, "import").click();
        await (await chooser).setFiles(zip);
      });
    };
    expect(await importZip()).toBe("Imported 7 notes, 3 pictures.");
    await expect(rows(page)).toHaveCount(7);
    await row(page, "Binary search").click();
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);
    expect(await importZip()).toMatch(/^Imported 0 notes, 0 pictures; 10 skipped/);
    await expect(rows(page)).toHaveCount(7);
  });
});

// ---- mDNS ----
test.describe("mDNS", () => {
  // `markdrawdown mdns --name <name>` (and `serve --mdns <name>`) answer for <name>.local. Left as fixme on purpose: the suite
  // runs with --network host, so this would really announce a name on the home network (UDP 5353, shared with
  // avahi). Run it by hand (remove .fixme) on a machine where that is fine.
  test.fixme("markdrawdown mdns announces <name>.local", async () => {
    const { spawn } = require("child_process");
    const child = spawn(process.execPath, [path.join(process.env.E2E_REPO, "bin/markdrawdown.js"), "mdns", "--name", "markdrawdown-e2e"]);
    let out = "";
    child.stdout.on("data", d => { out += d; });
    child.stderr.on("data", d => { out += d; });
    try { await expect.poll(() => out, { timeout: 10000 }).toMatch(/markdrawdown-e2e\.local/); }
    finally { child.kill(); }
  });
});
