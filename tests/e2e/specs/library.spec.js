// 1 and 2: the list, groups, tags, sorting and search, on the server nobody writes to (E2E_MAIN).
const { test, expect, urls, rows, row, tagFilters, A } = require("../fixtures");

const TITLES = ["Bayes' theorem", "Binary search", "Caching strategies", "Circuit breaker", "Launch plan", "Sourdough, the simple way", "Welcome to MarkDrawDown"];
const tree = page => page.locator("[data-tree] > li");
const search = page => page.getByRole("searchbox", { name: "Search notes" });
const listTitle = page => page.locator("[data-list-title]");
async function expectOrder(page, titles) {
  await expect(rows(page)).toHaveCount(titles.length);
  for (let i = 0; i < titles.length; i++) await expect(rows(page).nth(i)).toContainText(titles[i]);
}
async function query(page, q) {
  await search(page).fill(q);
  await expect(listTitle(page)).toHaveText(/match/);
}
const paths = async page => (await rows(page).allInnerTexts()).map(t => TITLES.find(x => t.includes(x)) || t);

test.describe("library (server mode)", () => {
  test("list shows the 7 sample notes, groups with counts, tags", async ({ page }) => {
    await page.goto(urls.main() + "/");
    await expect(rows(page)).toHaveCount(7);
    for (const t of TITLES) await expect(row(page, t)).toHaveCount(1);
    await expect(page.locator('[data-count="all"]')).toHaveText("7");
    await expect(listTitle(page)).toHaveText("All notes");
    const groups = { algorithms: 1, kitchen: 1, math: 1, projects: 1, systems: 2 };
    await expect(tree(page)).toHaveCount(Object.keys(groups).length);
    for (const [g, n] of Object.entries(groups)) await expect(tree(page).filter({ hasText: g })).toHaveText(new RegExp("^\\s*" + g + "\\s*" + n + "\\s*$"));
    const tags = ["system-design", "algorithms", "caching", "math", "planning", "probability", "recipes", "resilience", "start-here"];
    await expect(tagFilters(page)).toHaveCount(tags.length);
    for (const t of tags) await expect(tagFilters(page).filter({ hasText: new RegExp("^#" + t + "$") })).toHaveCount(1);
    // A note's row shows its group and tags.
    await expect(row(page, "Circuit breaker")).toContainText("systems");
    await expect(row(page, "Circuit breaker")).toContainText("#resilience");
  });

  test("clicking a group or a tag filters the list, clicking it again clears", async ({ page }) => {
    await page.goto(urls.main() + "/");
    await expect(rows(page)).toHaveCount(7);
    const systems = tree(page).filter({ hasText: "systems" }).getByRole("button", { name: /systems/ });
    await systems.click();
    await expect(listTitle(page)).toHaveText("systems");
    await expect(rows(page)).toHaveCount(2);
    await expect(row(page, "Caching strategies")).toHaveCount(1);
    await expect(row(page, "Circuit breaker")).toHaveCount(1);
    await systems.click();
    await expect(rows(page)).toHaveCount(7);
    await tagFilters(page).filter({ hasText: "#system-design" }).click();
    await expect(listTitle(page)).toHaveText("#system-design");
    await expect(rows(page)).toHaveCount(2);
    await tagFilters(page).filter({ hasText: "#recipes" }).click();
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText("Sourdough");
    await page.getByRole("button", { name: /^All notes/ }).click();
    await expect(rows(page)).toHaveCount(7);
  });

  test("sort options", async ({ page, request }) => {
    await page.goto(urls.main() + "/");
    await expect(rows(page)).toHaveCount(7);
    const sort = A(page, "sort");
    await expect(sort.locator("option")).toHaveText(["Recently updated", "Title", "Group order", "Best match"]);
    // Recently updated is the server's order without a sort.
    const api = await (await request.get(urls.main() + "/notes/?sort=updated", { headers: { "X-MDD": "1" } })).json();
    await expectOrder(page, api.notes.map(n => n.title));
    await sort.selectOption("title");
    await expectOrder(page, TITLES);
    // No .mdd-order.json in the samples: group order falls back to titles.
    await sort.selectOption("manual");
    await expectOrder(page, TITLES);
    await sort.selectOption("");
    await expectOrder(page, api.notes.map(n => n.title));
  });
});

test.describe("search", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(urls.main() + "/");
    await expect(rows(page)).toHaveCount(7);
  });

  test("words, found inside a sketch label too, with highlighted snippets", async ({ page }) => {
    await query(page, "redis");
    expect((await paths(page)).sort()).toEqual(["Caching strategies", "Welcome to MarkDrawDown"]);
    await expect(listTitle(page)).toHaveText("2 matches");
    await expect(row(page, "Caching strategies").locator("mark").first()).toHaveText(/^redis$/i);
    await query(page, "binary search");
    await expect(rows(page).first()).toContainText("Binary search");
    await expect(rows(page).first().locator("mark").filter({ hasText: /^binary$/i }).first()).toBeVisible();
  });

  test("an exact phrase", async ({ page }) => {
    await query(page, '"a burst of misses"');
    expect(await paths(page)).toEqual(["Caching strategies"]);
    await expect(rows(page).first().locator("mark").filter({ hasText: /burst/ }).first()).toBeVisible();
  });

  test("-word leaves notes out", async ({ page }) => {
    await query(page, "redis -markdrawdown");
    expect(await paths(page)).toEqual(["Caching strategies"]);
    await query(page, "redis -sketch");
    expect(await paths(page)).toEqual(["Caching strategies"]);
  });

  test("filters: tag:, group:, has:mermaid, has:sketch, lang:java", async ({ page }) => {
    const cases = {
      "tag:math": ["Bayes' theorem"],
      "group:systems/": ["Caching strategies", "Circuit breaker"],
      "has:mermaid": TITLES.filter(t => t !== "Welcome to MarkDrawDown"),
      "has:sketch": ["Caching strategies"],
      "lang:java": ["Binary search"],
      "tag:system-design -resilience": ["Caching strategies"],
    };
    for (const [q, want] of Object.entries(cases)) {
      await query(page, q);
      await expect.poll(async () => (await paths(page)).sort(), { message: q }).toEqual([...want].sort());
    }
  });

  test("nothing found says so", async ({ page }) => {
    await query(page, "zzqxwv");
    await expect(rows(page)).toHaveCount(0);
    await expect(page.locator("[data-notes]")).toContainText("Nothing matches");
  });

  test("Ctrl+K focuses search; clearing restores the list", async ({ page }) => {
    await page.locator("body").click({ position: { x: 5, y: 300 } });
    await expect(search(page)).not.toBeFocused();
    await page.keyboard.press("Control+k");
    await expect(search(page)).toBeFocused();
    await page.keyboard.type("sourdough");
    await expect(listTitle(page)).toHaveText("1 match");
    await search(page).fill("");
    await expect(rows(page)).toHaveCount(7);
    await expect(listTitle(page)).toHaveText("All notes");
    await search(page).fill("tag:math");
    await expect(rows(page)).toHaveCount(1);
    await search(page).press("Escape");
    await expect(search(page)).toHaveValue("");
    await expect(rows(page)).toHaveCount(7);
  });

  test("Enter opens the first match", async ({ page }) => {
    await query(page, "sourdough");
    await search(page).press("Enter");
    await expect(page.locator("[data-body] h1")).toHaveText("Sourdough, the simple way");
  });
});
