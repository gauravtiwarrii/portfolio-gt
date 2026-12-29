import { expect, pages, test } from "./support";

const widths = [320, 375, 390, 430, 768, 1024, 1280, 1440, 1920, 2560];

for (const width of widths) {
  test(`nothing overflows at ${width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: width < 768 ? 800 : 900 });
    for (const path of pages) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      const wide = await page.evaluate(() => {
        const edge = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth <= edge) return [];
        return [...document.querySelectorAll("body *")]
          .filter((element) => element.getBoundingClientRect().right > edge + 1)
          .slice(0, 5)
          .map((element) => `${element.tagName.toLowerCase()}.${String(element.getAttribute("class")).slice(0, 60)}`);
      });
      expect(wide, `${path} at ${width}px`).toEqual([]);
    }
  });
}

test("large text settings don't break the layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const path of ["/", "/projects/pylake", "/contact", "/hire"]) {
    await page.goto(path);
    await page.addStyleTag({ content: "html { font-size: 200% !important }" });
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over, path).toBeLessThanOrEqual(0);
  }
});
