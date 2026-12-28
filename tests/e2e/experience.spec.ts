import type { Page } from "@playwright/test";
import { expect, test } from "./support";

const walk = (page: Page) => page.locator(".walk-view");
const list = (page: Page) => page.locator("#experience .timeline");
const lamps = (page: Page) => page.getByRole("navigation", { name: "Stops on the way" }).getByRole("button");
const here = (page: Page) => page.locator(".sign[data-here]");

/** The page, with the walk ready to be used. */
async function openWalk(page: Page) {
  await page.goto("/");
  await expect(page.locator(".walk-rail > i")).toHaveAttribute("style", /--way/);
}

/** The sign someone is standing at: on screen, and fully there. */
async function expectSign(page: Page, title: string | RegExp) {
  await expect(here(page).getByRole("heading")).toHaveText(title);
  await expect(here(page)).toBeInViewport();
  await expect(here(page)).toHaveCSS("opacity", "1");
}

test("with reduced motion the résumé is a list", async ({ page }) => {
  await page.goto("/");
  await expect(list(page)).toBeVisible();
  await expect(walk(page)).toBeHidden();
  await expect(page.getByRole("button", { name: /^(Read it as a list|Walk it instead)$/ })).toHaveCount(0);
});

test.describe("with motion on", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a lamp leads to its stop, and the arrow keys from there to the next", async ({ page }) => {
    await openWalk(page);
    await walk(page).evaluate((view) => view.scrollIntoView({ behavior: "instant" }));
    await lamps(page).nth(2).click();
    await expect(lamps(page).nth(2)).toHaveAttribute("aria-current", "step");
    await expectSign(page, "NPTEL Cloud Computing");
    await page.keyboard.press("ArrowRight");
    await expect(lamps(page).nth(3)).toHaveAttribute("aria-current", "step");
    await expectSign(page, "Went deep on data systems");
    await page.keyboard.press("ArrowLeft");
    await expect(lamps(page).nth(2)).toHaveAttribute("aria-current", "step");
    // The lamps behind you stay on.
    await expect(page.locator("[data-go][data-lit]")).toHaveCount(3);
  });

  test("scrolling passes every stop, in order, up to the way to get in touch", async ({ page }) => {
    await openWalk(page);
    const names = await lamps(page).evaluateAll((all) => all.map((lamp) => lamp.getAttribute("aria-label")!));
    const way = page.locator(".walk");
    const passed: string[] = [];
    for (let stop = 1; stop <= names.length + 1; stop += 1) {
      await way.evaluate(
        (element: HTMLElement, share: number) => {
          const length = element.offsetHeight - element.querySelector<HTMLElement>(".walk-view")!.offsetHeight;
          scrollTo({ top: element.getBoundingClientRect().top + scrollY + share * length, behavior: "instant" });
        },
        (stop + (stop > names.length ? 0 : 0.2)) / (names.length + 1),
      );
      await expect(here(page)).toHaveAttribute("data-stop", String(stop));
      await expect(here(page)).toHaveCSS("opacity", "1");
      passed.push((await here(page).getByRole("heading").innerText()).replace(/\s+/g, " "));
    }
    expect(passed.at(-1)).toBe("Ready for what comes next");
    for (const [index, name] of names.entries()) expect(name).toContain(passed[index]!);
    await here(page).getByRole("link", { name: "Get in touch" }).click();
    await expect(page).toHaveURL("/#contact");
  });

  test("a sign reached with the keyboard can be read at once", async ({ page }) => {
    await openWalk(page);
    const link = page.locator(".sign").getByRole("link", { name: "Get in touch" });
    await link.focus();
    await expect(link).toBeInViewport();
    await expect(page.locator(".sign[data-end]")).toHaveCSS("opacity", "1");
  });

  test("the list has everything the walk has, and the switch doesn't move the page", async ({ page }) => {
    await openWalk(page);
    const title = page.locator("#experience").getByRole("heading", { level: 2 });
    await page.locator("#experience").evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
    const before = (await title.boundingBox())!.y;
    const titles = (scope: string) => page.locator(scope).evaluateAll((all) => all.map((item) => item.textContent!.trim()).sort());
    const signs = await titles(".sign:not([data-end]) h3");
    expect(signs.length).toBeGreaterThan(5);

    await page.getByRole("button", { name: "Read it as a list" }).click();
    await expect(list(page)).toBeVisible();
    await expect(walk(page)).toBeHidden();
    // In the list a role's heading also names the company.
    const entries = await titles("#experience .timeline h3");
    expect(entries).toHaveLength(signs.length);
    for (const [index, sign] of signs.entries()) expect(entries[index]!.startsWith(sign), sign).toBe(true);
    const back = page.getByRole("button", { name: "Walk it instead" });
    await expect(back).toBeFocused();
    expect(Math.abs((await title.boundingBox())!.y - before)).toBeLessThan(2);

    await back.click();
    await expect(walk(page)).toBeVisible();
    await expect(page.getByRole("button", { name: "Read it as a list" })).toBeFocused();
  });
});
