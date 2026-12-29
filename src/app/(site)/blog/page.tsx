import type { Metadata } from "next";
import { BlogIndex } from "@/components/blog/BlogIndex";
import { JsonLd } from "@/components/ui/JsonLd";
import { SectionHead } from "@/components/ui/SectionHead";
import { getPosts, toMeta } from "@/lib/blog";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, graph } from "@/lib/schema";

export const metadata: Metadata = pageMetadata({
  title: "Writing",
  description:
    "Articles by Gaurav Tiwari on data engineering: ETL pipelines, lakehouse layers, query engines and the decisions behind them.",
  path: "/blog",
});

export default function BlogPage() {
  const posts = getPosts().map(toMeta);
  return (
    <div className="page-top pb-[var(--section)]">
      <JsonLd data={graph(breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Writing", path: "/blog" }]))} />
      <div className="shell">
        <SectionHead
          as="h1"
          title="Writing"
          action={
            <a href="/rss.xml" className="link text-fg-2">
              RSS feed
            </a>
          }
        >
          Notes on moving data reliably, and on the systems that do it.
        </SectionHead>
        <div className="mt-12">
          {posts.length ? (
            <BlogIndex posts={posts} />
          ) : (
            <p className="border-t border-line py-16 text-heading text-fg-2">The first article is still being written.</p>
          )}
        </div>
      </div>
    </div>
  );
}
