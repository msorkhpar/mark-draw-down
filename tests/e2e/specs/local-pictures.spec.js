// Pictures in the browser-only page (as GitHub Pages serves it), where there is no server to fetch /pictures/… from:
// the picture lives in the notes' own storage (IndexedDB, or the folder the user picked) and every place that shows
// it (the editor's preview, the reader, after a reload) must show it from there.
const { test, expect, urls, A, noteBody, editor, ik, makePng, expectPicturesLoaded } = require("../fixtures");

const preview = page => editor(page).locator(".note-preview");
const cmText = page => page.evaluate(() => document.querySelector("dialog[open] .CodeMirror").CodeMirror.getValue());

async function newNote(page, title) {
  await A(page, "new").click();
  await page.locator("dialog[open] input").first().fill(title);
  await page.keyboard.press("Enter");
  await expect(editor(page)).toBeVisible();
}
async function uploadPicture(page, name) {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), ik(page, "picture").click()]);
  await chooser.setFiles({ name, mimeType: "image/png", buffer: makePng(40, 24) });
  await expect.poll(() => cmText(page)).toMatch(/!\[[^\]]*\]\(\/pictures\/[^)]+\.png\)/);
}
async function pastePicture(page) {
  await page.evaluate(async png => {
    const cm = document.querySelector("dialog[open] .CodeMirror");
    const dt = new DataTransfer();
    dt.items.add(new File([Uint8Array.from(atob(png), c => c.charCodeAt(0))], "pasted.png", { type: "image/png" }));
    cm.querySelector("textarea").dispatchEvent(new ClipboardEvent("paste", { clipboardData: dt, bubbles: true, cancelable: true }));
  }, makePng(30, 20, [20, 120, 220]).toString("base64"));
  await expect.poll(async () => ((await cmText(page)).match(/\/pictures\//g) || []).length).toBeGreaterThanOrEqual(2);
}

/** Upload and paste, see them in the preview and the reader, then again after a reload. */
async function pictureRoundTrip(page, open) {
  await open();
  await newNote(page, "Pictures here");
  await uploadPicture(page, "chosen.png");
  await expectPicturesLoaded(preview(page), 1);
  await pastePicture(page);
  await expectPicturesLoaded(preview(page), 2);
  await page.keyboard.press("Control+s");
  await expect(ik(page, "status")).toContainText("Saved");
  await page.locator('dialog.note-editor[open] button:has-text("Close")').click();
  await expectPicturesLoaded(noteBody(page), 2);
  await page.reload();
  await open(true);
  await page.locator("[data-notes] > li", { hasText: "Pictures here" }).click();
  await expectPicturesLoaded(noteBody(page), 2);
  await A(page, "edit").click();
  await expectPicturesLoaded(preview(page), 2);
}

test("pictures in this browser: upload, paste, preview, reader, after a reload", async ({ page }) => {
  await pictureRoundTrip(page, async () => {
    await page.goto(urls.static() + "/");
    await page.getByRole("button", { name: /Keep notes in this browser/ }).click();
    await expect(A(page, "q")).toBeVisible();
  });
});

test("pictures in a folder: written as files next to the notes, shown from there", async ({ page }) => {
  // The browser's private file system stands in for a folder the user picks.
  await page.addInitScript(() => {
    window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle("picked", { create: true });
  });
  await pictureRoundTrip(page, async again => {
    if (!again) await page.goto(urls.static() + "/");
    await page.getByRole("button", { name: /Open a folder/ }).click();
    await expect(A(page, "q")).toBeVisible();
  });
  const files = await page.evaluate(async () => {
    const out = [];
    async function walk(dir, at) { for await (const [name, h] of dir.entries()) { if (h.kind === "directory") await walk(h, at + name + "/"); else out.push(at + name); } }
    await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle("picked"), "");
    return out.sort();
  });
  expect(files.filter(f => f.startsWith("pictures/pictures-here/")).length, files.join("\n")).toBe(2);
  expect(files).toContain("pictures-here.md");
});
