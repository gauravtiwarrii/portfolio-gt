import { projects } from "@/data/projects";
import { RULES } from "@/lib/medallion";
import { expect, test } from "./support";

const entries = ".project-entry";

test("filters and search narrow the archive and stay in the address", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.locator(entries)).toHaveCount(projects.length);

  const client = projects.filter((project) => project.categories.includes("Client Work"));
  await page.getByRole("button", { name: /^Client Work/ }).click();
  await expect(page.locator(entries)).toHaveCount(client.length);
  await expect(page.getByRole("main").getByRole("status")).toHaveText(`${client.length} of ${projects.length} projects`);
  await expect(page).toHaveURL("/projects?category=Client+Work");
  await page.reload();
  await expect(page.locator(entries)).toHaveCount(client.length);

  await page.getByRole("searchbox", { name: "Search projects" }).fill("no such thing");
  await expect(page.getByText("No project matches that.")).toBeVisible();
  await page.getByRole("button", { name: "Show all projects" }).click();
  await expect(page.locator(entries)).toHaveCount(projects.length);
  await expect(page).toHaveURL("/projects");

  await page.getByRole("searchbox", { name: "Search projects" }).fill("duckdb");
  await expect(page.locator(entries).first()).toContainText("PyLake");

  // The filter is still there after a visit to a case study.
  await page.locator(entries).first().getByRole("link", { name: "PyLake case study" }).click();
  await expect(page).toHaveURL("/projects/pylake");
  await page.goBack();
  await expect(page.getByRole("searchbox", { name: "Search projects" })).toHaveValue("duckdb");

  // A link to the whole archive clears it.
  await page.getByRole("contentinfo").getByRole("link", { name: "All projects" }).click();
  await expect(page).toHaveURL("/projects");
  await expect(page.locator(entries)).toHaveCount(projects.length);
  await expect(page.getByRole("searchbox", { name: "Search projects" })).toHaveValue("");
});

test("rows leave and return cleanly while animating", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  const client = projects.filter((project) => project.categories.includes("Client Work")).length;
  for (let round = 0; round < 3; round += 1) {
    await page.getByRole("button", { name: /^Client Work/ }).click();
    await expect(page.locator(entries)).toHaveCount(client);
    await page.getByRole("button", { name: /^All/ }).click();
    await expect(page.locator(entries)).toHaveCount(projects.length);
  }
  const settled = () =>
    page.locator(entries).evaluateAll((rows) => {
      const boxes = rows.map((row) => row.getBoundingClientRect());
      return rows.every((row) => getComputedStyle(row).opacity === "1") && boxes.every((box, i) => !i || box.top >= boxes[i - 1]!.bottom - 1);
    });
  await expect.poll(settled).toBe(true);
});

for (const [width, height] of [[1440, 900], [2560, 1440]] as const) {
  test(`the list of sections follows the reader at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const path of ["/projects/pylake", "/projects/raew", "/blog/etl-pipelines-work"]) {
      await page.goto(path);
      const list = page.getByRole("navigation", { name: "On this page" });
      const marked = list.locator("[aria-current]");
      const names = await list.getByRole("link").allTextContents();
      for (const name of names) {
        await list.getByRole("link", { name, exact: true }).click();
        await expect(marked, path).toHaveText(name);
      }
      // Back up without a click: just above a heading, the reader is in the section before it.
      const second = await list.getByRole("link").nth(1).getAttribute("href");
      await page.locator(`[id="${second!.slice(1)}"]`).evaluate((heading) => scrollBy({ top: heading.getBoundingClientRect().top - innerHeight / 2, behavior: "instant" }));
      await expect(marked, path).toHaveText(names[0]!);
    }
  });
}

test("a case study opens from the home page", async ({ page }) => {
  await page.goto("/");
  await page.locator("#work").getByRole("link", { name: /PyLake/ }).filter({ hasText: /case study/i }).first().click();
  await expect(page).toHaveURL("/projects/pylake");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("PyLake");
  const contents = page.getByRole("navigation", { name: "On this page" });
  for (const name of ["Problem", "Architecture", "Outcomes"]) {
    await contents.getByRole("link", { name, exact: true }).click();
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeInViewport();
  }
});

test("architecture diagrams explain the part you pick", async ({ page }) => {
  await page.goto("/projects/pylake");
  const diagram = page.locator(".diagram");
  const nodes = diagram.locator(".diagram-wide").getByRole("button");
  await nodes.nth(3).focus();
  await page.keyboard.press("Enter");
  await expect(nodes.nth(3)).toHaveAttribute("aria-pressed", "true");
  await expect(nodes.and(page.locator('[aria-pressed="true"]'))).toHaveCount(1);
  const name = await nodes.nth(3).locator(".diagram-name").innerText();
  await expect(diagram.locator(".diagram-detail")).toContainText(name);
  await expect(diagram.locator(".diagram-detail")).toContainText(/Receives from|Sends to/);
});

test("screen tabs work with arrow keys", async ({ page }) => {
  await page.goto("/projects/pylake");
  const tabs = page.getByRole("tablist", { name: "Screens" }).getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.nth(1)).toBeFocused();
  await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(tabs.last()).toBeFocused();
});

test("switching off a cleaning rule changes the answer", async ({ page }) => {
  await page.goto("/");
  const demo = page.locator(".refinery");
  const gold = demo.getByRole("region", { name: /^Gold/ });
  await expect(gold).toContainText("Three cities, one row each");
  const before = await gold.innerText();
  for (const [index, rule] of (await demo.locator(".rule").all()).entries()) {
    await rule.click();
    await expect(gold.locator(".verdict")).toHaveText(RULES[index]!.without);
    await expect(rule).toHaveAttribute("aria-pressed", "false");
    await expect.poll(() => gold.innerText()).not.toBe(before);
    await rule.click();
    await expect.poll(() => gold.innerText()).toBe(before);
  }
});

test("skills point at the projects that used them", async ({ page }) => {
  await page.goto("/#skills");
  const skills = page.locator("#skills");
  await skills.getByRole("button", { name: "DuckDB", exact: true }).click();
  await expect(skills.locator(".lineage-project[data-lit]")).toHaveText(["PyLake"]);
  await skills.getByRole("button", { name: "InvestIQ", exact: true }).click();
  await expect(skills.locator(".skill[data-lit]").filter({ hasText: "LangGraph" })).toHaveCount(1);
  await expect(skills.getByRole("status")).toContainText("InvestIQ uses");
});

test("articles can be searched and code copied", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/blog");
  const articles = page.getByRole("main").locator('a[href^="/blog/"]');
  await expect(articles).toHaveCount(2);
  await page.getByRole("searchbox", { name: "Search articles" }).fill("etl pipelines work");
  await expect(articles).toHaveCount(1);
  await articles.click();
  await expect(page).toHaveURL("/blog/etl-pipelines-work");
  await page.getByRole("button", { name: "Copy link to this article" }).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/blog\/etl-pipelines-work$/);
});
