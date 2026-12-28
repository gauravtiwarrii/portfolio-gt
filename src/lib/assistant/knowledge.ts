import { certifications } from "@/data/certifications";
import { formatMonth, formatRange, experience } from "@/data/experience";
import { education, principles, profile, resumes } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillCategories, tierLabels } from "@/data/skills";
import type { Project } from "@/types";

/**
 * Everything the assistant may know. It is assembled from the same data as the
 * pages, so it can't say anything the site doesn't already show.
 */
export interface KnowledgeDoc {
  id: string;
  title: string;
  text: string;
  href?: string;
}

export const projectHref = (project: Project) =>
  project.caseStudy ? `/projects/${project.slug}` : (project.links.live ?? project.links.source);

export const projectLink = (project: Project) => {
  const href = projectHref(project);
  return href ? `[${project.name}](${href})` : project.name;
};

const projectDocs: KnowledgeDoc[] = projects.map((project) => ({
  id: `project-${project.slug}`,
  title: project.fullName ? `${project.name} (${project.fullName})` : project.name,
  href: projectHref(project),
  text: [
    `${project.tagline}. ${project.summary}`,
    `Categories: ${project.categories.join(", ")}.`,
    `Built with ${project.stack.join(", ")}.`,
    `Status: ${project.status.label}.`,
    project.period ? `Period: ${project.period}.` : "",
    project.origin ? `Origin: ${project.origin}.` : "",
    project.links.live ? `Live: ${project.links.live}.` : "",
    project.links.source ? `Source: ${project.links.source}.` : "The source is not public.",
  ]
    .filter(Boolean)
    .join(" "),
}));

export const documents: readonly KnowledgeDoc[] = [
  {
    id: "about",
    title: "About Gaurav",
    href: "/about",
    text: `${profile.name} is a ${profile.role} based in ${profile.location.current}, originally from ${profile.location.hometown}. He studies Computer Science at ${education.institution} and builds systems that bring together data engineering, artificial intelligence and modern software development. Interests: ${profile.interests.join(", ")}. How he works: ${principles.map((item) => `${item.title}: ${item.body}`).join(" ")}`,
  },
  {
    id: "education",
    title: "Education",
    href: "/#education",
    text: `${education.degree}, specializing in ${education.specialization}, at ${education.institution}, ${education.place}, ${education.start} to ${education.end}.`,
  },
  {
    id: "certifications",
    title: "Certifications",
    href: "/#education",
    text: certifications
      .map((item) => `${item.name}, ${item.issuer}${item.date ? `, ${formatMonth(item.date)}` : ""}.`)
      .join(" "),
  },
  {
    id: "availability",
    title: "Availability",
    href: "/contact",
    text: profile.availability.open
      ? `${profile.availability.label}. ${profile.availability.detail} Roles of interest: ${profile.availability.roles.join(", ")}.`
      : "Not looking for work right now. Messages are still welcome.",
  },
  {
    id: "contact",
    title: "Contact",
    href: "/contact",
    text: `Email ${profile.email}, use the contact form at /contact, or connect on LinkedIn at ${profile.links.linkedin}. GitHub: ${profile.links.github}.`,
  },
  {
    id: "resume",
    title: "Resume",
    href: resumes[0]?.href,
    text: resumes.map((resume) => `${resume.label}: ${resume.href} (${resume.description}).`).join(" "),
  },
  ...experience.flatMap((entry) =>
    entry.roles.map((role, index) => ({
      id: `experience-${entry.id}-${index}`,
      title: `${role.title} at ${entry.organization}`,
      href: "/#experience",
      text: `${formatRange(role.start, role.end)}. ${entry.about ?? ""}${entry.location ? `, ${entry.location}` : ""}. ${role.responsibilities.join(" ")} ${
        role.technologies.length ? `Technologies: ${role.technologies.join(", ")}.` : ""
      }`,
    })),
  ),
  ...skillCategories.map((category) => ({
    id: `skills-${category.id}`,
    title: `${category.name} skills`,
    href: "/#skills",
    text: category.skills
      .map((skill) => `${skill.name} (${tierLabels[skill.tier].label.toLowerCase()})`)
      .join(", "),
  })),
  {
    id: "site",
    title: "This website",
    href: "/projects",
    text: "The site has case studies at /projects, articles at /blog, a one-page summary for recruiters at /hire and a code-editor view called Engineer Mode at /engineer.",
  },
  ...projectDocs,
];

/** The only links an answer may contain. Anything else is shown as plain text. */
const allowed = new Set<string>([
  "/",
  "/about",
  "/projects",
  "/blog",
  "/contact",
  "/hire",
  "/engineer",
  "/#about",
  "/#work",
  "/#experience",
  "/#skills",
  "/#education",
  "/#writing",
  "/#contact",
  `mailto:${profile.email}`,
  profile.links.github,
  profile.links.linkedin,
  ...resumes.map((resume) => resume.href),
  ...projects.flatMap((project) => [
    ...(project.caseStudy ? [`/projects/${project.slug}`] : []),
    ...Object.values(project.links).filter((link): link is string => Boolean(link)),
  ]),
  ...experience.flatMap((entry) => (entry.url ? [entry.url] : [])),
]);

const normalize = (href: string) => (href.length > 1 ? href.replace(/\/+$/, "") : href);
const allowedNormalized = new Set([...allowed].map(normalize));

export function isAllowedLink(href: string): boolean {
  return allowedNormalized.has(normalize(href.trim()));
}

export const suggestedQuestions = [
  "Tell me about Gaurav",
  "What is PyLake?",
  "What data engineering projects has he built?",
  "Does he have full-stack development experience?",
  "What technologies does he use?",
  "Is he available for internships?",
  "How can I contact him?",
  "Show me his resume",
] as const;
