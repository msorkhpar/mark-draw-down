// 12: MDD_READONLY=1 (E2E_RO).
const { test, expect, urls, notesDir, A, openApp, read, path } = require("../fixtures");

test.describe("read-only server", () => {
  test("no Edit, New or Move buttons", async ({ page }) => {
    await openApp(page, urls.ro(), "systems/circuit-breaker.md");
    await expect(page.locator("[data-body] h1")).toHaveText("Circuit breaker");
    await expect(A(page, "new")).toBeHidden();
    await expect(A(page, "edit")).toBeHidden();
    await expect(A(page, "move")).toBeHidden();
  });

  test("PUT, DELETE and move are refused, the files stay as they were", async ({ request }) => {
    const file = path.join(notesDir.ro(), "welcome.md");
    const before = read(file);
    const h = { "X-MDD": "1" };
    const got = await request.get(urls.ro() + "/notes/welcome.md", { headers: h });
    expect(got.status()).toBe(200);
    const version = got.headers()["x-note-version"];
    const put = await request.put(urls.ro() + "/notes/welcome.md", { headers: { ...h, "X-Note-Version": version, "Content-Type": "text/markdown" }, data: "# Overwritten\n" });
    expect(put.status()).toBe(403);
    const created = await request.put(urls.ro() + "/notes/new-one.md", { headers: { ...h, "X-Note-Version": "0" }, data: "# New\n" });
    expect(created.status()).toBe(403);
    const del = await request.delete(urls.ro() + "/notes/welcome.md", { headers: { ...h, "X-Note-Version": version } });
    expect(del.status()).toBe(403);
    const mv = await request.post(urls.ro() + "/notes/move", { headers: h, data: { from: "welcome.md", to: "moved.md", version } });
    expect(mv.status()).toBe(403);
    expect(read(file)).toBe(before);
    expect(read(path.join(notesDir.ro(), "new-one.md"))).toBeNull();
    expect(read(path.join(notesDir.ro(), "moved.md"))).toBeNull();
  });
});
