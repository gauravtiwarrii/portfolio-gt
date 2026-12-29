import "server-only";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import matter from "gray-matter";
import { revalidatePath } from "next/cache";
import { type Post, parsePost, POSTS_DIR } from "@/lib/blog";
import { type PostInput, SLUG } from "./post-input";

/** Vercel's file system is read-only, so saving there can't work. Say so up front. */
export const canWrite = () => !process.env.VERCEL;

export class PostError extends Error {
  constructor(
    message: string,
    readonly status: 404 | 409 | 422 | 507,
  ) {
    super(message);
  }
}

export const revisionOf = (source: string) => createHash("sha256").update(source).digest("hex").slice(0, 32);

/**
 * The only place a slug becomes a path. Anything that isn't a plain slug stops
 * here. next.config.ts lists the articles for deployment, so the bundler is
 * told to ignore these paths instead of packing the whole project.
 */
function pathFor(slug: string, format: Post["format"]): string {
  if (!SLUG.test(slug)) throw new PostError("That isn't a valid article address.", 422);
  return join(/*turbopackIgnore: true*/ POSTS_DIR, `${slug}.${format}`);
}

const FORMATS = ["md", "mdx"] as const;

/** Any file at the address counts, even one whose front matter can't be read. */
const isTaken = (slug: string) => FORMATS.some((format) => existsSync(/*turbopackIgnore: true*/ pathFor(slug, format)));

export interface StoredPost {
  post: Post;
  source: string;
  revision: string;
}

export function readPost(slug: string): StoredPost | null {
  if (!SLUG.test(slug)) return null;
  for (const format of FORMATS) {
    const file = pathFor(slug, format);
    if (!existsSync(/*turbopackIgnore: true*/ file)) continue;
    const source = readFileSync(/*turbopackIgnore: true*/ file, "utf8");
    const post = parsePost(slug, source, format);
    return post && { post, source, revision: revisionOf(source) };
  }
  return null;
}

/** Front matter goes through a YAML writer, so quotes and colons in a title are safe. */
export function toSource({ body, ...input }: Omit<PostInput, "slug">, previous: Record<string, unknown> = {}): string {
  const { readTime: _computedNow, ...kept } = previous;
  const data: Record<string, unknown> = {
    ...kept,
    title: input.title,
    excerpt: input.excerpt,
    date: input.date,
    tags: input.tags,
    draft: input.draft,
  };
  if (!input.draft) delete data.draft;
  // As an object, the body is never read as front matter itself.
  return matter.stringify({ content: `\n${body.replace(/\r\n/g, "\n").trim()}\n` }, data);
}

const BUSY = new Set(["EPERM", "EACCES", "EBUSY"]);
const pause = new Int32Array(new SharedArrayBuffer(4));

/**
 * Windows won't replace a file while a scanner or another server has it open,
 * usually for a few milliseconds. Try for up to a second. Waiting blocks on
 * purpose: no other save can slip in between the revision check and the write.
 */
export function whenFree(action: () => void): void {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return action();
    } catch (error) {
      if (attempt === 12 || !BUSY.has((error as NodeJS.ErrnoException).code ?? "")) throw error;
      Atomics.wait(pause, 0, 0, attempt * 15);
    }
  }
}

function write(file: string, source: string): void {
  if (!canWrite()) throw new PostError("This host can't save files. Download the article and commit it instead.", 507);
  // A crash halfway through must not leave half an article behind.
  const draft = `${file}.tmp`;
  try {
    mkdirSync(POSTS_DIR, { recursive: true });
    writeFileSync(/*turbopackIgnore: true*/ draft, source, "utf8");
    whenFree(() => renameSync(/*turbopackIgnore: true*/ draft, file));
  } catch (error) {
    rmSync(/*turbopackIgnore: true*/ draft, { force: true });
    console.error("Saving an article failed", error);
    throw new PostError("The file couldn't be saved. Check the folder's permissions.", 507);
  }
}

function refresh(slug: string): void {
  for (const path of ["/", "/blog", `/blog/${slug}`, "/rss.xml", "/sitemap.xml"]) revalidatePath(path);
}

export function createPost({ slug, ...input }: PostInput): { slug: string; revision: string } {
  if (isTaken(slug)) {
    throw new PostError("An article already uses that address. Pick another one.", 409);
  }
  const source = toSource(input);
  write(pathFor(slug, "md"), source);
  refresh(slug);
  return { slug, revision: revisionOf(source) };
}

export function updatePost(slug: string, revision: string, input: Omit<PostInput, "slug">): { revision: string } {
  const stored = readPost(slug);
  if (!stored) throw new PostError("That article no longer exists.", 404);
  // MDX runs code when it renders. Only someone with the repository should write it.
  if (stored.post.format === "mdx") throw new PostError("MDX articles can only be edited in the code.", 422);
  if (stored.revision !== revision) {
    throw new PostError("This file changed since you opened it. Copy your text, reload, and apply it again.", 409);
  }
  const source = toSource(input, matter(stored.source).data);
  write(pathFor(slug, "md"), source);
  refresh(slug);
  return { revision: revisionOf(source) };
}

export function deletePost(slug: string): void {
  const stored = readPost(slug);
  if (!stored) throw new PostError("That article no longer exists.", 404);
  if (!canWrite()) throw new PostError("This host can't delete files. Remove the article from the repository.", 507);
  whenFree(() => unlinkSync(/*turbopackIgnore: true*/ pathFor(slug, stored.post.format)));
  refresh(slug);
}
