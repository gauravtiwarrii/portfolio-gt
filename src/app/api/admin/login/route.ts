import { z } from "zod";
import { reply } from "@/lib/admin/guard";
import { adminConfigured, createSession, passwordMatches, SESSION_COOKIE, SESSION_SECONDS } from "@/lib/admin/session";
import { clientKey, rateLimit, readJson, releaseLimit, sameOrigin } from "@/lib/rate-limit";

const credentials = z.object({ password: z.string().min(1).max(500) });

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ ok: false, message: "This request came from another website." }, 403);
  if (!adminConfigured()) {
    return reply({ ok: false, message: "The admin area is off. Set ADMIN_PASSWORD to turn it on." }, 503);
  }

  const key = `login:${clientKey(request)}`;
  const limit = await rateLimit(key, 5, 15 * 60);
  if (!limit.ok) {
    const minutes = Math.ceil(limit.retryAfter / 60);
    return reply(
      { ok: false, message: `Too many attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.` },
      429,
    );
  }

  const parsed = credentials.safeParse(await readJson(request, 2_000));
  const token = parsed.success && passwordMatches(parsed.data.password) ? createSession() : null;
  if (!token) return reply({ ok: false, message: "That password isn't right." }, 401);

  await releaseLimit(key);
  const response = reply({ ok: true });
  response.headers.append(
    "Set-Cookie",
    [
      `${SESSION_COOKIE}=${token}`,
      "Path=/",
      `Max-Age=${SESSION_SECONDS}`,
      "HttpOnly",
      "SameSite=Strict",
      ...(new URL(request.url).protocol === "https:" || process.env.VERCEL ? ["Secure"] : []),
    ].join("; "),
  );
  return response;
}
