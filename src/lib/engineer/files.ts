import "server-only";
import { caseStudies } from "@/content/projects";
import { certifications } from "@/data/certifications";
import { experience } from "@/data/experience";
import { bio, education, principles, profile } from "@/data/profile";
import { featuredProjects } from "@/data/projects";
import { allSkills } from "@/data/skills";
import { getGitHubOverview } from "@/lib/github";
import { highlight } from "@/lib/highlight";
import type { CaseStudy, Project } from "@/types";
import type { EngineerFile } from "./types";

/** The file tree is written from the site's data, so it can't drift from the pages. */
const json = (value: unknown) => JSON.stringify(value, null, 2);
const bioText = bio.map((parts) => parts.map((part) => (typeof part === "string" ? part : part.text)).join(""));

const aboutMd = `# ${profile.name}

${profile.role}. ${profile.location.current}.

${bioText.join("\n\n")}

## How I work

${principles.map((item) => `- **${item.title}.** ${item.body}`).join("\n")}

## Currently building

[${profile.currently.label}](${profile.currently.href}), ${profile.currently.description}.
`;

const experienceJson = json(
  experience.map(({ organization, url, location, about, roles }) => ({
    organization,
    url,
    location,
    about,
    roles: roles.map(({ title, start, end, responsibilities, technologies, contributions }) => ({
      title,
      start,
      end,
      ...(responsibilities.length ? { responsibilities } : {}),
      ...(contributions?.length ? { contributions } : {}),
      ...(technologies.length ? { technologies } : {}),
    })),
  })),
);

const tier = (name: string) =>
  allSkills
    .filter((skill) => skill.tier === name)
    .map((skill) => `    "${skill.name}",`)
    .join("\n");

const skillsTs = `/** core: used heavily in shipped work. working: built at least one project. explored: studied or tried. */
export const skills = {
  core: [
${tier("core")}
  ],
  working: [
${tier("working")}
  ],
  explored: [
${tier("explored")}
  ],
} as const;
`;

const educationMd = `# Education

**${education.degree}**, specializing in ${education.specialization}
${education.institution}, ${education.place}
${education.start} to ${education.end}

## Certifications

${certifications
  .map(
    (item) =>
      `- ${item.name}, ${item.issuer}${item.date ? ` (${item.date})` : ""}${item.verifyUrl ? `\n  Certificate: ${item.verifyUrl}` : ""}`,
  )
  .join("\n")}
`;

const contactJson = json({
  name: profile.name,
  email: profile.email,
  website: profile.url,
  github: profile.links.github,
  linkedin: profile.links.linkedin,
  location: profile.location.current,
  available: profile.availability.open,
  seeking: profile.availability.open ? profile.availability.seeking : [],
});

function readme(project: Project, study: CaseStudy): string {
  return `# ${project.name}

${project.tagline}.

Status: ${project.status.label}
Role: ${study.role.title}

## Problem

${study.problem.join("\n\n")}

## Solution

${study.solution.join("\n\n")}

## Stack

${project.stack.map((tech) => `- ${tech}`).join("\n")}
${
  study.decisions?.length
    ? `
## Decisions

${study.decisions.map((item) => `### ${item.decision}\n\n${item.why}`).join("\n\n")}
`
    : ""
}
## Links

${[
  `- Case study: /projects/${project.slug}`,
  project.links.live ? `- Live: ${project.links.live}` : null,
  project.links.source ? `- Source: ${project.links.source}` : "- Source: not public",
]
  .filter(Boolean)
  .join("\n")}
`;
}

async function githubJson(): Promise<string> {
  const data = await getGitHubOverview();
  if (!data.available) return json({ available: false, reason: data.reason });
  return json({
    profile: data.url,
    publicRepositories: data.publicRepos,
    ...(data.stars ? { stars: data.stars } : {}),
    memberSince: data.since.slice(0, 10),
    mainLanguages: Object.fromEntries(data.languages.map((item) => [item.name, item.count])),
    recentlyPushed: data.repos.slice(0, 5).map((repo) => ({ name: repo.name, pushed: repo.pushedAt.slice(0, 10) })),
    fetchedAt: data.fetchedAt,
  });
}

const code = async (path: string, language: string, label: string, source: string): Promise<EngineerFile> => ({
  kind: "code",
  path,
  name: path.split("/").pop() ?? path,
  language,
  label,
  source,
  html: await highlight(source.trimEnd(), language, { scrolls: false }),
});

export async function getEngineerFiles(): Promise<EngineerFile[]> {
  const projectFiles = featuredProjects.flatMap((project) => {
    const study = caseStudies.find((item) => item.slug === project.slug);
    if (!study) return [];
    return [
      code(`projects/${project.slug}/README.md`, "markdown", "Markdown", readme(project, study)),
      Promise.resolve<EngineerFile>({
        kind: "diagram",
        path: `projects/${project.slug}/architecture.diagram`,
        name: "architecture.diagram",
        label: "Diagram",
        diagram: study.architecture,
      }),
    ];
  });

  return Promise.all([
    code("about.md", "markdown", "Markdown", aboutMd),
    code("experience.json", "json", "JSON", experienceJson),
    code("skills.ts", "typescript", "TypeScript", skillsTs),
    code("education.md", "markdown", "Markdown", educationMd),
    ...projectFiles,
    Promise.resolve<EngineerFile>({ kind: "resume", path: "resume.pdf", name: "resume.pdf", label: "PDF" }),
    code("contact.json", "json", "JSON", contactJson),
    githubJson().then((source) => code("github.json", "json", "JSON", source)),
  ]);
}
