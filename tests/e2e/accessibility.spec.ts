import { expect, expectAccessible, pages, setTheme, test } from "./support";

for (const theme of ["dark", "light"] as const) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(({ page }) => setTheme(page, theme));

    for (const path of pages) {
      test(`${path} has no known accessibility problem`, async ({ page }) => {
        await page.goto(path);
        await expectAccessible(page);
      });
    }

    test("the not-found page has none either", async ({ page, problems }) => {
      await page.goto("/nope");
      await expectAccessible(page);
      problems.length = 0;
    });

    test("nor do the dialogs and the contact form's errors", async ({ page, isMobile }) => {
      await page.goto("/contact");
      await page.getByRole("button", { name: "Send message" }).click();
      await expect(page.getByText("Enter your name.")).toBeVisible();
      await expectAccessible(page);

      await page.getByRole("button", { name: "Open command palette" }).click();
      await expect(page.getByRole("option").first()).toBeVisible();
      await expectAccessible(page, "dialog[open]");
      await page.keyboard.press("Escape");

      await page.getByRole("button", { name: "Ask Gaurav: open the assistant" }).click();
      await page.getByRole("dialog", { name: "Ask Gaurav" }).locator(".chat-suggestion").first().click();
      await expect(page.locator(".chat-answer")).not.toBeEmpty();
      await expectAccessible(page, "dialog[open]");
      await page.keyboard.press("Escape");

      if (!isMobile) return;
      await page.getByRole("button", { name: "Open menu" }).click();
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
      await expectAccessible(page, "dialog[open]");
    });
  });
}

// The narrow one is also what someone sees who zooms in to 400%.
for (const width of [1440, 390]) {
  test(`keyboard focus is always visible and never hidden at ${width}px`, async ({ page, isMobile }) => {
    test.skip(isMobile, "needs a keyboard");
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/", "/projects", "/contact", "/engineer"]) {
      await page.goto(path);
      const offenders: string[] = [];
      for (let i = 0; i < 70; i += 1) {
        await page.keyboard.press("Tab");
        const problem = await page.evaluate(async () => {
          await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const element = document.activeElement as HTMLElement | null;
          if (!element || element === document.body) return "end";
          const box = element.getBoundingClientRect();
          // Radios and search boxes show focus on the label around them.
          const target = element.matches("input[type=radio], input[type=search]") ? element.closest("label")! : element;
          const style = getComputedStyle(target);
          const ring = (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
          const seen = document.elementFromPoint(
            Math.min(innerWidth - 1, Math.max(0, box.x + box.width / 2)),
            Math.min(innerHeight - 1, Math.max(0, box.y + Math.min(box.height / 2, innerHeight / 2))),
          );
          const covered = !seen || !(target.contains(seen) || seen.contains(target));
          const name = `${element.tagName} ${element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40)}`;
          if (!ring) return `no focus ring: ${name}`;
          return covered ? `covered by ${seen?.className || seen?.tagName}: ${name}` : null;
        });
        if (problem === "end") break;
        if (problem) offenders.push(problem);
      }
      expect(offenders, path).toEqual([]);
    }
  });
}
