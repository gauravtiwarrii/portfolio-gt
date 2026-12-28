import { z } from "zod";

// Zod's fast path compiles code with eval, which the site's security policy blocks.
z.config({ jitless: true });

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 90)
    .replace(/^-+|-+$/g, "");
}

export const slugField = z
  .string()
  .trim()
  .min(1, "Add an address for the article.")
  .max(100, "Keep the address under 100 characters.")
  .regex(SLUG, "Use lowercase letters, numbers and single hyphens.");

export const postInput = z.object({
  slug: slugField,
  title: z.string().trim().min(1, "Give the article a title.").max(140, "Keep the title under 140 characters."),
  excerpt: z.string().trim().max(300, "Keep the summary under 300 characters."),
  date: z.iso.date("Pick a date."),
  tags: z.array(z.string().trim().min(1).max(40, "Keep each tag under 40 characters.")).max(8, "Eight tags at most."),
  draft: z.boolean(),
  body: z.string().max(200_000, "That's longer than this editor can save."),
});

export const postUpdate = postInput.omit({ slug: true }).extend({
  /** Fingerprint of the file as it was opened. A mismatch means it changed since. */
  revision: z.string().max(64),
});

export type PostInput = z.infer<typeof postInput>;

/** The first problem with each field, keyed by field name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of error.issues) fields[String(issue.path[0] ?? "form")] ??= issue.message;
  return fields;
}

export type AdminResponse<T = object> =
  | ({ ok: true } & T)
  | { ok: false; message: string; fields?: Record<string, string> };
