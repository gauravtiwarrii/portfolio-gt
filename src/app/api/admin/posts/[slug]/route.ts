import { refuse, reply } from "@/lib/admin/guard";
import { fieldErrors, postUpdate } from "@/lib/admin/post-input";
import { deletePost, PostError, readPost, updatePost } from "@/lib/admin/posts";
import { readJson } from "@/lib/rate-limit";

type Context = { params: Promise<{ slug: string }> };

async function answer(run: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof PostError) return reply({ ok: false, message: error.message }, error.status);
    throw error;
  }
}

export async function GET(request: Request, { params }: Context) {
  const refusal = await refuse(request);
  if (refusal) return refusal;
  const stored = readPost((await params).slug);
  return stored ? reply({ ok: true, ...stored }) : reply({ ok: false, message: "No such article." }, 404);
}

export async function PUT(request: Request, { params }: Context) {
  const refusal = await refuse(request);
  if (refusal) return refusal;
  const { slug } = await params;
  const parsed = postUpdate.safeParse(await readJson(request, 1_000_000));
  if (!parsed.success) {
    return reply({ ok: false, message: "Some details need fixing.", fields: fieldErrors(parsed.error) }, 422);
  }
  const { revision, ...input } = parsed.data;
  return answer(() => reply({ ok: true, ...updatePost(slug, revision, input) }));
}

export async function DELETE(request: Request, { params }: Context) {
  const refusal = await refuse(request);
  if (refusal) return refusal;
  const { slug } = await params;
  return answer(() => {
    deletePost(slug);
    return reply({ ok: true });
  });
}
