// 3: the reader, on E2E_MAIN (nothing is written).
const { test, expect, urls, rows, row, reader, noteBody, expectPicturesLoaded } = require("../fixtures");

const NOTES = [
  { path: "welcome.md", title: "Welcome to MarkDrawDown", mermaid: 0 },
  { path: "algorithms/binary-search.md", title: "Binary search", mermaid: 1 },
  { path: "kitchen/sourdough.md", title: "Sourdough, the simple way", mermaid: 1 },
  { path: "math/bayes-theorem.md", title: "Bayes' theorem", mermaid: 1 },
  { path: "projects/launch-plan.md", title: "Launch plan", mermaid: 3 },
  { path: "systems/caching-strategies.md", title: "Caching strategies", mermaid: 2 },
  { path: "systems/circuit-breaker.md", title: "Circuit breaker", mermaid: 2 },
];
const h1 = page => noteBody(page).locator("h1");
async function expectDiagrams(page, n) {
  const boxes = noteBody(page).locator(".mermaid-diagram");
  await expect(boxes).toHaveCount(n);
  for (let i = 0; i < n; i++) await expect(boxes.nth(i).locator("svg").first(), "diagram " + (i + 1) + " is drawn").toBeVisible({ timeout: 20000 });
  await expect(noteBody(page).locator(".mermaid-error")).toHaveCount(0);
}

test.describe("reader", () => {
  test("every sample note opens by clicking it in the list, with its diagrams drawn", async ({ page }) => {
    await page.goto(urls.main() + "/");
    await expect(page.locator("[data-empty]")).toBeVisible();
    for (const n of NOTES) {
      await row(page, n.title).click();
      await expect(reader(page)).toBeVisible();
      await expect(h1(page)).toHaveText(n.title);
      await expect(page).toHaveURL(new RegExp("#" + n.path.replace(/[.]/g, "\\.") + "$"));
      await expect(page.locator("[data-crumbs]")).toContainText(n.path.split("/").pop());
      await expectDiagrams(page, n.mermaid);
    }
  });

  test("every sample note opens from its URL hash", async ({ page }) => {
    for (const n of NOTES) {
      await page.goto(urls.main() + "/#" + encodeURI(n.path));
      await expect(h1(page)).toHaveText(n.title);
      // The header and tags lines are not shown; the tags are chips.
      await expect(noteBody(page)).not.toContainText("<!--");
      await expect(page.locator("[data-note-tags]")).toContainText("#");
    }
    // A hash change (back to another note) opens it too.
    await page.evaluate(() => { location.hash = "#kitchen/sourdough.md"; });
    await expect(h1(page)).toHaveText("Sourdough, the simple way");
  });

  test("KaTeX renders math", async ({ page }) => {
    await page.goto(urls.main() + "/#math/bayes-theorem.md");
    await expect(noteBody(page).locator(".katex-display")).toHaveCount(2);
    await expect(noteBody(page).locator(".katex-display .katex-html").first()).toBeVisible();
    await expect(noteBody(page).locator(".math-error")).toHaveCount(0);
    await page.goto(urls.main() + "/#algorithms/binary-search.md");
    await expect(noteBody(page).locator("blockquote .katex").first()).toBeVisible();
  });

  test("code is highlighted", async ({ page }) => {
    await page.goto(urls.main() + "/#algorithms/binary-search.md");
    const java = noteBody(page).locator("pre code.language-java");
    await expect(java).toContainText("static int search");
    await expect(java.locator(".token.keyword").first()).toBeVisible();
    await page.goto(urls.main() + "/#systems/circuit-breaker.md");
    await expect(noteBody(page).locator("pre code.language-python .token.keyword").first()).toHaveText(/import|class|def/);
  });

  test("the binary-search slideshow shows its pictures and steps through them", async ({ page }) => {
    await page.goto(urls.main() + "/#algorithms/binary-search.md");
    const show = noteBody(page).locator(".slideshow");
    await expect(show).toHaveCount(1);
    await expectPicturesLoaded(show, 3);
    const count = show.locator(".slide-count");
    const next = show.getByRole("button", { name: "Next slide" });
    const prev = show.getByRole("button", { name: "Previous slide" });
    const caption = () => show.locator("figure:visible figcaption");
    await expect(count).toHaveText("1 / 4");
    await expect(prev).toBeDisabled();
    await expect(caption()).toContainText("Looking for 23");
    await next.click();
    await expect(count).toHaveText("2 / 4");
    await expect(caption()).toContainText("keep the right half");
    await expect(show.locator("figure:visible img")).toBeVisible();
    await next.click();
    await next.click();
    await expect(count).toHaveText("4 / 4");
    await expect(caption()).toContainText("Found 23");
    await expect(next).toBeDisabled();
    await prev.click();
    await expect(count).toHaveText("3 / 4");
    await show.getByRole("button", { name: "First slide" }).click();
    await expect(count).toHaveText("1 / 4");
    // Arrow keys when the slideshow has focus.
    await show.focus();
    await page.keyboard.press("ArrowRight");
    await expect(count).toHaveText("2 / 4");
  });

  test("the sketch renders (Excalidraw from esm.sh)", async ({ page, request }) => {
    let online = false;
    try { online = (await request.get("https://esm.sh/react@19.0.0", { timeout: 8000 })).ok(); } catch (e) {}
    test.skip(!online, "esm.sh is unreachable from this machine: the sketch needs it, so its rendering is not checked");
    test.setTimeout(120000);
    await page.goto(urls.main() + "/#systems/caching-strategies.md");
    const sketch = noteBody(page).locator(".sketch-diagram");
    await expect(sketch).toHaveCount(1);
    await expect(sketch.locator("img")).toBeVisible({ timeout: 90000 });
    await expectPicturesLoaded(sketch, 1);
    await expect(sketch.locator("img")).toHaveAttribute("alt", "Cache-aside in front of PostgreSQL");
    await expect(sketch.locator(".mermaid-error")).toHaveCount(0);
  });

  test("links between notes navigate", async ({ page }) => {
    await page.goto(urls.main() + "/#systems/circuit-breaker.md");
    await noteBody(page).getByRole("link", { name: "Caching strategies" }).click();
    await expect(h1(page)).toHaveText("Caching strategies");
    await expect(page).toHaveURL(/#systems\/caching-strategies\.md$/);
    await page.goto(urls.main() + "/#welcome.md");
    await noteBody(page).getByRole("link", { name: "Bayes' theorem" }).click();
    await expect(h1(page)).toHaveText("Bayes' theorem");
    // A tag chip filters the list.
    await page.locator("[data-note-tags]").getByRole("button", { name: "#probability" }).click();
    await expect(rows(page)).toHaveCount(1);
  });
});
