import type { z } from "zod";
import type { contactFields } from "./contact-rules";

// Only types come from the rules. The form uses this file, and the page
// shouldn't have to download a validation library to show it.

export const OPPORTUNITIES = [
  "Internship",
  "Full-time role",
  "Freelance project",
  "Collaboration",
  "General enquiry",
] as const;

export type ContactFields = z.infer<typeof contactFields>;

export type ContactResponse =
  | { ok: true }
  | {
      ok: false;
      error: "invalid" | "rate_limited" | "not_configured" | "failed" | "duplicate";
      message: string;
      fields?: Partial<Record<keyof ContactFields, string>>;
    };

/** The same message as an email draft, for when the form can't send. */
export function mailtoDraft(to: string, values: Partial<ContactFields>): string {
  const params = new URLSearchParams({
    subject: values.subject || values.opportunity || "Hello from your portfolio",
    body: [values.message, "", values.name].filter((line) => line !== undefined).join("\n"),
  });
  // Mail apps read + literally, so spaces have to be %20.
  return `mailto:${to}?${params.toString().replace(/\+/g, "%20")}`;
}
