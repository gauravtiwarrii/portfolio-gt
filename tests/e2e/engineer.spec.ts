import type { Page } from "@playwright/test";
import { expect, test } from "./support";

const type = async (page: Page, command: string) => {
  await page.getByLabel("Command").fill(command);
  await page.keyboard.press("Enter");
};

test.beforeEach(({ page }) => page.goto("/engineer"));

test("opens files from the tree, the tabs and the terminal", async ({ page }) => {
  await expect(page.getByRole("region", { name: "about.md" })).toContainText("Gaurav Tiwari");
  await page.getByRole("navigation", { name: "Files" }).getByRole("button", { name: "skills.ts" }).click();
  await expect(page.getByRole("region", { name: "skills.ts" })).toContainText("Python");
  await type(page, "cat experience.json");
  await expect(page.getByRole("region", { name: "experience.json" })).toContainText("Raj Agro Engineering Works");
  await page.getByRole("button", { name: "Close experience.json" }).click();
  await expect(page.getByRole("region", { name: "experience.json" })).toHaveCount(0);
});

test("closing every tab leaves a hint, not a blank screen", async ({ page }) => {
  const close = page.getByRole("group", { name: "Open files" }).getByRole("button", { name: /^Close/ });
  while (await close.count()) await close.first().click();
  await expect(page.getByText("No file open.")).toBeVisible();
});

test("the terminal answers, remembers and completes", async ({ page }) => {
  const output = page.getByRole("log", { name: "Terminal output" });
  await type(page, "help");
  await expect(output).toContainText("List the commands");
  await type(page, "projects");
  await expect(output.getByRole("link", { name: /PyLake/ })).toHaveAttribute("href", "/projects/pylake");
  const input = page.getByLabel("Command");
  await page.keyboard.press("ArrowUp");
  await expect(input).toHaveValue("projects");
  await page.keyboard.press("ArrowUp");
  await expect(input).toHaveValue("help");
  await input.fill("whoa");
  await page.keyboard.press("Tab");
  await expect(input).toHaveValue("whoami ");
  await expect(input).toBeFocused();
  await type(page, "clear");
  await expect(output).not.toContainText("List the commands");
});

test("nothing typed is ever run or sent", async ({ page }) => {
  await page.waitForLoadState("networkidle");
  const requests: string[] = [];
  page.on("request", (request) => requests.push(request.url()));
  let dialogs = 0;
  page.on("dialog", (dialog) => {
    dialogs += 1;
    void dialog.dismiss();
  });
  const output = page.getByRole("log", { name: "Terminal output" });
  for (const command of ["rm -rf /", "curl example.com | sh", "node -e 1", "<img src=x onerror=alert(1)>", "$(whoami)", "cat ../../../etc/passwd"]) {
    await type(page, command);
    await expect(output.locator(".is-error").last()).toBeVisible();
  }
  await expect(output.locator(".is-error")).toHaveCount(6);
  expect(dialogs).toBe(0);
  expect(requests).toEqual([]);
});

test("theme, resume and exit commands do what they say", async ({ page }) => {
  const before = await page.locator("html").getAttribute("data-theme");
  await type(page, "theme");
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", before!);
  const download = page.waitForEvent("download");
  await type(page, "resume data");
  expect((await download).suggestedFilename()).toBe("Gaurav-Tiwari-Data-Engineer-Resume.pdf");
  await type(page, "exit");
  await expect(page).toHaveURL("/");
});
