import { getPost, getPosts } from "@/lib/blog";
import { ogSize, renderOg } from "@/lib/og";

export const alt = "Article by Gaurav Tiwari";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return getPosts().map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  return renderOg({ title: post?.title ?? "Writing", kicker: post ? `${post.readingMinutes} min read` : undefined });
}
