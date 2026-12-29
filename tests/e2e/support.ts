import { randomInt } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test as base } from "@playwright/test";
import { caseStudyProjects } from "@/data/projects";

/** Every page a visitor can open. routes.spec.ts checks this list against the sitemap. */
export const pages = [
  "/",
  "/about",
  "/projects",
  ...caseStudyProjects.map((project) => `/projects/${project.slug}`),
  "/blog",
  "/blog/etl-pipelines-work",
  "/blog/the-unsung-heroes-of-tech-what-actually-is-data-engineering",
  "/contact",
  "/hire",
  "/engineer",
  "/privacy-policy",
  "/cookie-policy",
  "/terms",
  "/disclaimer",
];

const octet = () => randomInt(1, 255);

export const test = base.extend<{ problems: string[] }>({
  // A new visitor for every test, so one test's rate limits never reach another.
  extraHTTPHeaders: async ({}, run) => {
    await run({ "x-forwarded-for": `10.${octet()}.${octet()}.${octet()}` });
  },
  // Any console message, script error or failed request fails the test.
  problems: [
    async ({ page }, run) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error" || message.type() === "warning") problems.push(message.text());
      });
      page.on("pageerror", (error) => problems.push(String(error)));
      page.on("response", (response) => {
        if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
      });
      await run(problems);
      expect(problems, "console messages, script errors and failed requests").toEqual([]);
    },
    { auto: true },
  ],
});

/** WCAG 2.2 A and AA, plus axe's own good-practice rules. */
export async function expectAccessible(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  expect(
    violations.map((item) => `${item.id}: ${item.nodes.map((node) => `${node.target.join(" ")} (${node.failureSummary?.split("\n")[1]?.trim()})`).join("; ")}`),
  ).toEqual([]);
}

export const setTheme = (page: Page, theme: "dark" | "light") =>
  page.addInitScript((value) => localStorage.setItem("gt-theme", value), theme);

export { expect };

/** Holds the fonts back, as a slow connection does. Call what it returns to let them arrive. */
export async function holdFonts(page: Page) {
  let release = () => {};
  const late = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\.woff2/, async (route) => {
    await late;
    await route.continue();
  });
  return async () => {
    release();
    await page.evaluate(() => document.fonts.ready);
    await page.unroute(/\.woff2/);
  };
}
