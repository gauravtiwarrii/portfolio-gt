import type { Page } from "@playwright/test";
import { mainNav } from "@/data/navigation";
import { expect, test } from "./support";

const inPage = mainNav.filter((item) => item.href.startsWith("/#"));

test("the first Tab offers a way past the navigation", async ({ page, isMobile }) => {
  test.skip(isMobile, "needs a keyboard");
  await page.goto("/about");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

test("menu links reach their sections, also from another page", async ({ page, isMobile }) => {
  await page.goto("/blog");
  for (const item of inPage) {
    if (isMobile) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: item.label, exact: true }).click();
    await expect(page).toHaveURL(item.href);
    const section = page.locator(item.href.slice(1));
    await expect(section).toBeInViewport();
    await expect.poll(async () => Math.abs((await section.boundingBox())!.y), { message: item.label }).toBeLessThan(140);
    if (!isMobile) {
      await expect(page.getByRole("navigation", { name: "Main" }).locator("[aria-current]")).toHaveText(item.label);
    }
  }
});

test("a shared link to a section lands there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const path of ["/#contact", "/projects/pylake#architecture"]) {
    await page.goto(path);
    const top = await page.locator(path.slice(path.indexOf("#"))).evaluate((target) => target.getBoundingClientRect().top);
    expect(Math.abs(top), path).toBeLessThan(140);
    // Links on the page itself still glide.
    await expect(page.locator("html")).toHaveCSS("scroll-behavior", "smooth");
  }
});

test("the phone menu traps focus, closes on Escape and gives focus back", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Open menu" });
  await trigger.click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: "Download resume" })).toBeVisible();
  for (let i = 0; i < 24; i += 1) {
    await page.keyboard.press("Tab");
    const outside = await page.evaluate(() => {
      const active = document.activeElement;
      return active && active !== document.body && !active.closest("dialog") ? active.outerHTML : null;
    });
    expect(outside).toBeNull();
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("the page keeps its place behind the phone menu", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await page.goto("/");
  await page.locator("#skills").scrollIntoViewIfNeeded();
  const place = () => page.evaluate(() => [Math.round(scrollY), document.documentElement.scrollHeight]);
  const before = await place();
  expect(before[0]).toBeGreaterThan(1000);
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  expect(await place()).toEqual(before);
  await page.keyboard.press("Escape");
  await expect(page.locator("#skills")).toBeInViewport();
  expect(await place()).toEqual(before);
});

test("the theme choice survives a reload without a flash", async ({ page, isMobile }) => {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      Object.assign(window, { firstTheme: document.documentElement.dataset.theme });
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "dark");
  if (isMobile) await page.getByRole("contentinfo").getByRole("button", { name: "Light theme" }).click();
  else await page.getByRole("banner").getByRole("button", { name: "Switch to light theme" }).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "light");
  expect(await page.evaluate(() => (window as unknown as { firstTheme: string }).firstTheme)).toBe("light");
});

test("without a choice, the theme follows the system", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("animation can be switched on and off, and the choice stays", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
  await page.getByRole("contentinfo").getByRole("button", { name: "Allow motion" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "full");
});

test("the three views link to each other", async ({ page }) => {
  await page.goto("/hire");
  const view = page.getByRole("navigation", { name: "View" });
  await expect(view.locator("[aria-current]")).toHaveText("Recruiter");
  await view.getByRole("link", { name: "Engineer", exact: true }).click();
  await expect(page).toHaveURL("/engineer");
  await expect(view.locator("[aria-current]")).toHaveText("Engineer");
  await view.getByRole("link", { name: "Portfolio" }).click();
  await expect(page).toHaveURL("/");
});

/** Every place the home page is drawn at from now on. */
const notePlaces = (page: Page) =>
  page.evaluate(() => {
    const places: number[] = [];
    Object.assign(window, { places });
    const note = () => {
      if (location.pathname === "/" && document.querySelector("#contact")) places.push(Math.round(scrollY));
      requestAnimationFrame(note);
    };
    note();
  });

/** Back has to be there at once. Gliding through the page to get there would show up as places in between. */
async function expectNoGlide(page: Page, place: number) {
  await page.waitForTimeout(400);
  const places = await page.evaluate(() => (window as unknown as { places: number[] }).places);
  expect(Math.abs(places.at(-1)! - place)).toBeLessThan(60);
  expect(places.filter((y) => y > 60 && Math.abs(y - place) > 60)).toEqual([]);
}

for (const motion of ["reduce", "no-preference"] as const) {
  test(`Back returns to the same place at once, motion: ${motion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/#work");
    const link = page.locator("#work").getByRole("link", { name: "Read the RAEW case study" });
    await link.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
    const before = await page.evaluate(() => scrollY);
    await link.click();
    await expect(page).toHaveURL("/projects/raew");
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(10);
    await notePlaces(page);
    await page.goBack();
    await expect(link).toBeInViewport();
    await expectNoGlide(page, before);
  });
}

test("Back from Engineer Mode, which has its own frame, does the same", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const link = page.getByRole("contentinfo").getByRole("link", { name: "Engineer Mode" });
  await link.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
  const before = await page.evaluate(() => scrollY);
  await link.click();
  await expect(page).toHaveURL("/engineer");
  await notePlaces(page);
  await page.goBack();
  await expect(link).toBeInViewport();
  await expectNoGlide(page, before);
});

test("a menu link works again after scrolling away from its section", async ({ page, isMobile }) => {
  test.skip(isMobile, "same code, checked on desktop");
  await page.goto("/");
  const work = page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Work", exact: true });
  await work.click();
  await expect(page).toHaveURL("/#work");
  await page.evaluate(() => scrollBy(0, 3000));
  await expect(page).toHaveURL("/");
  await work.click();
  await expect(page).toHaveURL("/#work");
  await expect.poll(async () => Math.abs((await page.locator("#work").boundingBox())!.y)).toBeLessThan(140);
});
