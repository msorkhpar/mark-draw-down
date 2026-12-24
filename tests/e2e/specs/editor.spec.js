// 4, 5, 6: the editor, new/move/pin/delete, pictures. On E2E_WRITE; every test works on notes of its own.
const { test, expect, urls, notesDir, uid, rows, row, A, reader, noteBody, editor, ik, openApp, editorText, openEditor, typeAtEnd,
  writeFile, read, until, makePng, expectPicturesLoaded, path, fs } = require("../fixtures");

const disk = rel => path.join(notesDir.write(), rel);
function ownNote(kind) {
  const id = uid();
  const rel = "e2e/" + kind + "-" + id + ".md";
  const title = kind + " " + id;
  writeFile(disk(rel), "<!-- tags: e2e -->\n# " + title + "\n\nStart text.\n");
  return { id, rel, title };
}
const status = page => ik(page, "status");

test.describe("editor", () => {
  test("open, type, autosave reaches saved and the file changes; Ctrl+Z; close", async ({ page }) => {
    const n = ownNote("editor");
    await openApp(page, urls.write(), n.rel);
    await openEditor(page);
    await expect(ik(page, "title")).toHaveText(n.title);
    await expect(ik(page, "path")).toHaveText(n.rel);
    expect(await editorText(page)).toContain("Start text.");
    await typeAtEnd(page, "Typed by the test " + n.id);
    await expect(status(page)).toHaveText(/Unsaved changes|Saving/);
    await expect(status(page)).toHaveText(/^Saved \d/, { timeout: 10000 });
    await until(() => (read(disk(n.rel)) || "").includes("Typed by the test " + n.id), "the file on disk has the typed text");
    // The live preview has it too.
    await expect(ik(page, "preview")).toContainText("Typed by the test " + n.id);
    // Ctrl+Z takes the typing back, and that is saved as well.
    await editor(page).locator(".CodeMirror").click();
    for (let i = 0; i < 5 && (await editorText(page)).includes("Typed by"); i++) await page.keyboard.press("Control+z");
    expect(await editorText(page)).not.toContain("Typed by");
    await until(() => !(read(disk(n.rel)) || "").includes("Typed by"), "the undo is saved");
    await typeAtEnd(page, "Final words " + n.id);
    await ik(page, "close").click();   // closing saves what is unsaved
    await expect(editor(page)).toBeHidden();
    await expect(noteBody(page)).toContainText("Final words " + n.id);
    await until(() => (read(disk(n.rel)) || "").includes("Final words " + n.id), "closing saved the text");
  });

  test("Ctrl+S saves at once", async ({ page }) => {
    const n = ownNote("ctrls");
    await openApp(page, urls.write(), n.rel);
    await openEditor(page);
    await typeAtEnd(page, "Saved with keys");
    await page.keyboard.press("Control+s");
    await expect(status(page)).toHaveText(/^Saved \d/, { timeout: 1500 });
    expect(read(disk(n.rel))).toContain("Saved with keys");
  });

  test("a conflict (the file changed on disk while open) is reported, not overwritten", async ({ page }) => {
    page.allowHttp(409, /\/notes\/e2e\//);
    const n = ownNote("conflict");
    await openApp(page, urls.write(), n.rel);
    await openEditor(page);
    await page.waitForTimeout(50);
    writeFile(disk(n.rel), "# " + n.title + "\n\nChanged on disk by another program.\n");
    await typeAtEnd(page, "Mine " + n.id);
    await ik(page, "save").click();
    await expect(ik(page, "conflict")).toBeVisible();
    await expect(ik(page, "conflict")).toContainText("Changed on disk by another program.");
    await expect(status(page)).toHaveText(/changed since you opened it/);
    expect(read(disk(n.rel))).not.toContain("Mine " + n.id);
    // Closing does not throw the user's text away either: the editor stays open.
    await ik(page, "close").click();
    await expect(editor(page)).toBeVisible();
    expect(read(disk(n.rel))).toContain("Changed on disk by another program.");
    // "Keep mine" writes it, knowingly.
    await ik(page, "conflict").getByRole("button", { name: /Keep mine/ }).click();
    await expect(ik(page, "conflict")).toBeHidden();
    await until(() => (read(disk(n.rel)) || "").includes("Mine " + n.id), "kept mine");
  });
});

test.describe("notes", () => {
  test("new note, move it to another group (the file moves), pin and unpin, delete", async ({ page }) => {
    const id = uid();
    const title = "E2E new " + id;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await openApp(page, urls.write());
    await A(page, "new").click();
    const form = page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: "New note" }) });
    await form.getByLabel("Title").fill(title);
    await form.getByLabel(/^Group/).fill("e2e-new");
    await expect(form).toContainText("Saved as e2e-new/" + slug + ".md");
    await form.getByRole("button", { name: "Create" }).click();
    await expect(editor(page)).toBeVisible();
    await expect(status(page)).toHaveText(/A new note/);
    const rel = "e2e-new/" + slug + ".md";
    expect(fs.existsSync(disk(rel)), "nothing is written before typing").toBe(false);
    await typeAtEnd(page, "Body of the new note.");
    await until(() => (read(disk(rel)) || "").includes("Body of the new note."), "the new note is on disk");
    expect(read(disk(rel))).toContain("# " + title);
    await ik(page, "close").click();
    await expect(editor(page)).toBeHidden();
    await expect(row(page, title)).toHaveCount(1);
    await expect(noteBody(page).locator("h1")).toHaveText(title);

    // Move to another group.
    await A(page, "move").click();
    const mv = page.getByRole("dialog").filter({ has: page.getByRole("heading", { name: "Move or rename" }) });
    await expect(mv.getByLabel("New path")).toHaveValue(rel);
    const moved = "e2e-moved/" + slug + ".md";
    await mv.getByLabel("New path").fill(moved);
    await mv.getByRole("button", { name: "Move" }).click();
    await until(() => fs.existsSync(disk(moved)) && !fs.existsSync(disk(rel)), "the file moved on disk");
    await expect(page.locator("[data-crumbs]")).toContainText("e2e-moved");
    await expect(page.locator("[data-tree]")).toContainText("e2e-moved");
    await expect(row(page, title)).toContainText("e2e-moved");

    // Pin, then unpin.
    const pins = () => JSON.parse(read(disk(".mdd/pins.json")) || '{"pins":[]}').pins;
    await A(page, "pin").click();
    await expect(row(page, title)).toContainText("📌");
    await expect(rows(page).first()).toContainText(title);
    await until(() => pins().includes(moved), "pins.json has the note");
    await page.getByRole("button", { name: /Pinned/ }).click();
    await expect(rows(page)).toHaveCount(1);
    await page.getByRole("button", { name: /^All notes/ }).click();
    await row(page, title).click();
    await A(page, "pin").click();
    await expect(row(page, title)).not.toContainText("📌");
    await until(() => !pins().includes(moved), "pins.json no longer has it");

    // Delete: asks once, on the button.
    await openEditor(page);
    await ik(page, "delete").click();
    await expect(ik(page, "delete")).toHaveText(/Click again/);
    expect(fs.existsSync(disk(moved))).toBe(true);
    await ik(page, "delete").click();
    await expect(editor(page)).toBeHidden();
    await until(() => !fs.existsSync(disk(moved)), "the file is deleted");
    await expect(row(page, title)).toHaveCount(0);
    await expect(page.locator("[data-empty]")).toBeVisible();
  });
});

