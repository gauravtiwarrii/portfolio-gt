import { profile } from "@/data/profile";
import { expect, test } from "./support";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command palette" })).toBeVisible();
});

test("searches, moves with arrows and opens with Enter", async ({ page }) => {
  const input = page.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("bronze");
  const selected = page.getByRole("option", { selected: true });
  await expect(selected).toHaveText(/View PyLake/);
  await input.fill("");
  await expect(selected).toHaveText(/Go to Home/);
  await page.keyboard.press("ArrowUp");
  const last = await page.getByRole("option").count();
  await expect(page.getByRole("option").nth(last - 1)).toHaveAttribute("aria-selected", "true");
  await expect(selected).toBeInViewport();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(selected).toHaveText(/About Me/);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/about");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("forgives typing mistakes in order, not nonsense", async ({ page }) => {
  await page.getByRole("combobox").fill("invstq");
  await expect(page.getByRole("option").first()).toHaveText(/InvestIQ/);
  await page.getByRole("combobox").fill("zzzz");
  await expect(page.getByRole("option")).toHaveCount(0);
  await page.getByRole("button", { name: "Ask the assistant" }).click();
  await expect(page.getByRole("dialog", { name: "Ask Gaurav" })).toBeVisible();
  await expect(page.getByRole("log", { name: "Conversation" })).toContainText("zzzz");
});

test("closes on Escape, on the shortcut and on the backdrop", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Control+k");
  await expect(dialog).toBeHidden();
  const button = page.getByRole("button", { name: "Open command palette" });
  await button.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(8, 400);
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test("runs actions and says what happened", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const dialog = page.getByRole("dialog", { name: "Command palette" });
  await page.getByRole("combobox").fill("copy email");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("status")).toHaveText("Email address copied");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(profile.email);

  const before = await page.locator("html").getAttribute("data-theme");
  await page.getByRole("combobox").fill("toggle theme");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("status")).toHaveText(before === "dark" ? "Light theme on" : "Dark theme on");
  await expect(page.locator("html")).toHaveAttribute("data-theme", before === "dark" ? "light" : "dark");

  const download = page.waitForEvent("download");
  await page.getByRole("combobox").fill("resume data");
  await page.keyboard.press("Enter");
  expect((await download).suggestedFilename()).toBe("Gaurav-Tiwari-Data-Engineer-Resume.pdf");
});
