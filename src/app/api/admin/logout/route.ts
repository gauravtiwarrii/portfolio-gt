import { reply } from "@/lib/admin/guard";
import { SESSION_COOKIE } from "@/lib/admin/session";
import { sameOrigin } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return reply({ ok: false, message: "This request came from another website." }, 403);
  const response = reply({ ok: true });
  response.headers.append("Set-Cookie", `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict`);
  return response;
}
