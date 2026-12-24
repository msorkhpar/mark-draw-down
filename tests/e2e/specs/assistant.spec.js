// 8: the opt-in chat. E2E_MAIN has no MDD_ASSISTANT; E2E_WRITE runs fake-assistant.js, which streams a fixed note.
const { test, expect, urls, notesDir, uid, editor, ik, openApp, openEditor, editorText, writeFile, read, until, path } = require("../fixtures");

const askButton = page => editor(page).getByRole("button", { name: "✨ Ask" });

test.describe("assistant chat", () => {
  test("no Ask button without MDD_ASSISTANT", async ({ page }) => {
    const answered = page.waitForResponse(r => r.url().endsWith("/ask"));
    await openApp(page, urls.main(), "welcome.md");
    await openEditor(page);
    expect(await (await answered).json()).toEqual({ available: false });
    await expect(askButton(page)).toBeHidden();
    await expect(page.getByRole("complementary", { name: "Ask" })).toBeHidden();
    await ik(page, "close").click();
  });

  test("with it: the draft fills in while it streams, then \"Use as the note\" puts it in the editor", async ({ page }) => {
    const id = uid();
    const rel = "e2e/ask-" + id + ".md";
    const file = path.join(notesDir.write(), rel);
    writeFile(file, "# Ask " + id + "\n\nBefore the assistant.\n");
    await openApp(page, urls.write(), rel);
    await openEditor(page);
    await expect(askButton(page)).toBeVisible();
    await askButton(page).click();
    const panel = page.getByRole("complementary", { name: "Ask" });
    await expect(panel).toBeVisible();
    await panel.getByRole("textbox").fill("Write a short note");
    await panel.getByRole("button", { name: "Send" }).click();
    await expect(panel.locator(".ask-msg.me")).toContainText("Write a short note");

    // Watch the draft while it is written: it must grow on screen before the answer is done.
    const done = panel.locator(".ask-msg.assistant:not(.ask-live)");
    const seen = [];
    const t0 = Date.now();
    // One read of the DOM per look (a locator would wait when the live view goes away as the answer finishes).
    const look = () => page.evaluate(() => {
      const panel = document.querySelector(".note-ask");
      const live = panel && panel.querySelector(".ask-live .ask-draft");
      return { done: !!(panel && panel.querySelector(".ask-msg.assistant:not(.ask-live)")), text: live && !live.hidden ? live.innerText.trim() : "" };
    });
    for (let l = await look(); !l.done && Date.now() - t0 < 30000; l = await look()) {
      if (l.text && l.text !== seen[seen.length - 1]) seen.push(l.text);
      await page.waitForTimeout(100);
    }
    await expect(done).toHaveCount(1);
    expect(seen.length, "the draft was seen growing at least twice before done; seen: " + JSON.stringify(seen)).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < seen.length; i++) expect(seen[i].length).toBeGreaterThan(seen[i - 1].length);
    expect(seen[0], "the first text seen is not the whole answer").not.toContain("FAKE-ASSISTANT-DONE");
    await expect(done).toContainText("FAKE-ASSISTANT-DONE");
    await expect(done.locator("h1")).toHaveText("Streamed answer");

    await done.getByRole("button", { name: "Use as the note" }).click();
    await expect.poll(() => editorText(page)).toContain("FAKE-ASSISTANT-DONE");
    expect(await editorText(page)).not.toContain("Before the assistant.");
    await until(() => (read(file) || "").includes("FAKE-ASSISTANT-DONE"), "autosave writes it");
    await page.keyboard.press("Control+z");
    await expect.poll(() => editorText(page)).toContain("Before the assistant.");
  });
});
