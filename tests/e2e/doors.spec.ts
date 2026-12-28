import type { Page } from "@playwright/test";
import { expect, test } from "./support";

type Noted = typeof window & { doors: string[][] };

/** Notes everything that moves in each page change. */
const watchDoors = (page: Page) =>
  page.addInitScript(() => {
    const doors: string[][] = [];
    Object.assign(window, { doors });
    const start = Document.prototype.startViewTransition;
    Document.prototype.startViewTransition = function (...options) {
      const change = start.apply(this, options);
      change.ready.then(
        () =>
          doors.push(
            document
              .getAnimations()
              .filter((item) => (item.effect as KeyframeEffect).pseudoElement?.startsWith("::view-transition"))
              .map((item) => (item as CSSAnimation).animationName),
          ),
        () => {},
      );
      return change;
    };
  });
const doors = (page: Page) => page.evaluate(() => (window as Noted).doors);

/** The page has arrived: its title can be read, and nothing of the change is left. */
async function expectArrival(page: Page, title: string) {
  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText(title);
  await expect
    .poll(() => page.evaluate(() => document.getAnimations().filter((item) => /^page-/.test((item as CSSAnimation).animationName)).length))
    .toBe(0);
  await expect(heading).toBeInViewport();
  await expect(heading).toHaveCSS("opacity", "1");
}

test.describe("with motion on", () => {
  test.use({ reducedMotion: "no-preference" });

  test("every page opens like a door, also from one project to the next", async ({ page }) => {
    await watchDoors(page);
    await page.goto("/projects");
    await page.getByRole("main").getByRole("link", { name: "PyLake", exact: true }).first().click();
    await expect(page).toHaveURL("/projects/pylake");
    await expectArrival(page, "PyLake");
    expect((await doors(page)).at(-1)).toContain("page-open");

    const next = page.getByRole("link", { name: /^Next project/ });
    const name = (await next.locator(".next-name").innerText()).trim();
    await next.click();
    await expect(page).not.toHaveURL("/projects/pylake");
    await expectArrival(page, name);
    expect(await doors(page)).toHaveLength(2);
    expect((await doors(page)).at(-1)).toContain("page-open");
  });

  test("a link to a section on another page has no door in front of it", async ({ page }) => {
    await watchDoors(page);
    await page.goto("/projects/pylake");
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Skills", exact: true }).click();
    await expect(page).toHaveURL("/#skills");
    await expect.poll(async () => Math.abs((await page.locator("#skills").boundingBox())!.y)).toBeLessThan(140);
    expect((await doors(page)).flat()).not.toContain("page-open");
  });
});

test("with reduced motion a page is simply there", async ({ page }) => {
  await watchDoors(page);
  await page.goto("/projects");
  await page.getByRole("main").getByRole("link", { name: "PyLake", exact: true }).first().click();
  await expect(page).toHaveURL("/projects/pylake");
  await expectArrival(page, "PyLake");
  expect((await doors(page)).flat()).toEqual([]);
});
