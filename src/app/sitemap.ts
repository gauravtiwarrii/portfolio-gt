import type { MetadataRoute } from "next";
import { LEGAL_UPDATED } from "@/content/legal";
import { caseStudyProjects } from "@/data/projects";
import { getPublishedPosts } from "@/lib/blog";
import { absoluteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getPublishedPosts();
  return [
    { url: absoluteUrl("/"), priority: 1 },
    ...["/about", "/projects", "/blog", "/contact", "/hire", "/engineer"].map((path) => ({
      url: absoluteUrl(path),
      priority: 0.8,
      ...(path === "/blog" && posts[0] ? { lastModified: posts[0].updated ?? posts[0].date } : {}),
    })),
    ...caseStudyProjects.map((project) => ({
      url: absoluteUrl(`/projects/${project.slug}`),
      priority: project.caseStudy === "full" ? 0.9 : 0.6,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: post.updated ?? post.date,
      priority: 0.7,
    })),
    ...["/privacy-policy", "/cookie-policy", "/terms", "/disclaimer"].map((path) => ({
      url: absoluteUrl(path),
      lastModified: LEGAL_UPDATED,
      priority: 0.2,
    })),
  ];
}
