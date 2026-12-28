import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostEditor } from "@/components/admin/PostEditor";
import { requireAdmin } from "@/lib/admin/guard";
import { canWrite, readPost } from "@/lib/admin/posts";

export const metadata: Metadata = { title: "Edit article" };

export default async function EditPostPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireAdmin();
  const stored = readPost((await params).slug);
  if (!stored) notFound();
  const { post, revision } = stored;
  if (post.format === "mdx") redirect("/admin");
  return (
    <PostEditor
      writable={canWrite()}
      existing={{
        revision,
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        date: post.date,
        tags: post.tags,
        draft: post.draft,
        body: post.body.trim(),
      }}
    />
  );
}
