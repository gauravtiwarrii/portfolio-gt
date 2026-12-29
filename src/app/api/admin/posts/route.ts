import { refuse, reply } from "@/lib/admin/guard";
import { fieldErrors, postInput } from "@/lib/admin/post-input";
import { createPost, PostError } from "@/lib/admin/posts";
import { getAllPosts, toMeta } from "@/lib/blog";
import { readJson } from "@/lib/rate-limit";

export async function GET(request: Request) {
  return (await refuse(request)) ?? reply({ ok: true, posts: getAllPosts().map(toMeta) });
}

export async function POST(request: Request) {
  const refusal = await refuse(request);
  if (refusal) return refusal;
  const parsed = postInput.safeParse(await readJson(request, 1_000_000));
  if (!parsed.success) {
    return reply({ ok: false, message: "Some details need fixing.", fields: fieldErrors(parsed.error) }, 422);
  }
  try {
    return reply({ ok: true, ...createPost(parsed.data) }, 201);
  } catch (error) {
    if (error instanceof PostError) return reply({ ok: false, message: error.message }, error.status);
    throw error;
  }
}
