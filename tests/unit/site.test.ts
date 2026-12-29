import { describe, expect, it, vi } from "vitest";
import { pageMetadata } from "@/lib/metadata";
import { graph, personSchema, projectSchema, websiteSchema } from "@/lib/schema";
import { projects } from "@/data/projects";
import { formatDay, plural } from "@/lib/format";

describe("page metadata", () => {
  const meta = pageMetadata({ title: "T", description: "D", path: "/about" });
  it("names a canonical address and a share image", () => {
    expect(meta.alternates?.canonical).toBe("/about");
    expect(meta.openGraph?.images).toEqual([expect.objectContaining({ url: "/opengraph-image", width: 1200, height: 630 })]);
  });
  it("leaves the image to routes that draw their own", () => {
    expect(pageMetadata({ title: "T", description: "D", path: "/x", ownImage: true }).openGraph).not.toHaveProperty("images");
  });
  it("hides drafts from search engines", () => {
    expect(pageMetadata({ title: "T", description: "D", path: "/x", noindex: true }).robots).toEqual({ index: false, follow: false });
  });
});

describe("structured data", () => {
  it("shares no phone number, email or street address", () => {
    const text = JSON.stringify(graph(personSchema(), websiteSchema(), ...projects.map(projectSchema)));
    expect(text).not.toMatch(/telephone|"email"|streetAddress|postalCode|@gmail/);
  });
  it("only calls a project source code when the source is public", () => {
    for (const project of projects) {
      const schema = projectSchema(project);
      expect(schema["@type"]).toBe(project.links.source ? "SoftwareSourceCode" : "CreativeWork");
    }
  });
});

describe("security headers", () => {
  const load = async (env: Record<string, string>) => {
    vi.resetModules();
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    const { default: config } = await import("../../next.config");
    const [rule] = await config.headers!();
    return Object.fromEntries(rule!.headers.map(({ key, value }) => [key, value]));
  };
  it("locks the page to its own origin", async () => {
    const headers = await load({ NODE_ENV: "production", NEXT_PUBLIC_ADSENSE_CLIENT: "ca-pub-1234567890", NEXT_PUBLIC_ADSENSE_SLOT_CONTENT: "" });
    const policy = headers["Content-Security-Policy"]!;
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("frame-src 'none'");
    expect(policy).not.toContain("unsafe-eval");
    expect(policy).not.toMatch(/google|doubleclick|https:/);
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Referrer-Policy"]).toBeTruthy();
  });
  it("adds Google's hosts only when an ad unit is configured", async () => {
    const headers = await load({ NODE_ENV: "production", NEXT_PUBLIC_ADSENSE_CLIENT: "ca-pub-1234567890", NEXT_PUBLIC_ADSENSE_SLOT_CONTENT: "42" });
    expect(headers["Content-Security-Policy"]).toContain("googlesyndication.com");
  });
});

it("formats dates and counts", () => {
  expect(formatDay("2026-12-24")).toBe("24 Dec 2026");
  expect(plural(1, "article")).toBe("1 article");
  expect(plural(2, "reply", "replies")).toBe("2 replies");
});
