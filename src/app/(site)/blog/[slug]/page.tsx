import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdSlot } from "@/components/blog/AdSlot";
import { ArticleContents } from "@/components/blog/ArticleContents";
import { PostDetails, PostList } from "@/components/blog/PostList";
import { ShareLinks } from "@/components/blog/ShareLinks";
import { JsonLd } from "@/components/ui/JsonLd";
import { profile } from "@/data/profile";
import { ADSENSE_ARTICLE_SLOT, ADSENSE_CLIENT, adsServed } from "@/lib/adsense";
import { getPost, getPosts, getRelated } from "@/lib/blog";
import { formatDay } from "@/lib/format";
import { renderPost } from "@/lib/mdx";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema, graph, personSchema } from "@/lib/schema";
import { absoluteUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

/** An article published from the admin works at once, without a rebuild. */
export const dynamicParams = true;

export function generateStaticParams() {
  return getPosts().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return pageMetadata({
    ownImage: true,
    title: post.title,
    description: post.excerpt,
    path: `/blog/${slug}`,
    type: "article",
    publishedTime: post.date,
    modifiedTime: post.updated ?? post.date,
    tags: post.tags,
    noindex: post.draft,
  });
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const posts = getPosts();
  const index = posts.findIndex((item) => item.slug === slug);
  const newer = posts[index - 1];
  const older = posts[index + 1];
  const neighbours = new Set([newer?.slug, older?.slug]);
  const related = getRelated(post, 3).filter((item) => !neighbours.has(item.slug));
  const { content, toc } = await renderPost(post);

  return (
    <article className="page-top pb-[var(--section)]">
      <JsonLd
        data={graph(
          articleSchema(post),
          personSchema(),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Writing", path: "/blog" },
            { name: post.title, path: `/blog/${slug}` },
          ]),
        )}
      />
      <div className="shell">
        <header className="max-w-[52rem]">
          <Link href="/blog" className="go text-small text-fg-2">
            <ArrowLeft size={15} aria-hidden="true" /> All articles
          </Link>
          <h1 className="mt-6 text-title sm:text-display">{post.title}</h1>
          <p className="mt-6 max-w-[42rem] text-lead text-fg-2">{post.excerpt}</p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="text-small font-medium">{profile.name}</span>
            <PostDetails post={post} />
            {post.updated && post.updated !== post.date ? (
              <p className="text-small text-fg-3">
                Updated <time dateTime={post.updated}>{formatDay(post.updated)}</time>
              </p>
            ) : null}
          </div>
        </header>

        <div className="article-grid">
          <div className="min-w-0">
            <div className="prose">{content}</div>
            <footer className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-6">
              <ShareLinks url={absoluteUrl(`/blog/${slug}`)} title={post.title} />
              <p className="flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span key={tag} className="tech">
                    {tag}
                  </span>
                ))}
              </p>
            </footer>
            {adsServed() ? <AdSlot client={ADSENSE_CLIENT} slot={ADSENSE_ARTICLE_SLOT} /> : null}
          </div>
          {toc.length > 1 ? <ArticleContents entries={toc} /> : null}
        </div>

        {newer || older ? (
          <nav aria-label="More articles" className="mt-20 grid gap-x-12 gap-y-8 border-t border-line-2 pt-8 sm:grid-cols-2">
            {older ? (
              <Link href={`/blog/${older.slug}`} className="group">
                <span className="text-small text-fg-3">Previous</span>
                <span className="mt-2 block text-heading transition-colors group-hover:text-accent">{older.title}</span>
              </Link>
            ) : (
              <span />
            )}
            {newer ? (
              <Link href={`/blog/${newer.slug}`} className="group sm:text-right">
                <span className="text-small text-fg-3">Next</span>
                <span className="mt-2 block text-heading transition-colors group-hover:text-accent">{newer.title}</span>
              </Link>
            ) : null}
          </nav>
        ) : null}

        {related.length ? (
          <section className="mt-20" aria-labelledby="related">
            <h2 id="related" className="text-heading">
              Related
            </h2>
            <div className="mt-6">
              <PostList posts={related} feature={false} />
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
}
