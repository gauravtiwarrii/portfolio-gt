import { z } from "zod";
import { OPPORTUNITIES } from "./contact";

// Zod compiles validators with new Function by default. The site's security
// policy forbids that in the browser, so use the interpreter everywhere.
z.config({ jitless: true });

const oneLine = (min: number, max: number, empty: string, long: string) =>
  z
    .string()
    .trim()
    .min(min, empty)
    .max(max, long)
    // A line break in a name or subject is how header injection starts.
    .regex(/^[^\r\n]*$/, "Use a single line.");

/** The same rules run in the form and on the server. */
export const contactFields = z.object({
  name: oneLine(2, 80, "Enter your name.", "Keep the name under 80 characters."),
  email: z.string().trim().max(160, "That address is too long.").pipe(z.email("Enter an email address like name@example.com.")),
  opportunity: z.enum(OPPORTUNITIES, "Choose what this is about."),
  subject: oneLine(3, 120, "Enter a subject of at least 3 characters.", "Keep the subject under 120 characters."),
  message: z
    .string()
    .trim()
    .min(20, "Write at least 20 characters, so I can reply usefully.")
    .max(4000, "Keep the message under 4,000 characters."),
});

export const contactRequest = contactFields.extend({
  /** Honeypot. People never see it, so only a script fills it in. */
  website: z.string().max(200).default(""),
  /** Milliseconds between opening the form and sending it. */
  elapsed: z.number().nonnegative().default(0),
});
