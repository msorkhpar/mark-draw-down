// 11: changes made on disk by other programs show up without a reload (SSE). On E2E_WRITE.
const { test, expect, urls, notesDir, uid, row, noteBody, openApp, writeFile, path, fs } = require("../fixtures");

test("a file created, changed or deleted on disk shows up in the list and reader without reload", async ({ page }) => {
  const id = uid();
  const rel = "e2e/live-" + id + ".md";
  const file = path.join(notesDir.write(), rel);
  await openApp(page, urls.write());
  await expect(row(page, "Live " + id)).toHaveCount(0);
  writeFile(file, "<!-- tags: live-e2e -->\n# Live " + id + "\n\nFirst version.\n");
  await expect(row(page, "Live " + id)).toHaveCount(1, { timeout: 10000 });
  await expect(page.locator("[data-tags]")).toContainText("#live-e2e");
  await row(page, "Live " + id).click();
  await expect(noteBody(page)).toContainText("First version.");
  writeFile(file, "<!-- tags: live-e2e -->\n# Live " + id + "\n\nSecond version.\n");
  await expect(noteBody(page)).toContainText("Second version.", { timeout: 10000 });
  fs.unlinkSync(file);
  await expect(row(page, "Live " + id)).toHaveCount(0, { timeout: 10000 });
});
