import { readFileSync } from "node:fs";
import { resumeFileName, resumes } from "@/data/profile";
import { expect, pages, test } from "./support";

for (const path of pages) {
  test(`${path} is complete`, async ({ page, request }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(/Gaurav Tiwari/);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("img:not([alt])")).toHaveCount(0);

    const content = (selector: string) => page.locator(selector).getAttribute("content");
    const description = (await content('meta[name="description"]')) ?? "";
    expect(description.length).toBeGreaterThan(50);
    expect(description.length).toBeLessThanOrEqual(200);

    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(canonical!).pathname).toBe(path);
    expect(await content('meta[property="og:url"]')).toBe(canonical);

    // The tag names the real domain. Ask this server for the same picture.
    const image = new URL((await content('meta[property="og:image"]'))!);
    expect(await content('meta[name="twitter:image"]')).toBe(image.href);
    expect((await request.get(image.pathname + image.search)).headers()["content-type"]).toBe("image/png");

    for (const block of await page.locator('script[type="application/ld+json"]').allTextContents()) {
      expect(JSON.parse(block)).toMatchObject({ "@context": "https://schema.org" });
    }
  });
}

test("titles and descriptions are never repeated", async ({ request }) => {
  const titles = new Map<string, string>();
  for (const path of pages) {
    const html = await (await request.get(path)).text();
    for (const pattern of [/<title>(.*?)<\/title>/, /<meta name="description" content="(.*?)"/]) {
      const text = html.match(pattern)![1]!;
      expect(titles.get(text), `${path} repeats "${text}"`).toBeUndefined();
      titles.set(text, path);
    }
  }
});

test("every internal link and anchor leads somewhere", async ({ request }) => {
  const seen = new Map<string, string>();
  const read = async (path: string) => {
    if (!seen.has(path)) {
      const response = await request.get(path);
      seen.set(path, response.ok() ? await response.text() : "");
    }
    return seen.get(path)!;
  };
  const links = new Map<string, string>();
  for (const path of pages) {
    for (const [, href] of (await read(path)).matchAll(/<a[^>]*? href="([/#][^"]*)"/g)) {
      links.set(new URL(href!.replaceAll("&amp;", "&"), `http://x${path}`).href.slice("http://x".length), path);
    }
  }
  expect(links.size).toBeGreaterThan(40);
  for (const [link, from] of links) {
    const [path = "", hash] = link.split("#");
    const html = await read(path);
    expect(html, `${link}, linked from ${from}`).not.toBe("");
    if (hash) expect(html, `#${hash}, linked from ${from}`).toContain(`id="${hash}"`);
  }
});

test("the sitemap lists every page and no draft", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const listed = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => new URL(url!).pathname);
  expect(listed.toSorted()).toEqual(pages.toSorted());
});

test("drafts and unknown addresses are not found", async ({ page, request, problems }) => {
  for (const path of ["/blog/building-pylake-from-scratch", "/blog/nope", "/projects/nope", "/nope"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  await page.goto("/nope");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This page was rejected at Bronze.");
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  await page.getByRole("main").getByRole("link", { name: "Back to the start" }).click();
  await expect(page).toHaveURL("/");
  expect(problems.splice(0).every((text) => text.includes("404"))).toBe(true);
});

test("feeds, icons and old addresses still answer", async ({ request }) => {
  for (const [path, type] of [
    ["/robots.txt", "text/plain"],
    ["/ads.txt", "text/plain"],
    ["/rss.xml", "application/rss+xml"],
    ["/manifest.webmanifest", "application/manifest+json"],
    ["/favicon.ico", "image/x-icon"],
    ["/icon.svg", "image/svg+xml"],
    ["/apple-icon.png", "image/png"],
    ["/api/og?title=Old", "image/png"],
    ["/api/github", "application/json"],
  ] as const) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()["content-type"], path).toContain(type);
  }
});

// The GATE study site had this domain first. Its pages moved to an address of their own.
test("old GATE links lead to the GATE site", async ({ request }) => {
  for (const [path, target] of [
    ["/ml-guide", "/ml-guide"],
    ["/topics/deep-learning?from=mail", "/topics/deep-learning?from=mail"],
    ["/learn/ai", "/learn/ai"],
    ["/gate-ml-practice.html", "/gate-ml-practice.html"],
    ["/about/index.html", "/about"],
    ["/index.html", "/"],
  ] as const) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(308);
    expect(new URL(response.headers().location!).href, path).toBe(`https://gate.hellogaurav.me${target}`);
  }
});

test("security headers are on every response", async ({ request }) => {
  for (const path of ["/", "/api/chat", "/resume.pdf", "/nope"]) {
    const headers = (await request.get(path)).headers();
    expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"], path).not.toContain("unsafe-eval");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["x-powered-by"], path).toBeUndefined();
  }
});

// Vercel names a file after its address, and browsers prefer that to the name in the link.
test("the server sends the resumes under their full names", async ({ request }) => {
  for (const resume of resumes) {
    const headers = (await request.get(resume.href)).headers();
    expect(headers["content-type"]).toBe("application/pdf");
    expect(headers["content-disposition"]).toBe(`inline; filename="${resumeFileName(resume)}"`);
  }
});

// Every place that offers the resumes. A menu can be covered by what comes after it.
for (const [path, place] of [["/", "#top"], ["/", "#about"], ["/about", "#about"], ["/hire", "main"]] as const) {
  test(`both resumes download from ${path} ${place}`, async ({ page }) => {
    await page.goto(path);
    for (const track of ["Data Engineer", "Software Engineer"]) {
      await page.locator(place).getByRole("button", { name: "Download Resume" }).click();
      const download = page.waitForEvent("download");
      await page.locator(place).getByRole("link", { name: new RegExp(`^${track}`) }).click();
      const file = await download;
      expect(file.suggestedFilename()).toBe(`Gaurav-Tiwari-${track.replace(" ", "-")}-Resume.pdf`);
      expect(readFileSync(await file.path()).subarray(0, 5).toString()).toBe("%PDF-");
    }
  });
}
