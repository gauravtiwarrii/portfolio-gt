import { existsSync, readFileSync, rmSync } from "node:fs";
import type { Page } from "@playwright/test";
import { expect, expectAccessible, test } from "./support";

const SLUG = "browser-test-article";
const FILE = `content/blogs/${SLUG}.md`;
const body = "This paragraph only exists while a browser test runs. ".repeat(40);

async function signIn(page: Page, password = "e2e-password") {
  await page.goto("/admin/login");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe.configure({ mode: "serial" });
test.afterAll(() => rmSync(FILE, { force: true }));

test("stays closed without a real session", async ({ page, context, baseURL }) => {
  for (const path of ["/admin", "/admin/new", "/admin/edit/etl-pipelines-work"]) {
    await page.goto(path);
    await expect(page).toHaveURL("/admin/login");
  }
  for (const [name, value] of [["admin_session", "1"], ["gt-admin", "1"], ["gt-admin", "9999999999.abc.def"]] as const) {
    await context.addCookies([{ name, value, url: baseURL! }]);
    await page.goto("/admin");
    await expect(page).toHaveURL("/admin/login");
    expect((await context.request.get("/api/admin/posts")).status()).toBe(401);
  }
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("refuses a wrong password and says so", async ({ page, problems }) => {
  await signIn(page, "wrong");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(/password/i);
  await expect(page).toHaveURL("/admin/login");
  expect(problems.splice(0).every((text) => text.includes("401"))).toBe(true);
});

test("writes, publishes, protects and deletes an article", async ({ page, request, problems }) => {
  await signIn(page);
  await expect(page).toHaveURL("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/\d+ articles/);
  await expectAccessible(page);

  // Write a draft.
  await page.getByRole("link", { name: "New article" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.locator(".field-error").first()).toBeVisible();
  await page.getByLabel("Title").fill('Browser test: "article"');
  await page.getByLabel(/^Address/).fill(SLUG);
  await page.getByLabel(/^Summary/).fill("Written by a browser test and deleted again a moment later.");
  await page.getByLabel(/^Tags/).fill("Testing");
  await page.getByRole("textbox", { name: /^Article/ }).fill(`## A heading\n\n${body}`);
  await expect(page.getByRole("region", { name: "Article preview" }).getByRole("heading", { name: "A heading" })).toBeVisible();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Control+s");
  await expect(page).toHaveURL(`/admin/edit/${SLUG}`);
  expect(readFileSync(FILE, "utf8")).toContain("draft: true");
  expect((await request.get(`/blog/${SLUG}`)).status()).toBe(404);

  // Publish it.
  await page.getByLabel("Keep as a draft").uncheck();
  await expect(page.getByText("Saving makes this public.")).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect.poll(async () => (await request.get(`/blog/${SLUG}`)).status()).toBe(200);
  await expect.poll(async () => (await request.get("/blog")).text()).toContain(SLUG);

  // A copy opened earlier must not overwrite newer work.
  const other = await page.context().newPage();
  await other.goto(`/admin/edit/${SLUG}`);
  await other.getByLabel("Title").fill("Newer title");
  await other.getByRole("button", { name: "Save" }).click();
  await expect(other.getByText("Saved", { exact: true })).toBeVisible();
  await other.close();
  await page.getByLabel("Title").fill("Older title");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("This file changed since you opened it.")).toBeVisible();
  expect(readFileSync(FILE, "utf8")).toContain("Newer title");
  expect(problems.splice(0).every((text) => text.includes("409"))).toBe(true);

  // Delete it, after a second thought.
  page.on("dialog", (dialog) => void dialog.accept());
  await page.goto("/admin");
  await page.getByRole("button", { name: "Delete Newer title" }).click();
  await expect(page.getByRole("button", { name: "Keep it" })).toBeFocused();
  await expectAccessible(page, "dialog[open]");
  await page.getByRole("button", { name: "Keep it" }).click();
  expect(existsSync(FILE)).toBe(true);
  await page.getByRole("button", { name: "Delete Newer title" }).click();
  await page.getByRole("button", { name: "Delete article" }).click();
  await expect(page.getByRole("link", { name: "Newer title" })).toHaveCount(0);
  expect(existsSync(FILE)).toBe(false);
  await expect.poll(async () => (await request.get(`/blog/${SLUG}`)).status()).toBe(404);

  // Leave.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/admin/login");
  await page.goto("/admin");
  await expect(page).toHaveURL("/admin/login");
});
