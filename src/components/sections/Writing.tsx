import Link from "next/link";
import { PostList } from "@/components/blog/PostList";
import { SectionHead } from "@/components/ui/SectionHead";
import { getPublishedPosts, toMeta } from "@/lib/blog";

export function Writing() {
  const posts = getPublishedPosts().slice(0, 3).map(toMeta);
  if (!posts.length) return null;
  return (
    <section id="writing" className="section" aria-label="Writing">
      <div className="shell">
        <SectionHead
          title="Writing"
          action={
            <Link href="/blog" className="go">
              All articles
            </Link>
          }
        />
        <div className="mt-10">
          <PostList posts={posts} />
        </div>
      </div>
    </section>
  );
}
