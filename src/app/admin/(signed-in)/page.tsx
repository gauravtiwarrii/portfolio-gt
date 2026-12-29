import { Plus } from "lucide-react";
import Link from "next/link";
import { DeletePost } from "@/components/admin/DeletePost";
import { ReadOnlyNotice } from "@/components/admin/ReadOnlyNotice";
import { requireAdmin } from "@/lib/admin/guard";
import { canWrite } from "@/lib/admin/posts";
import { getAllPosts } from "@/lib/blog";
import { formatDay, plural } from "@/lib/format";
import { missingForPublish } from "@/lib/publishing";

export default async function AdminPage() {
  await requireAdmin();
  const posts = getAllPosts().map((post) => ({ ...post, missing: missingForPublish(post) }));
  const live = posts.filter((post) => !post.draft && post.missing.length === 0).length;
  const writable = canWrite();

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-6 pt-10 pb-8">
        <div>
          <h1 className="text-title">{plural(posts.length, "article")}</h1>
          <p className="mt-2 text-fg-2">
            {live} published, {posts.length - live} not visible to readers.
          </p>
        </div>
        <Link href="/admin/new" className="btn btn-solid">
          <Plus size={17} aria-hidden="true" /> New article
        </Link>
      </div>
      {writable ? null : <ReadOnlyNotice />}
      {posts.length ? (
        <ul className="admin-list">
          {posts.map((post) => (
            <li key={post.slug}>
              <div className="min-w-0">
                <h2>
                  {post.format === "md" ? <Link href={`/admin/edit/${post.slug}`}>{post.title}</Link> : post.title}
                </h2>
                <p className="mt-1 text-small text-fg-3">
                  {post.date ? `${formatDay(post.date)}, ` : ""}
                  {post.readingMinutes} min read
                  {post.format === "mdx" ? `. Uses components, so edit content/blogs/${post.slug}.mdx in the code.` : ""}
                </p>
              </div>
              <p className="admin-state" data-state={post.draft ? "draft" : post.missing.length ? "hidden" : "live"}>
                {post.draft ? "Draft" : post.missing.length ? `Hidden. Needs ${post.missing.join(", ")}` : "Published"}
              </p>
              <div className="flex gap-1">
                {!post.draft && post.missing.length === 0 ? (
                  <Link href={`/blog/${post.slug}`} className="btn btn-quiet btn-sm">
                    View
                  </Link>
                ) : null}
                {writable ? <DeletePost slug={post.slug} title={post.title} file={`${post.slug}.${post.format}`} /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-line py-10 text-fg-2">Nothing here yet. Your first article will show up in this list.</p>
      )}
    </>
  );
}
