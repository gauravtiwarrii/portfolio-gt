import "server-only";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { isPublishable, readingMinutes } from "./publishing";

/** Articles live in content/blogs as .md or .mdx with YAML front matter. */
export const POSTS_DIR = join(process.cwd(), "content", "blogs");

const frontMatter = z.object({
  title: z.string().trim().min(1),
  excerpt: z.string().trim().default(""),
  // YAML turns unquoted dates into Date objects. Accept both.
  date: z.union([z.string(), z.date()]).transform(toDay),
  updated: z.union([z.string(), z.date()]).transform(toDay).optional(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

export interface PostMeta {
  slug: string;
  title: string;
  excerpt: string;
  /** YYYY-MM-DD, or an empty string when the date can't be read. */
  date: string;
  updated?: string;
  tags: string[];
  draft: boolean;
  readingMinutes: number;
}

export interface Post extends PostMeta {
  body: string;
  /** Plain Markdown can't run components. Only .mdx files can. */
  format: "md" | "mdx";
}

function toDay(value: string | Date): string {
  const parsed = value instanceof Date ? value : new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

/** Front matter is data. The parser can also run "---js" blocks, so that is switched off. */
const refuseCode = () => {
  throw new Error("Front matter must be YAML.");
};
const matterOptions = { engines: { js: refuseCode, javascript: refuseCode } };

export function parsePost(slug: string, source: string, format: Post["format"]): Post | null {
  const { data, content } = matter(source, matterOptions);
  const parsed = frontMatter.safeParse(data);
  if (!parsed.success) return null;
  return { slug, ...parsed.data, readingMinutes: readingMinutes(content), body: content, format };
}

/** Everything on disk, drafts included, newest first. */
export function getAllPosts(): Post[] {
  if (!existsSync(POSTS_DIR)) return [];
  return readdirSync(POSTS_DIR)
    .flatMap((file) => {
      const match = /^([a-z0-9]+(?:-[a-z0-9]+)*)\.(mdx?)$/.exec(file);
      if (!match) return [];
      const post = parsePost(match[1]!, readFileSync(join(POSTS_DIR, file), "utf8"), match[2] as Post["format"]);
      return post ? [post] : [];
    })
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

/** Drafts show up while developing so they can be reviewed. Never in production. */
export const showDrafts = process.env.NODE_ENV === "development";

export function getPosts(): Post[] {
  return getAllPosts().filter((post) => (post.draft ? showDrafts : isPublishable(post)));
}

export function getPublishedPosts(): Post[] {
  return getAllPosts().filter((post) => !post.draft && isPublishable(post));
}

export function getPost(slug: string): Post | undefined {
  return getPosts().find((post) => post.slug === slug);
}

export const toMeta = ({ body: _body, format: _format, ...meta }: Post): PostMeta => meta;

/** Most shared tags first, then most recent. */
export function getRelated(post: Post, limit = 2): PostMeta[] {
  const shared = (other: Post) => other.tags.filter((tag) => post.tags.includes(tag)).length;
  return getPosts()
    .filter((other) => other.slug !== post.slug && shared(other) > 0)
    .sort((a, b) => shared(b) - shared(a) || b.date.localeCompare(a.date))
    .slice(0, limit)
    .map(toMeta);
}
