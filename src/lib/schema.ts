import { education, profile } from "@/data/profile";
import { coreSkills } from "@/data/skills";
import type { Project } from "@/types";
import { absoluteUrl, site } from "./site";

const PERSON_ID = `${site.url}/#person`;
const WEBSITE_ID = `${site.url}/#website`;

type Schema = Record<string, unknown>;

/** Only facts that are already visible on the site. No phone, no address. */
export function personSchema(): Schema {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: profile.name,
    url: site.url,
    image: absoluteUrl("/profile.png"),
    jobTitle: profile.role,
    description: site.description,
    homeLocation: { "@type": "Place", name: profile.location.current },
    affiliation: { "@type": "CollegeOrUniversity", name: education.institution },
    knowsAbout: coreSkills.map((skill) => skill.name),
    sameAs: [profile.links.github, profile.links.linkedin],
  };
}

export function websiteSchema(): Schema {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: site.url,
    name: site.name,
    description: site.description,
    inLanguage: "en",
    publisher: { "@id": PERSON_ID },
  };
}

export function projectSchema(project: Project): Schema {
  const base = {
    name: project.name,
    description: project.summary,
    url: absoluteUrl(`/projects/${project.slug}`),
    author: { "@id": PERSON_ID },
    keywords: project.stack.join(", "),
  };
  return project.links.source
    ? { "@type": "SoftwareSourceCode", ...base, codeRepository: project.links.source }
    : { "@type": "CreativeWork", ...base };
}

export function articleSchema(post: {
  title: string;
  excerpt: string;
  slug: string;
  date: string;
  updated?: string;
  tags: readonly string[];
}): Schema {
  const url = absoluteUrl(`/blog/${post.slug}`);
  return {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    url,
    mainEntityOfPage: url,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    keywords: post.tags.join(", "),
    author: { "@id": PERSON_ID },
    publisher: { "@id": PERSON_ID },
    isPartOf: { "@id": WEBSITE_ID },
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]): Schema {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function graph(...nodes: Schema[]): Schema {
  return { "@context": "https://schema.org", "@graph": nodes };
}
