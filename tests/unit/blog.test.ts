import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import { describe, expect, it, vi } from "vitest";
import { slugify } from "@/lib/admin/post-input";
import { toSource } from "@/lib/admin/posts";
import { getAllPosts, getPosts, getPublishedPosts, getRelated, parsePost } from "@/lib/blog";
import { MIN_BODY, missingForPublish, readingMinutes } from "@/lib/publishing";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const post = (front: string, body = "Text") => parsePost("a-post", `---\n${front}\n---\n\n${body}`, "md");

describe("articles on disk", () => {
  const all = getAllPosts();

  it("still serves both articles from the old site", () => {
    const slugs = getPublishedPosts().map((item) => item.slug);
    expect(slugs).toContain("etl-pipelines-work");
    expect(slugs).toContain("the-unsung-heroes-of-tech-what-actually-is-data-engineering");
  });

  it.each(all.map((item) => [item.slug, item] as const))("%s compiles and is ready to publish", async (_slug, item) => {
    expect(missingForPublish(item)).toEqual([]);
    expect(item.excerpt.length).toBeLessThanOrEqual(200);
    await expect(compile(item.body, { format: item.format, remarkPlugins: [remarkGfm] })).resolves.toBeTruthy();
  });

  it("suggests related articles, never the same one", () => {
    const [first] = getPosts();
    expect(getRelated(first!, 3).map((item) => item.slug)).not.toContain(first!.slug);
  });
});

// In a folder of its own, because the real one may have no draft
it("keeps drafts out of production", async () => {
  const home = mkdtempSync(join(tmpdir(), "gt-drafts-"));
  mkdirSync(join(home, "content", "blogs"), { recursive: true });
  const write = (slug: string, more: string) =>
    writeFileSync(join(home, "content", "blogs", `${slug}.md`), `---\ntitle: "A"\nexcerpt: "B"\ndate: "2026-12-28"\n${more}---\n\n${"x".repeat(MIN_BODY + 1)}`);
  write("ready", "");
  write("unfinished", "draft: true\n");

  vi.spyOn(process, "cwd").mockReturnValue(home);
  vi.resetModules();
  const blog = await import("@/lib/blog");
  expect(blog.getAllPosts().map((item) => item.slug).toSorted()).toEqual(["ready", "unfinished"]);
  for (const list of [blog.getPosts(), blog.getPublishedPosts()]) expect(list.map((item) => item.slug)).toEqual(["ready"]);
  expect(blog.getPost("unfinished")).toBeUndefined();
});

describe("reading front matter", () => {
  it("accepts quoted and bare dates", () => {
    expect(post('title: "A"\ndate: "2026-02-15"')?.date).toBe("2026-02-15");
    expect(post("title: A\ndate: 2026-02-15")?.date).toBe("2026-02-15");
  });
  it("skips a file without a title", () => expect(post("date: 2026-02-15")).toBeNull());
  it("refuses front matter that is code", () => {
    const attack = "---js\n{ title: (globalThis.hacked = true, 'x'), date: '2026-01-01' }\n---\n";
    expect(() => parsePost("x", attack, "md")).toThrow();
    expect("hacked" in globalThis).toBe(false);
  });
});

describe("writing an article", () => {
  const input = { title: 'He said: "it\'s # fine"', excerpt: "One: two\n--- three", date: "2026-12-28", tags: ["C#", "a, b"], draft: true, body: "---\ntitle: fake\n---\n\nHello" };

  it("survives a round trip, whatever the title contains", () => {
    const saved = parsePost("x", toSource(input), "md")!;
    expect({ ...saved, body: saved.body.trim() }).toMatchObject(input);
  });
  it("keeps fields it doesn't know and drops the old reading time", () => {
    const source = toSource({ ...input, draft: false }, { coverImage: "/x.png", readTime: "8 min read" });
    expect(source).toContain("coverImage: /x.png");
    expect(source).not.toContain("readTime");
    expect(source).not.toContain("draft");
  });
  it("makes tidy addresses", () => {
    expect(slugify("  What's new in Zürich: DuckDB 2.0?  ")).toBe("whats-new-in-zurich-duckdb-2-0");
    expect(slugify("नमस्ते")).toBe("");
  });
});

it("says exactly what an article still needs", () => {
  expect(missingForPublish({ title: "", excerpt: "", date: "", body: "x".repeat(MIN_BODY - 9) })).toEqual(["a title", "a summary", "a date", "10 more characters"]);
  expect(missingForPublish({ title: "T", excerpt: "E", date: "2026-01-01", body: "x".repeat(MIN_BODY + 1) })).toEqual([]);
});

it("counts reading time", () => {
  expect(readingMinutes("word ".repeat(630))).toBe(3);
  expect(readingMinutes("")).toBe(1);
});
