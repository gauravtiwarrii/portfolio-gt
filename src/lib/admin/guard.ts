import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sameOrigin } from "@/lib/rate-limit";
import type { AdminResponse } from "./post-input";
import { SESSION_COOKIE, verifySession } from "./session";

export const reply = <T extends object>(body: AdminResponse<T>, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

async function signedIn(): Promise<boolean> {
  return verifySession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** Every admin page calls this before anything else, because nothing stands in front of them. */
export async function requireAdmin(): Promise<void> {
  if (!(await signedIn())) redirect("/admin/login");
}

/** Every admin endpoint calls this first. Returns the refusal, or null to go on. */
export async function refuse(request: Request): Promise<Response | null> {
  if (!sameOrigin(request)) return reply({ ok: false, message: "This request came from another website." }, 403);
  if (!(await signedIn())) return reply({ ok: false, message: "Your session has ended. Sign in again." }, 401);
  return null;
}
