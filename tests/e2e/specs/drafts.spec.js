// 7: drafts proposed by an assistant (PROTOCOL.md, "Drafts"), written into the notes folder. On E2E_WRITE.
const { test, expect, urls, notesDir, uid, A, noteBody, editor, ik, openApp, editorText, writeFile, read, until, path, fs } = require("../fixtures");

const disk = rel => path.join(notesDir.write(), rel);
const pad = n => String(n).padStart(2, "0");
function draftId() {
  const d = new Date();
  return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + "Z-" + Math.floor(Math.random() * 65536).toString(16).padStart(4, "0");
}
function setup() {
  const id = uid();
  const rel = "e2e/draft-" + id + ".md";
  writeFile(disk(rel), "# Draft target " + id + "\n\nOriginal text " + id + ".\n");
  return { id, rel };
}
function writeDraft(n) {
  const did = draftId();
  const file = disk(".mdd/drafts/" + n.rel.replace(/\.md$/, "") + "/" + did + ".md");
  writeFile(file, "<!-- draft: by=e2e-bot | base=0 | request=Make it better -->\n# Draft target " + n.id + "\n\nDRAFTED BODY " + n.id + ".\n");
  return file;
}
const banner = page => page.locator("[data-drafts]");

test.describe("drafts", () => {
  test("a draft written while the note is open shows its banner live (SSE)", async ({ page }) => {
    const n = setup();
    await openApp(page, urls.write(), n.rel);
    await expect(noteBody(page)).toContainText("Original text");
    await expect(banner(page)).toBeHidden();
    writeDraft(n);
    await expect(banner(page), "the banner appears without a reload").toBeVisible({ timeout: 10000 });
    await expect(banner(page)).toContainText("A draft is waiting from e2e-bot");
    await expect(banner(page)).toContainText("Make it better");
  });

  test("\"Use as the note\" puts the draft in the editor (Ctrl+Z takes it back) and removes the draft file", async ({ page }) => {
    const n = setup();
    const file = writeDraft(n);
    await openApp(page, urls.write(), n.rel);
    await expect(banner(page)).toContainText("A draft is waiting from e2e-bot");
    await expect(page.getByRole("button", { name: /Drafts waiting/ })).toBeVisible();
    await banner(page).getByRole("button", { name: "View" }).click();
    const view = page.getByRole("dialog").filter({ hasText: "Draft from e2e-bot" });
    await expect(view).toContainText("DRAFTED BODY " + n.id);
    await view.getByRole("button", { name: "Close" }).click();
    await expect(view).toBeHidden();
    await banner(page).getByRole("button", { name: "Use as the note" }).click();
    await expect(editor(page)).toBeVisible();
    await expect.poll(() => editorText(page)).toContain("DRAFTED BODY " + n.id);
    await expect(ik(page, "status")).toHaveText(/The draft is in the editor/);
    await until(() => !fs.existsSync(file), "the draft file is removed");
    await editor(page).locator(".CodeMirror").click();
    await page.keyboard.press("Control+z");
    await expect.poll(() => editorText(page)).toContain("Original text " + n.id);
    await page.keyboard.press("Control+y");
    await expect.poll(() => editorText(page)).toContain("DRAFTED BODY " + n.id);
    await until(() => (read(disk(n.rel)) || "").includes("DRAFTED BODY " + n.id), "autosave writes the draft into the note");
  });

  test("\"Drop\" deletes the draft and leaves the note alone", async ({ page }) => {
    const n = setup();
    const file = writeDraft(n);
    await openApp(page, urls.write(), n.rel);
    await banner(page).getByRole("button", { name: "Drop" }).click();
    await expect(banner(page)).toBeHidden();
    await until(() => !fs.existsSync(file), "the draft file is deleted");
    expect(read(disk(n.rel))).toContain("Original text " + n.id);
  });
});