test.describe("pictures", () => {
  test("upload through the picture button: in the note and on disk under pictures/<note path>/", async ({ page }) => {
    const n = ownNote("pic");
    await openApp(page, urls.write(), n.rel);
    await openEditor(page);
    const chooser = page.waitForEvent("filechooser");
    await ik(page, "picture").click();
    await (await chooser).setFiles({ name: "tiny-dot.png", mimeType: "image/png", buffer: makePng() });
    await expect(status(page)).toHaveText(/Added the picture/);
    const address = "/pictures/e2e/pic-" + n.id + "/tiny-dot.png";
    expect(await editorText(page)).toContain("](" + address + ")");
    expect(fs.existsSync(disk(address.slice(1))), "the picture is on disk").toBe(true);
    expect(fs.readFileSync(disk(address.slice(1))).equals(makePng())).toBe(true);
    await expectPicturesLoaded(ik(page, "preview"), 1);
    await ik(page, "save").click();
    await expect(status(page)).toHaveText(/^Saved \d/);
    await ik(page, "close").click();
    await expectPicturesLoaded(noteBody(page), 1);
  });

  test("the slideshow dialog uploads pictures; Escape or a dismissed picker never closes the editor", async ({ page }) => {
    const n = ownNote("slides");
    await openApp(page, urls.write(), n.rel);
    await openEditor(page);
    // A file picker dismissed inside the editor sends "cancel" up from its <input> (what Chrome does).
    await editor(page).locator('[data-mdd="picture"] + input[type="file"]').dispatchEvent("cancel", { bubbles: true });
    await page.waitForTimeout(300);
    await expect(editor(page)).toBeVisible();

    await ik(page, "slides").click();
    const dlg = page.getByRole("dialog", { name: "Slideshow" });
    await expect(dlg).toBeVisible();
    await dlg.locator('input[type="file"]').dispatchEvent("cancel", { bubbles: true });
    await page.waitForTimeout(300);
    await expect(dlg).toBeVisible();
    await expect(editor(page)).toBeVisible();
    // Escape closes the slideshow dialog only.
    await page.keyboard.press("Escape");
    await expect(dlg).toBeHidden();
    await page.waitForTimeout(300);
    await expect(editor(page)).toBeVisible();

    await ik(page, "slides").click();
    await expect(dlg).toBeVisible();
    await dlg.locator('input[type="file"]').setInputFiles([
      { name: "first.png", mimeType: "image/png", buffer: makePng(30, 20, [20, 160, 80]) },
      { name: "second.png", mimeType: "image/png", buffer: makePng(30, 20, [20, 60, 200]) },
    ]);
    await expect(dlg.getByRole("textbox", { name: /Caption of slide/ })).toHaveCount(2);
    await dlg.getByRole("textbox", { name: "Caption of slide 2" }).fill("Second step");
    await dlg.getByRole("textbox", { name: /Name of the slideshow/ }).fill("steps");
    await dlg.getByRole("button", { name: "Put in the note" }).click();
    await expect(dlg).toBeHidden();
    await expect(editor(page)).toBeVisible();
    await expect(status(page)).toHaveText(/Slideshow saved/);
    const dir = "pictures/e2e/slides-" + n.id + "/";
    const text = await editorText(page);
    expect(text).toContain("```slides");
    expect(text).toContain("](/" + dir + "steps-1.png)");
    expect(text).toContain("![Second step](/" + dir + "steps-2.png)");
    expect(fs.existsSync(disk(dir + "steps-1.png")) && fs.existsSync(disk(dir + "steps-2.png"))).toBe(true);
    await ik(page, "save").click();
    await expect(status(page)).toHaveText(/^Saved \d/);
    await ik(page, "close").click();
    await expectPicturesLoaded(noteBody(page).locator(".slideshow"), 2);
  });
});
