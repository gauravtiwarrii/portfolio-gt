import { createHash } from "node:crypto";
import { Resend } from "resend";
import { profile } from "@/data/profile";
import type { ContactFields, ContactResponse } from "@/lib/contact";
import { contactRequest } from "@/lib/contact-rules";
import { serverEnv } from "@/lib/env";
import { clientKey, rateLimit, readJson, releaseLimit, sameOrigin } from "@/lib/rate-limit";

const MAX_BODY = 12_000;
/** Nobody fills in five fields in under two seconds. */
const MIN_ELAPSED = 2000;

const reply = (body: ContactResponse, status: number, headers?: HeadersInit) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return reply({ ok: false, error: "failed", message: "That request didn't come from this site." }, 403);
  }

  const parsed = contactRequest.safeParse(await readJson(request, MAX_BODY));
  if (!parsed.success) {
    const fields: Partial<Record<keyof ContactFields, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof ContactFields;
      fields[field] ??= issue.message;
    }
    return reply({ ok: false, error: "invalid", message: "Check the highlighted fields and send again.", fields }, 422);
  }

  const { website, elapsed, ...fields } = parsed.data;
  if (website || elapsed < MIN_ELAPSED) {
    // Say plainly that nothing was sent. A person who trips this can email instead.
    return reply(
      { ok: false, error: "failed", message: "This looked automated, so it wasn't sent. Please email me instead." },
      400,
    );
  }

  const { RESEND_API_KEY, CONTACT_FROM, CONTACT_TO } = serverEnv();
  if (!RESEND_API_KEY) {
    return reply(
      { ok: false, error: "not_configured", message: "This form can't send email yet. Please email me instead." },
      503,
    );
  }

  const limit = await rateLimit(`contact:${clientKey(request)}`, 4, 3600);
  if (!limit.ok) {
    return reply(
      { ok: false, error: "rate_limited", message: "That's a few messages in a short time. Try again later, or email me." },
      429,
      { "Retry-After": String(limit.retryAfter) },
    );
  }

  // The same message twice within an hour is a double click, not a second message.
  const digest = createHash("sha256").update(JSON.stringify(fields)).digest("hex");
  const repeat = await rateLimit(`contact-copy:${digest}`, 1, 3600);
  if (!repeat.ok) {
    return reply({ ok: false, error: "duplicate", message: "I already have this exact message. No need to send it again." }, 409);
  }

  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send(
      {
        from: CONTACT_FROM ?? "Portfolio Contact <onboarding@resend.dev>",
        to: [CONTACT_TO ?? profile.email],
        replyTo: fields.email,
        subject: `[Portfolio] ${fields.opportunity}: ${fields.subject}`,
        text: `${fields.message}\n\n${fields.name}\n${fields.email}\n${fields.opportunity}`,
      },
      { idempotencyKey: digest },
    );
    if (error) throw new Error(error.name);
    return reply({ ok: true }, 200);
  } catch (error) {
    // Log the kind of failure, never the visitor's message.
    console.error("Contact email failed:", error instanceof Error ? error.message : "unknown error");
    await releaseLimit(`contact-copy:${digest}`);
    return reply({ ok: false, error: "failed", message: "Your message wasn't sent. Try again, or email me instead." }, 502);
  }
}
