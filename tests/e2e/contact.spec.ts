import type { Page } from "@playwright/test";
import { profile } from "@/data/profile";
import { expect, test } from "./support";

const MOCK = `http://localhost:${Number(process.env.E2E_PORT ?? 3210) + 1}`;
const message = "I'd like to talk about a data engineering internship.";

async function fill(page: Page, subject: string) {
  await page.getByLabel("Name").fill("Test Person");
  await page.getByLabel("Email", { exact: true }).fill("person@example.com");
  await page.getByText("Internship", { exact: true }).click();
  await page.getByLabel("Subject").fill(subject);
  await page.getByLabel("Message").fill(message);
  // The server refuses forms completed faster than a person could.
  await page.waitForTimeout(2100);
}
const send = (page: Page) => page.getByRole("button", { name: "Send message" }).click();

test.beforeEach(({ page }) => page.goto("/contact"));

test("says what is missing next to each field", async ({ page }) => {
  await send(page);
  const main = page.getByRole("main");
  for (const text of ["Enter your name.", "Enter an email address like", "Choose what this is about.", "Enter a subject", "Write at least 20 characters"]) {
    await expect(main.getByText(text)).toBeVisible();
  }
  const name = page.getByLabel("Name");
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toHaveAccessibleDescription("Enter your name.");
  await name.fill("Test Person");
  await expect(main.getByText("Enter your name.")).toBeHidden();
});

test("leaving a field empty doesn't move the button away from the click", async ({ page }) => {
  await page.getByLabel("Name").click();
  await page.waitForLoadState("networkidle");
  await send(page);
  await expect(page.getByRole("main").getByText("Write at least 20 characters")).toBeVisible();
});

test("reports success only after the email service accepts it", async ({ page, request }) => {
  const subject = `Browser test ${Date.now()}`;
  await fill(page, subject);
  await send(page);
  await expect(page.getByText("Sent. Thank you, Test.")).toBeVisible();

  const sent = (await (await request.get(`${MOCK}/sent`)).json()) as { subject: string; to: string[]; reply_to: string; text: string }[];
  const email = sent.find((item) => item.subject.includes(subject));
  expect(email).toMatchObject({ subject: `[Portfolio] Internship: ${subject}`, reply_to: "person@example.com" });
  expect(email?.text).toContain(message);
});

test("admits a failure, keeps the text and offers email instead", async ({ page, problems }) => {
  await fill(page, `FAIL ${Date.now()}`);
  await send(page);
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toContainText("Your message wasn't sent.");
  await expect(alert).toBeFocused();
  await expect(page.getByLabel("Message")).toHaveValue(message);
  const draft = await alert.getByRole("link", { name: "Open this message in my email app" }).getAttribute("href");
  expect(draft).toContain(`mailto:${profile.email}?subject=FAIL`);
  await expect(page.getByText("Sent. Thank you")).toHaveCount(0);
  expect(problems.splice(0).every((text) => text.includes("502"))).toBe(true);
});

test("never claims success when the connection drops", async ({ page, problems }) => {
  await fill(page, "Offline");
  await page.route("**/api/contact", (route) => route.abort());
  await send(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText("the connection dropped");
  await expect(page.getByText("Sent. Thank you")).toHaveCount(0);
  problems.length = 0;
});

test("writes an email draft when no service is set up", async ({ page, problems }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({ status: 503, json: { ok: false, error: "not_configured", message: "This form can't send email yet. Please email me instead." } }),
  );
  await fill(page, "No service");
  await send(page);
  await expect(page.getByRole("main").getByRole("alert")).toContainText("can't send email yet");
  await expect(page.getByRole("button", { name: "Open in my email app" })).toBeVisible();
  problems.length = 0;
});

test("scripts and other websites are turned away", async ({ request }) => {
  const body = { name: "Bot", email: "bot@example.com", opportunity: "Internship", subject: "Spam", message, website: "", elapsed: 9000 };
  const post = (data: object, headers = {}) => request.post("/api/contact", { data, headers });
  expect((await post({ ...body, website: "http://spam.example" })).status()).toBe(400);
  expect((await post({ ...body, elapsed: 10 })).status()).toBe(400);
  expect((await post({ ...body, subject: "a\r\nBcc: x@example.com" })).status()).toBe(422);
  expect((await post(body, { "sec-fetch-site": "cross-site" })).status()).toBe(403);
});
