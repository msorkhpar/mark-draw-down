// 9 and 10: the .mdd.html export opened from disk, the browser-only build, and an export -> import round trip.
// An exported file loads the app from a CDN tag that is not published yet, so the tests point it at the static
// server's /dist/ (which, like the CDN, allows cross-origin font loads).
const { test, expect, urls, work, uid, rows, row, A, noteBody, editor, ik, openApp, openEditor, typeAtEnd, expectPicturesLoaded,
  exportVia, fromMenu, localAssets, path, fs } = require("../fixtures");

const TITLES = ["Bayes' theorem", "Binary search", "Caching strategies", "Circuit breaker", "Launch plan", "Sourdough, the simple way", "Welcome to MarkDrawDown"];
const fileUrl = f => "file://" + f;
async function download(page, click) {
  const d = page.waitForEvent("download");
  await click();
  const dl = await d;
  const out = path.join(work(), "dl-" + uid() + "-" + dl.suggestedFilename());
  await dl.saveAs(out);
  return { file: out, name: dl.suggestedFilename(), html: fs.readFileSync(out, "utf8") };
}
async function exportFromMenu(page) {
  const d = await exportVia(page, fromMenu(page), "all", "html");
  return { ...d, html: d.data.toString("utf8") };
}
// Accepts the next alert and returns its text.
async function alertAfter(page, action) {
  const d = page.waitForEvent("dialog");
  await action();
  const dlg = await d;
  const text = dlg.message();
  await dlg.accept();
  return text;
}
async function importFiles(page, files) {
  return alertAfter(page, async () => {
    const chooser = page.waitForEvent("filechooser");
    await A(page, "more").click();
    await A(page, "import").click();
    await (await chooser).setFiles(files);
  });
}
async function keepInBrowser(page) {
  await page.goto(urls.static() + "/");
  await page.getByRole("button", { name: /Keep notes in this browser/ }).click();
  await expect(A(page, "q")).toBeVisible();
}
// The server's export, edited inside the opened file, then downloaded again.
async function exportAndEdit(page, mark) {
  await openApp(page, urls.main());
  const exp = await exportFromMenu(page);
  expect(exp.name).toMatch(/\.mdd\.html$/);
  for (const t of TITLES) expect(exp.html).toContain(t);
  const local = path.join(work(), "local-" + uid() + ".mdd.html");
  fs.writeFileSync(local, localAssets(exp.html, urls.static()));
  await page.goto(fileUrl(local));
  await expect(rows(page)).toHaveCount(7);
  await row(page, "Binary search").click();
  await expect(noteBody(page).locator("h1")).toHaveText("Binary search");
  await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);
  await openEditor(page);
  await typeAtEnd(page, mark);
  await ik(page, "save").click();
  await expect(ik(page, "status")).toHaveText(/^Saved \d/);
  await ik(page, "close").click();
  await expect(editor(page)).toBeHidden();
  await expect(noteBody(page)).toContainText(mark);
  await expect(A(page, "download")).toBeVisible();
  return download(page, () => A(page, "download").click());
}

test.describe("export", () => {
  test("⋯ → Export downloads a .mdd.html that works from file://: reader, pictures, Edit, Download with your edits", async ({ page }) => {
    const mark = "EXPORT-EDIT-" + uid();
    const again = await exportAndEdit(page, mark);
    expect(again.name).toMatch(/\.mdd\.html$/);
    expect(again.html).toContain(mark);
    // Reopened, the edit is there and the pictures still show.
    await page.goto(fileUrl(again.file));
    await expect(rows(page)).toHaveCount(7);
    await row(page, "Binary search").click();
    await expect(noteBody(page)).toContainText(mark);
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);
    await expect(A(page, "download")).toBeHidden();
  });

  test("round trip: server export, edited, imported into a browser library, imported again, exported again", async ({ page }) => {
    test.setTimeout(120000);
    const mark = "ROUNDTRIP-EDIT-" + uid();
    const edited = await exportAndEdit(page, mark);

    await keepInBrowser(page);
    await expect(rows(page)).toHaveCount(0);
    const first = await importFiles(page, edited.file);
    expect(first).toMatch(/^Imported 7 notes, 3 pictures\.$/);
    await expect(rows(page)).toHaveCount(7);
    for (const t of TITLES) await expect(row(page, t)).toHaveCount(1);
    await row(page, "Binary search").click();
    await expect(noteBody(page)).toContainText(mark);
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);

    const second = await importFiles(page, edited.file);
    expect(second).toMatch(/^Imported 0 notes, 0 pictures; 10 skipped/);
    await expect(rows(page)).toHaveCount(7);

    const loose = "Loose " + uid();
    const third = await importFiles(page, { name: "loose-note.md", mimeType: "text/markdown", buffer: Buffer.from("# " + loose + "\n\nA loose file.\n") });
    expect(third).toMatch(/^Imported 1 note, 0 pictures\.$/);
    await expect(rows(page)).toHaveCount(8);
    await expect(row(page, loose)).toHaveCount(1);

    await page.reload();
    await page.getByRole("button", { name: /Keep notes in this browser/ }).click();
    await expect(rows(page)).toHaveCount(8);
    await row(page, "Binary search").click();
    await expect(noteBody(page)).toContainText(mark);
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);

    const out = await exportFromMenu(page);
    expect(out.name).toMatch(/\.mdd\.html$/);
    for (const t of [...TITLES, loose]) expect(out.html).toContain(t);
    expect(out.html).toContain(mark);
    const local = path.join(work(), "browser-export-" + uid() + ".mdd.html");
    fs.writeFileSync(local, localAssets(out.html, urls.static()));
    await page.goto(fileUrl(local));
    await expect(rows(page)).toHaveCount(8);
    await row(page, "Binary search").click();
    await expect(noteBody(page)).toContainText(mark);
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 3);
  });
});

test.describe("browser-only mode", () => {
  test("the start screen; \"Keep in this browser\" keeps a new note across a reload", async ({ page }) => {
    await page.goto(urls.static() + "/");
    await expect(page.getByRole("heading", { name: "MarkDrawDown" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Open a folder/ })).toBeVisible();
    await page.getByRole("button", { name: /Keep notes in this browser/ }).click();
    await expect(page.locator("[data-notes]")).toContainText("No notes here yet.");
    await expect(page.getByTitle("Where these notes are")).toHaveText("This browser");
    const title = "Browser note " + uid();
    await A(page, "new").click();
    const form = page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: "New note" }) });
    await form.getByLabel("Title").fill(title);
    await form.getByRole("button", { name: "Create" }).click();
    await expect(editor(page)).toBeVisible();
    await typeAtEnd(page, "Kept in IndexedDB.");
    await expect(ik(page, "status")).toHaveText(/^Saved \d/, { timeout: 10000 });
    await ik(page, "close").click();
    await expect(row(page, title)).toHaveCount(1);
    await page.reload();
    await page.getByRole("button", { name: /Keep notes in this browser/ }).click();
    await expect(rows(page)).toHaveCount(1);
    await row(page, title).click();
    await expect(noteBody(page)).toContainText("Kept in IndexedDB.");
    // Search runs in the page here.
    await A(page, "q").fill("indexeddb");
    await expect(rows(page)).toHaveCount(1);
  });
});
