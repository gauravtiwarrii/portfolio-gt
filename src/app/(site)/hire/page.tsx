import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/hire/PrintButton";
import { ViewSwitch } from "@/components/layout/ViewSwitch";
import { CopyButton } from "@/components/ui/CopyButton";
import { JsonLd } from "@/components/ui/JsonLd";
import { ResumeMenu } from "@/components/ui/ResumeMenu";
import { certifications } from "@/data/certifications";
import { formatRange, experience } from "@/data/experience";
import { displayDomain, education, profile } from "@/data/profile";
import { getProject } from "@/data/projects";
import { skillCategories } from "@/data/skills";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, graph, personSchema } from "@/lib/schema";

export const metadata: Metadata = pageMetadata({
  title: "For recruiters: a 60-second summary",
  description:
    "Gaurav Tiwari on one printable page: roles, core skills, experience, best three projects, education, availability and contact details.",
  path: "/hire",
  type: "profile",
});

/** Three projects that show three different things. */
const best = [
  { slug: "pylake", shows: "Data platform design, end to end" },
  { slug: "investiq", shows: "AI agents with real engineering limits around them" },
  { slug: "raew", shows: "Shipping and running a site for a real company" },
] as const;

const coreGroups = skillCategories
  .map((category) => ({
    name: category.name,
    skills: category.skills.filter((skill) => skill.tier === "core").map((skill) => skill.name),
  }))
  .filter((group) => group.skills.length);

export default function HirePage() {
  return (
    <div className="page-top hire pb-[var(--section)]">
      <JsonLd
        data={graph(personSchema(), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Recruiter view", path: "/hire" }]))}
      />
      <div className="shell">
        <div className="no-print mb-12 flex flex-wrap items-center justify-between gap-4">
          <ViewSwitch />
          <div className="flex flex-wrap gap-2.5">
            <PrintButton />
            <ResumeMenu size="md" />
          </div>
        </div>

        <header className="hire-head grid gap-x-16 gap-y-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h1 className="text-display">{profile.name}</h1>
            <p className="mt-2 text-heading text-fg-2">{profile.role}</p>
          </div>
          <address className="grid gap-1 not-italic lg:col-span-5">
            <span className="flex flex-wrap items-center gap-x-3">
              <a href={`mailto:${profile.email}`} className="link font-medium">
                {profile.email}
              </a>
              <CopyButton value={profile.email} label="Copy email address" className="icon-btn no-print -my-2" />
            </span>
            <a href={profile.links.linkedin} className="link w-fit text-fg-2">
              {profile.links.linkedin.replace(/^https:\/\/(www\.)?|\/$/g, "")}
            </a>
            <a href={profile.links.github} className="link w-fit text-fg-2">
              {profile.links.github.replace("https://", "")}
            </a>
            <span className="print-only hidden">{displayDomain}</span>
          </address>
        </header>

        <p className="mt-10 max-w-[52rem] text-lead">
          {profile.summary} I&apos;m in the final stretch of a Computer Science degree, and I&apos;ve already built a
          lakehouse platform of my own, a multi-agent research app and live websites for two businesses.
        </p>

        <dl className="hire-facts keep">
          <div>
            <dt>Availability</dt>
            <dd>
              {profile.availability.open ? (
                <span className="flex items-center gap-2.5">
                  <span className="status-dot no-print" aria-hidden="true" /> {profile.availability.label}
                </span>
              ) : (
                "Not looking right now"
              )}
            </dd>
          </div>
          {profile.availability.open ? (
            <>
              <div>
                <dt>Looking for</dt>
                <dd>{profile.availability.seeking.join(", ")}</dd>
              </div>
              <div>
                <dt>Roles</dt>
                <dd>{profile.availability.roles.join(", ")}</dd>
              </div>
            </>
          ) : null}
          <div>
            <dt>Location</dt>
            <dd>{profile.location.current}</dd>
          </div>
        </dl>

        <section aria-labelledby="hire-skills" className="hire-skills keep">
          <h2 id="hire-skills">Core skills</h2>
          <dl>
            {coreGroups.map((group) => (
              <div key={group.name}>
                <dt>{group.name}</dt>
                <dd>{group.skills.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <div className="hire-grid">
          <section aria-labelledby="hire-projects">
            <h2 id="hire-projects">Best three projects</h2>
            <ol className="grid gap-7">
              {best.map(({ slug, shows }) => {
                const project = getProject(slug);
                if (!project) return null;
                return (
                  <li key={slug} className="keep">
                    <h3 className="font-medium">
                      <Link href={`/projects/${slug}`} className="link">
                        {project.name}
                      </Link>
                      <span className="font-normal text-fg-3"> {shows}</span>
                    </h3>
                    <p className="mt-1.5 text-fg-2">{project.summary}</p>
                    <p className="mt-1.5 flex flex-wrap items-baseline gap-x-5 text-small text-fg-3">
                      <span>{project.stack.slice(0, 6).join(", ")}</span>
                      {project.links.live ? (
                        <a href={project.links.live} className="go text-fg-2" data-out>
                          {project.links.live.replace(/^https?:\/\/|\/$/g, "")}
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </a>
                      ) : null}
                    </p>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="hire-side">
            <section aria-labelledby="hire-experience">
              <h2 id="hire-experience">Experience</h2>
              <ul className="grid gap-6">
                {experience.flatMap((entry) =>
                  entry.roles.map((role) => (
                    <li key={role.title} className="keep">
                      <h3 className="font-medium">{role.title}</h3>
                      <p className="text-fg-3">
                        {entry.organization},{" "}
                        <span className="whitespace-nowrap">{formatRange(role.start, role.end)}</span>
                      </p>
                      {role.responsibilities.length ? (
                        <p className="mt-1.5 text-fg-2">{role.responsibilities.join(" ")}</p>
                      ) : null}
                    </li>
                  )),
                )}
              </ul>
            </section>

            <section aria-labelledby="hire-education">
              <h2 id="hire-education">Education</h2>
              <p className="font-medium">
                {education.degree}, {education.specialization}
              </p>
              <p className="text-fg-3">
                {education.institution}, {education.start} to {education.end}
              </p>
              <ul className="mt-4 grid gap-1.5 text-fg-2">
                {certifications.map((item) => (
                  <li key={item.name}>
                    {item.name}, {item.issuer}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className="no-print mt-20 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
          <p className="text-heading">Seen enough to talk?</p>
          <Link href="/contact" className="btn btn-solid btn-lg">
            Contact Gaurav
          </Link>
        </div>
      </div>
    </div>
  );
}
