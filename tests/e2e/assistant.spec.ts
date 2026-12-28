import type { Page } from "@playwright/test";
import { expect, holdFonts, test } from "./support";

const launcher = (page: Page) => page.getByRole("button", { name: "Ask Gaurav: open the assistant" });

const open = async (page: Page) => {
  await page.goto("/");
  await launcher(page).click();
  const chat = page.getByRole("dialog", { name: "Ask Gaurav" });
  await expect(chat.locator(".chat-suggestion").first()).toBeVisible();
  return chat;
};
const ask = async (page: Page, question: string) => {
  await page.getByLabel("Your question").fill(question);
  await page.keyboard.press("Enter");
};

test("the button makes room while someone reads on, and comes back when they turn around", async ({ page, isMobile }) => {
  test.skip(!isMobile, "wide windows have room for it next to the text");
  await page.goto("/projects/pylake");
  await expect(launcher(page)).toBeInViewport();
  const scroll = (top: number) => page.evaluate((by) => scrollBy({ top: by, behavior: "instant" }), top);
  await scroll(900);
  await expect(launcher(page)).not.toBeInViewport();
  await scroll(-120);
  await expect(launcher(page)).toBeInViewport();
  await scroll(600);
  await expect(launcher(page)).not.toBeInViewport();
  await launcher(page).focus();
  await expect(launcher(page)).toBeInViewport({ ratio: 1 });
});

test("the button never lies on the floor links of the opening", async ({ page, isMobile }) => {
  test.skip(!isMobile, "wide windows have room for it next to the links");
  const expectApart = async (when: string) => {
    const button = (await launcher(page).boundingBox())!;
    for (const words of await page.locator(".floor-key :is(p, a)").all()) {
      const box = (await words.boundingBox())!;
      const apart = box.x + box.width <= button.x || box.y + box.height <= button.y || box.y >= button.y + button.height;
      expect(apart, `${when}: ${await words.innerText()}`).toBe(true);
    }
  };
  for (const [width, height] of [[360, 800], [390, 844], [412, 839], [412, 915], [430, 932]] as const) {
    // The font comes last, when the button already has its place. It can wrap the text above the links differently.
    const arrive = await holdFonts(page);
    await page.setViewportSize({ width, height });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(launcher(page)).toHaveAttribute("data-start");
    await expectApart(`${width}×${height}, before the font`);
    await arrive();
    await expect(() => expectApart(`${width}×${height}`)).toPass({ timeout: 3_000 });
  }
});

test.describe("without an AI model", () => {
  test("says so, and still answers from the site", async ({ page }) => {
    const chat = await open(page);
    await expect(chat).toContainText("Site search. No AI model is connected.");
    await ask(page, "Does he know LangGraph?");
    const log = page.getByRole("log", { name: "Conversation" });
    await expect(log).toContainText("InvestIQ");
    await log.getByRole("link", { name: "InvestIQ" }).first().click();
    await expect(page).toHaveURL("/projects/investiq");
    await expect(chat).toBeHidden();
  });

  test("answers every suggested question and can start over", async ({ page }) => {
    const chat = await open(page);
    const questions = await chat.locator(".chat-suggestion").allInnerTexts();
    expect(questions.length).toBeGreaterThan(3);
    for (const question of questions) {
      await ask(page, question);
      await expect(chat.locator(".chat-answer").last()).not.toBeEmpty();
      await expect(chat.locator(".chat-answer").last()).not.toContainText("couldn't find");
    }
    await chat.getByRole("button", { name: "Clear this conversation" }).click();
    await expect(chat.locator(".chat-suggestion")).toHaveCount(questions.length);
  });

  test("admits what it doesn't know", async ({ page }) => {
    const chat = await open(page);
    await ask(page, "What is his salary and home address?");
    await expect(chat.locator(".chat-answer")).toContainText("isn't something this site shares");
    await ask(page, "Who will win the cricket match?");
    await expect(chat.locator(".chat-answer").last()).toContainText("I won't guess");
  });
});

test.describe("with an AI model", () => {
  const connect = (page: Page, answer: Parameters<Page["route"]>[1]) =>
    page.route("**/api/chat", (route, request) =>
      request.method() === "GET" ? route.fulfill({ json: { mode: "ai" } }) : answer(route, request),
    );

  test("labels itself, streams an answer and blocks unknown links", async ({ page }) => {
    let body: unknown;
    await connect(page, (route, request) => {
      body = request.postDataJSON();
      const lines = [{ text: "He built [PyLake](/projects/pylake) and " }, { text: "**InvestIQ**. [Bad](https://evil.example)" }, { done: true }];
      return route.fulfill({ contentType: "application/x-ndjson", body: lines.map((line) => `${JSON.stringify(line)}\n`).join("") });
    });
    const chat = await open(page);
    await expect(chat).toContainText("An AI assistant, not Gaurav. It can be wrong.");
    await expect(chat).toContainText("Questions go to an AI provider");
    await ask(page, "What did he build?");
    await expect(chat.locator(".chat-answer")).toContainText("He built PyLake and InvestIQ.");
    await expect(chat.locator(".chat-answer a")).toHaveCount(1);
    expect(body).toEqual({ messages: [{ role: "user", content: "What did he build?" }] });
  });

  test("falls back to site search when the provider fails", async ({ page, problems }) => {
    await connect(page, (route) => route.fulfill({ status: 502, json: { error: "The assistant didn't answer." } }));
    const chat = await open(page);
    await ask(page, "Tell me about PyLake");
    await expect(chat.locator(".chat-answer")).toContainText("This is a site search result instead.");
    await expect(chat.locator(".chat-answer")).toContainText("lakehouse");
    problems.length = 0;
  });

  test("can be stopped", async ({ page }) => {
    await connect(page, () => undefined);
    const chat = await open(page);
    await ask(page, "Take your time");
    await chat.getByRole("button", { name: "Stop the answer" }).click();
    await expect(chat.locator(".chat-answer")).toContainText("Stopped.");
    await expect(chat.getByRole("button", { name: "Send question" })).toBeVisible();
  });
});
