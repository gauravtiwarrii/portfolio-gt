import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type * as Blog from "@/lib/blog";

const jar = vi.hoisted(() => ({ token: undefined as string | undefined }));
const folder = vi.hoisted(() => ({ path: "" }));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (jar.token ? { value: jar.token } : undefined) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/blog", async (original) => {
  folder.path = mkdtempSync(join(tmpdir(), "gt-posts-"));
  return { ...(await original<typeof Blog>()), POSTS_DIR: folder.path };
});

const { createSession, passwordMatches, SESSION_SECONDS, verifySession } = await import("@/lib/admin/session");
const { readPost, whenFree } = await import("@/lib/admin/posts");
const login = await import("@/app/api/admin/login/route");
const list = await import("@/app/api/admin/posts/route");
const single = await import("@/app/api/admin/posts/[slug]/route");

const PASSWORD = "correct horse battery staple";
let visitor = 0;

function request(method: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/admin", {
    method,
    headers: { "sec-fetch-site": "same-origin", "x-forwarded-for": `10.0.0.${visitor}`, ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const on = (slug: string) => ({ params: Promise.resolve({ slug }) });
const article = { slug: "hello-world", title: "Hello", excerpt: "Hi", date: "2026-12-28", tags: ["One"], draft: true, body: "Text" };

beforeEach(() => {
  visitor += 1;
  vi.stubEnv("ADMIN_PASSWORD", PASSWORD);
  vi.stubEnv("ADMIN_SESSION_SECRET", "");
  vi.stubEnv("VERCEL", "");
  jar.token = undefined;
});
afterAll(() => rmSync(folder.path, { recursive: true, force: true }));

describe("sessions", () => {
  it("accepts its own token until it expires", () => {
    const now = Date.now();
    const token = createSession(now)!;
    expect(verifySession(token, now)).toBe(true);
    expect(verifySession(token, now + (SESSION_SECONDS + 1) * 1000)).toBe(false);
  });

  it("refuses anything made up or changed", () => {
    const token = createSession()!;
    const [expiry, nonce, signature] = token.split(".");
    for (const fake of [undefined, "", "1", "true", `${expiry}.${nonce}.`, `${Number(expiry) + 999}.${nonce}.${signature}`, `${token}x`, token.replace(/.$/, (c) => (c === "A" ? "E" : "A"))]) {
      expect(verifySession(fake), String(fake)).toBe(false);
    }
  });

  it("ends every session when the password or secret changes", () => {
    const token = createSession()!;
    vi.stubEnv("ADMIN_SESSION_SECRET", "rotated");
    expect(verifySession(token)).toBe(false);
    vi.stubEnv("ADMIN_SESSION_SECRET", "");
    vi.stubEnv("ADMIN_PASSWORD", "another password");
    expect(verifySession(token)).toBe(false);
  });

  it("is switched off without a password", () => {
    const token = createSession()!;
    vi.stubEnv("ADMIN_PASSWORD", "");
    expect(createSession()).toBeNull();
    expect(verifySession(token)).toBe(false);
    expect(passwordMatches("")).toBe(false);
  });
});

// Nothing stands in front of the admin area, so a page or endpoint that forgets to ask is open to everyone.
describe("every way in", () => {
  // Git may have checked the files out with Windows line endings.
  const read = (path: string) => readFileSync(path, "utf8").replaceAll("\r\n", "\n");

  it("asks for a session before a page does anything else", () => {
    const files = globSync("src/app/admin/**/{page,layout}.tsx").map((path) => path.replaceAll("\\", "/"));
    const open = files.filter((path) => !path.includes("/(signed-in)/")).sort();
    expect(open).toEqual(["src/app/admin/layout.tsx", "src/app/admin/login/page.tsx"]);
    const closed = files.filter((path) => !open.includes(path));
    expect(closed.length).toBeGreaterThanOrEqual(4);
    for (const path of closed) expect(read(path), path).toMatch(/export default async function \w+\(.*\) \{\n  await requireAdmin\(\);\n/);
  });

  it("asks for a session before an endpoint does anything else", () => {
    const routes = globSync("src/app/api/admin/**/route.ts").filter((path) => !/login|logout/.test(path));
    expect(routes.length).toBeGreaterThanOrEqual(2);
    for (const route of routes) {
      const source = read(route);
      const handlers = source.match(/export async function (GET|POST|PUT|PATCH|DELETE)\b/g) ?? [];
      const asked = source.match(/export async function \w+\(request: Request.*\) \{\n(?:  const refusal = await refuse\(request\);\n  if \(refusal\) return refusal;\n|  return \(await refuse\(request\)\) \?\? )/g) ?? [];
      expect(handlers.length, route).toBeGreaterThan(0);
      expect(asked.length, route).toBe(handlers.length);
    }
  });
});

describe("signing in", () => {
  it("sets a cookie scripts can't read", async () => {
    const response = await login.POST(request("POST", { password: PASSWORD }));
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toMatch(/^gt-admin=\d+\.[\w-]+\.[\w-]+; Path=\/; Max-Age=\d+; HttpOnly; SameSite=Strict/);
  });
  it("locks after five wrong passwords, even for the right one", async () => {
    for (let i = 0; i < 5; i += 1) expect((await login.POST(request("POST", { password: "no" }))).status).toBe(401);
    expect((await login.POST(request("POST", { password: PASSWORD }))).status).toBe(429);
  });
  it("refuses other websites and says when it is off", async () => {
    expect((await login.POST(request("POST", { password: PASSWORD }, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    vi.stubEnv("ADMIN_PASSWORD", "");
    expect((await login.POST(request("POST", { password: "" }))).status).toBe(503);
  });
});

describe("managing articles", () => {
  it("does nothing without a session, or with the old site's cookie", async () => {
    for (const token of [undefined, "1"]) {
      jar.token = token;
      expect((await list.GET(request("GET"))).status).toBe(401);
      expect((await list.POST(request("POST", article))).status).toBe(401);
      expect((await single.PUT(request("PUT", article), on("hello-world"))).status).toBe(401);
      expect((await single.DELETE(request("DELETE"), on("hello-world"))).status).toBe(401);
    }
    expect(existsSync(join(folder.path, "hello-world.md"))).toBe(false);
  });

  it("creates, protects, updates and deletes", async () => {
    jar.token = createSession()!;
    const created = await list.POST(request("POST", article));
    expect(created.status).toBe(201);
    const { revision } = (await created.json()) as { revision: string };
    expect(readPost("hello-world")?.post.title).toBe("Hello");

    // A second article can't take the same address.
    expect((await list.POST(request("POST", { ...article, title: "Other" }))).status).toBe(409);
    expect(readPost("hello-world")?.post.title).toBe("Hello");

    const { slug: _slug, ...fields } = article;
    const updated = await single.PUT(request("PUT", { ...fields, title: "Changed", revision }), on("hello-world"));
    expect(updated.status).toBe(200);
    // The same old revision again means someone else saved in between.
    expect((await single.PUT(request("PUT", { ...fields, title: "Lost", revision }), on("hello-world"))).status).toBe(409);
    expect(readFileSync(join(folder.path, "hello-world.md"), "utf8")).toContain("title: Changed");

    expect((await single.DELETE(request("DELETE"), on("hello-world"))).status).toBe(200);
    expect(existsSync(join(folder.path, "hello-world.md"))).toBe(false);
  });

  it("never overwrites a file it can't read", async () => {
    jar.token = createSession()!;
    const broken = "---\ntitle: [unclosed\n---\n\nHours of work";
    writeFileSync(join(folder.path, "broken.md"), broken);
    expect((await list.POST(request("POST", { ...article, slug: "broken" }))).status).toBe(409);
    expect(readFileSync(join(folder.path, "broken.md"), "utf8")).toBe(broken);
  });

  it.each(["../../package", "..", "a/b", "A", "a--b", "a.md", "%2e%2e", "con\0"])("refuses the address %j", async (slug) => {
    jar.token = createSession()!;
    expect(readPost(slug)).toBeNull();
    expect((await list.POST(request("POST", { ...article, slug }))).status).toBe(422);
    expect((await single.DELETE(request("DELETE"), on(slug))).status).toBe(404);
  });

  it("won't edit MDX, which can run code", async () => {
    jar.token = createSession()!;
    writeFileSync(join(folder.path, "live.mdx"), "---\ntitle: Live\ndate: 2026-01-01\n---\n\nText");
    const { slug: _slug, ...fields } = article;
    const response = await single.PUT(request("PUT", { ...fields, revision: readPost("live")!.revision }), on("live"));
    expect(response.status).toBe(422);
  });

  it("waits for a file another program has open, and gives up on real errors", () => {
    const fail = (code: string) => Object.assign(new Error(code), { code });
    let calls = 0;
    whenFree(() => {
      calls += 1;
      if (calls < 4) throw fail("EPERM");
    });
    expect(calls).toBe(4);
    const broken = vi.fn(() => {
      throw fail("ENOSPC");
    });
    expect(() => whenFree(broken)).toThrow("ENOSPC");
    expect(broken).toHaveBeenCalledTimes(1);
  });

  it("explains a read-only host instead of pretending to save", async () => {
    jar.token = createSession()!;
    vi.stubEnv("VERCEL", "1");
    const response = await list.POST(request("POST", { ...article, slug: "on-vercel" }));
    expect(response.status).toBe(507);
    expect(existsSync(join(folder.path, "on-vercel.md"))).toBe(false);
  });
});
