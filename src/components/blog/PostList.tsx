import Link from "next/link";
import type { PostMeta } from "@/lib/blog";
import { formatDay } from "@/lib/format";

export function PostDetails({ post }: { post: Pick<PostMeta, "date" | "readingMinutes" | "draft"> }) {
  return (
    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-fg-3">
      <time dateTime={post.date}>{formatDay(post.date)}</time>
      <span>{post.readingMinutes} min read</span>
      {post.draft ? <span className="state">Draft, not published</span> : null}
    </p>
  );
}

/** The first article gets the room, the rest follow as a list. */
export function PostList({
  posts,
  feature = true,
  heading: Heading = "h3",
}: {
  posts: readonly PostMeta[];
  feature?: boolean;
  heading?: "h2" | "h3";
}) {
  return (
    <ul className="posts" data-feature={feature ? "" : undefined}>
      {posts.map((post) => (
        <li key={post.slug}>
          <Link href={`/blog/${post.slug}`}>
            <Heading>{post.title}</Heading>
            <p className="post-excerpt">{post.excerpt}</p>
            <PostDetails post={post} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
