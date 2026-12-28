/** Rules shared by the site and the editor, so both agree on what is public. */
export const MIN_BODY = 1500;

export interface Publishable {
  title: string;
  excerpt: string;
  date: string;
  body: string;
}

/** What an article still needs before it can go public. Empty when it's ready. */
export function missingForPublish(post: Publishable): string[] {
  const missing: string[] = [];
  if (!post.title.trim()) missing.push("a title");
  if (!post.excerpt.trim()) missing.push("a summary");
  if (!post.date) missing.push("a date");
  const short = MIN_BODY - post.body.trim().length;
  if (short >= 0) missing.push(`${(short + 1).toLocaleString("en-IN")} more characters`);
  return missing;
}

export function isPublishable(post: Publishable): boolean {
  return missingForPublish(post).length === 0;
}

/** 210 words a minute, code included, never less than one. */
export function readingMinutes(body: string): number {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 210));
}
