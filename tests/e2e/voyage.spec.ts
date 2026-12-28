import { expect, test } from "./support";

for (const motion of ["reduce", "no-preference"] as const) {
  test(`a floor link leads to its floor, motion: ${motion}`, async ({ page, isMobile }) => {
    await page.emulateMedia({ reducedMotion: motion });
    await page.goto("/");
    await page.locator(".floor-key").getByRole("link", { name: /^Silver/ }).click();
    await expect(page).toHaveURL("/#silver");
    const label = page.locator("#silver .stop-label");
    await expect(label).toBeInViewport();
    await expect(label).toHaveCSS("opacity", "1");
    if (motion === "reduce") {
      // Nobody travels, so every floor brings its own picture.
      await expect(page.locator("#silver").getByRole("img")).toBeVisible();
    } else {
      await expect(page.locator("#silver").getByRole("heading")).toBeFocused();
      // The small plan at the edge of the window needs a wide one.
      const plan = page.getByRole("navigation", { name: "Floors" });
      if (!isMobile) await expect(plan.locator("[aria-current]")).toHaveText("Silver");
    }
  });
}

test("nothing of the house is left once the rest of the page begins", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const plan = page.getByRole("navigation", { name: "Floors" });
  await page.locator("#gold").evaluate((floor) => floor.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator("#gold .stop-label")).toHaveCSS("opacity", "1");
  if (!isMobile) await expect(plan).toBeInViewport();
  await page.locator("#about").evaluate((section) => section.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator("#about").getByRole("heading").first()).toBeInViewport();
  await expect(plan).not.toBeInViewport();
  await expect(page.getByRole("banner")).toBeInViewport({ ratio: 1 });
});
