import { expect, holdFonts, test } from "./support";

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("everything that matters is still there", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const id of ["about", "work", "experience", "skills", "writing", "contact"]) {
      const heading = page.locator(`#${id}`).getByRole("heading").first();
      await expect(heading, id).toBeVisible();
      expect(await heading.evaluate((element) => element.checkVisibility({ opacityProperty: true })), id).toBe(true);
    }
    await expect(page.locator(".voyage > .lake .lake-still")).toBeVisible();
    // Every floor brings its own picture, and the résumé is a list.
    for (const floor of ["bronze", "silver", "gold"]) await expect(page.locator(`#${floor}`).getByRole("img")).toBeVisible();
    await expect(page.locator("#experience .timeline")).toBeVisible();
    await expect(page.locator(".walk-view")).toBeHidden();
    // Nothing is still waiting for a script to bring it.
    await expect(page.locator("main [aria-busy]")).toHaveCount(0);
    await page.goto("/projects");
    await expect(page.locator(".project-entry").first()).toBeVisible();
    await page.goto("/contact");
    await expect(page.locator('main a[href^="mailto:"]').first()).toBeVisible();
  });
});

const endless = () =>
  document.getAnimations().filter((item) => item.playState === "running" && item.effect?.getTiming().iterations === Infinity).length;

test("reduced motion stops every looping animation", async ({ page }) => {
  for (const path of ["/", "/projects/pylake"]) {
    await page.goto(path);
    expect(await page.evaluate(endless), path).toBe(0);
  }
});

test.describe("with motion on", () => {
  test.use({ reducedMotion: "no-preference" });

  test("content is fully visible once it is on screen", async ({ page }) => {
    await page.goto("/");
    expect(await page.evaluate(endless)).toBeGreaterThan(0);
    // The words on the way through the house and along the jetty come and go, see voyage and experience.
    for (const heading of await page.locator("main :is(h2, h3):not(.floors *, .signs *)").all()) {
      await heading.evaluate((element) => element.scrollIntoView({ block: "center", behavior: "instant" }));
      await expect
        .poll(() =>
          heading.evaluate((element) => {
            let opacity = 1;
            for (let node: Element | null = element; node; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
            return opacity;
          }),
        )
        .toBeGreaterThan(0.99);
    }
  });

  test("headlines break where their text does, also when the font comes last", async ({ page }) => {
    // At this width the last headline breaks after another word in the real font, and still has two lines
    await page.setViewportSize({ width: 460, height: 932 });
    const arrive = await holdFonts(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect.poll(() => page.locator(".lines-open").count()).toBeGreaterThan(3);
    await arrive();
    // Without the widening, every line of the moving copy is as wide as the line of text under it
    await page.addStyleTag({ content: "*, ::before { animation: none !important; }" });
    const uneven = () =>
      page.locator(".lines:has(.lines-open)").evaluateAll((headlines) =>
        headlines.flatMap((headline) => {
          const range = document.createRange();
          range.selectNodeContents(headline.querySelector(".lines-rest")!);
          const text = [...range.getClientRects()].map((line) => line.width);
          const copy = [...headline.querySelectorAll("[data-line]")].map((line) => line.getBoundingClientRect().width);
          const even = text.length === copy.length && text.every((width, index) => Math.abs(width - copy[index]!) < 2);
          return even ? [] : [headline.querySelector(".lines-rest")!.textContent];
        }),
      );
    await expect.poll(uneven).toEqual([]);
  });

  test("paper gets the finished page, with no door half open", async ({ page, isMobile }) => {
    test.skip(isMobile, "paper is the same size everywhere");
    await page.goto("/");
    await expect(page.locator(".lines-open").first()).toBeAttached();
    await page.emulateMedia({ media: "print" });
    for (const door of await page.locator("#work .room, .portrait").all()) await expect(door).toHaveCSS("clip-path", "none");
    for (const heading of await page.locator("main .lines-rest").all()) await expect(heading).toHaveCSS("opacity", "1");
    await expect(page.locator(".lines-open").first()).toBeHidden();
    await expect(page.locator("#experience .timeline")).toBeVisible();
    await expect(page.locator(".walk-view")).toBeHidden();
  });

  test("a machine without a graphics card keeps the drawings", async ({ page }) => {
    await page.goto("/");
    await page.waitForTimeout(3000);
    await expect(page.locator(".lake canvas")).toHaveCount(0);
    await expect(page.locator(".voyage > .lake .lake-still")).toBeVisible();
    await page.locator(".walk-view").evaluate((view) => view.scrollIntoView({ behavior: "instant" }));
    await expect(page.locator(".walk-view .lake-still")).toBeInViewport();
  });

  test("the 3D scene starts, draws and stops when motion is switched off", async ({ page, problems }) => {
    test.setTimeout(60_000);
    // Test machines draw in software, which the site normally declines. Hide that here, and keep the picture small.
    await page.setViewportSize({ width: 800, height: 600 });
    await page.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: object) {
        return getContext.call(this, type as "webgl2", { ...options, failIfMajorPerformanceCaveat: false });
      } as typeof getContext;
      const getParameter = WebGL2RenderingContext.prototype.getParameter;
      WebGL2RenderingContext.prototype.getParameter = function (name: number) {
        return name === 0x9246 ? "Test GPU" : (getParameter.call(this, name) as unknown);
      };
    });
    await page.goto("/");
    await expect(page.locator(".voyage > .lake[data-live]")).toBeVisible({ timeout: 30_000 });
    await expect(page.locator(".voyage > .lake canvas")).toBeVisible();
    await page.getByRole("contentinfo").getByRole("button", { name: "Reduce motion" }).click();
    await expect(page.locator(".lake canvas")).toHaveCount(0);
    // Software drawing makes the browser complain about speed, nothing else.
    expect(problems.splice(0).filter((text) => !/GPU stall|GL Driver|software WebGL/i.test(text))).toEqual([]);
  });
});

test("the recruiter summary prints on one page", async ({ page, isMobile }) => {
  test.skip(isMobile, "paper is the same size everywhere");
  await page.goto("/hire");
  const pdf = await page.pdf({ format: "A4" });
  expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)).toHaveLength(1);
});

test("the home page prints as black text on white paper", async ({ page, isMobile }) => {
  test.skip(isMobile, "paper is the same size everywhere");
  await page.goto("/");
  await page.emulateMedia({ media: "print" });
  for (const lake of await page.locator(".lake").all()) await expect(lake).toBeHidden();
  for (const room of await page.locator("#work .room").all()) {
    const colors = await room.evaluate((element) => [getComputedStyle(element).backgroundColor, getComputedStyle(element).color]);
    expect(colors).toEqual(["rgb(255, 255, 255)", "rgb(0, 0, 0)"]);
  }
  // The lake picture once left every sheet empty, in a file of a few kilobytes.
  expect((await page.pdf({ format: "A4" })).length).toBeGreaterThan(100_000);
});
