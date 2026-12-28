import type { Metadata } from "next";
import { site } from "./site";

interface PageMeta {
  title: string;
  description: string;
  /** Path from the root, for example "/projects/pylake". */
  path: string;
  type?: "website" | "article" | "profile";
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
  /** Keep the page out of search results. */
  noindex?: boolean;
  /** Use the title as is, without the site name after it. */
  absoluteTitle?: boolean;
  /** Set when the route has its own opengraph-image file. Naming an image here would hide it. */
  ownImage?: boolean;
}

/**
 * A page's Open Graph block replaces the one above it, image included, so the
 * site image has to be named again for every page.
 */
const siteImage = { url: "/opengraph-image", width: 1200, height: 630, alt: site.title };

/** Canonical, Open Graph and Twitter tags for one page. */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  publishedTime,
  modifiedTime,
  tags,
  noindex,
  absoluteTitle,
  ownImage,
}: PageMeta): Metadata {
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
      types: { "application/rss+xml": "/rss.xml" },
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: site.name,
      locale: site.locale,
      ...(ownImage ? {} : { images: [siteImage] }),
      ...(type === "article"
        ? { type, publishedTime, modifiedTime, tags, authors: [site.name] }
        : { type: type === "profile" ? "profile" : "website" }),
    },
    twitter: { card: "summary_large_image", title, description },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}
