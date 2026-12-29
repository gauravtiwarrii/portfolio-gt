import Link from "next/link";
import { ArchitectureDiagram } from "@/components/projects/ArchitectureDiagram";
import { MedallionDemo } from "@/components/projects/MedallionDemo";
import { ProjectLinks } from "@/components/projects/ProjectLinks";
import { ProjectName, sign } from "@/components/projects/ProjectName";
import { ProjectRow } from "@/components/projects/ProjectRow";
import { ProjectStatus } from "@/components/projects/ProjectStatus";
import { Shot } from "@/components/projects/Shot";
import { ShotTabs } from "@/components/projects/ShotTabs";
import { SpecSheet } from "@/components/projects/SpecSheet";
import { SectionHead } from "@/components/ui/SectionHead";
import { getCaseStudy } from "@/content/projects";
import { archiveProjects, getProject, projects } from "@/data/projects";
import type { Project } from "@/types";

function required(slug: string) {
  const project = getProject(slug);
  const study = getCaseStudy(slug);
  if (!project || !study) throw new Error(`Missing project data for "${slug}"`);
  return { project, study };
}

/**
 * Each main project gets a room of its own: its colour, its light and its own kind
 * of evidence. Its door slides to one side as you scroll up to it.
 */
function Room({ project, door = "left", children }: { project: Project; door?: "left" | "right"; children: React.ReactNode }) {
  return (
    <article className="room" data-room={project.slug} data-door={door} aria-labelledby={`work-${project.slug}`}>
      <div className="shell">
        <h3 id={`work-${project.slug}`} {...sign(project.name)}>
          <ProjectName slug={project.slug}>{project.name}</ProjectName>
        </h3>
        {children}
      </div>
    </article>
  );
}

const Tagline = ({ project }: { project: Project }) => (
  <p className="max-w-[30rem] text-heading text-balance text-fg-2">{project.tagline}</p>
);

function PyLake() {
  const { project, study } = required("pylake");
  return (
    <Room project={project}>
      <div className="room-head">
        <Tagline project={project} />
        <div>
          <p className="text-lead">{project.summary}</p>
          <ProjectLinks project={project} className="mt-6" />
          <ProjectStatus status={project.status} className="mt-5" />
        </div>
      </div>

      <div className="mt-10 lg:mt-14">
        <ShotTabs
          shots={study.screenshots ?? []}
          address="pylake.hellogaurav.me"
          sizes="(min-width: 100rem) 92rem, 94vw"
          note={study.screenshotNote}
        />
      </div>

      <div className="room-head">
        <h4 className="text-title">Refine eight messy orders</h4>
        <p className="max-w-[40rem] text-fg-2">
          This is the idea behind PyLake, small enough to hold. Switch a rule off and watch the answer in Gold go
          wrong. The orders are made up. The rules are real code running in your browser.
        </p>
      </div>
      <div className="mt-8">
        <MedallionDemo heading="h4" />
      </div>
    </Room>
  );
}

function MedSarthi() {
  const { project, study } = required("medsarthi");
  const phone = study.screenshots?.find((shot) => shot.frame === "phone");
  return (
    <Room project={project} door="right">
      <div className="room-split">
        <div>
          <Tagline project={project} />
          <p className="mt-6 text-fg-2">{project.summary}</p>
          <ProjectLinks project={project} className="mt-7" />
          <ProjectStatus status={project.status} className="mt-5" />
        </div>
        <div className="room-view">
          {study.walkthrough ? (
            <Shot shot={study.walkthrough} address="medsarthihealthcare.com" sizes="(min-width: 64rem) 62vw, 92vw" />
          ) : null}
        </div>
      </div>
      <div className="consent">
        <figure>
          <blockquote className="text-title">
            “The version of this notice, and the date and time you agree to it, are recorded with your request.”
          </blockquote>
          <figcaption className="mt-5 text-fg-2">From the consent step I designed and built</figcaption>
        </figure>
        {phone ? <Shot shot={phone} sizes="17rem" /> : null}
      </div>
    </Room>
  );
}

function Raew() {
  const { project, study } = required("raew");
  return (
    <Room project={project}>
      <div className="room-split" data-view="left">
        <div>
          <Tagline project={project} />
          <p className="mt-6 text-fg-2">{project.summary}</p>
          <ProjectLinks project={project} className="mt-7" />
          <ProjectStatus status={project.status} className="mt-5" />
        </div>
        <div className="room-view">
          {study.walkthrough ? (
            <Shot shot={study.walkthrough} address="raew.in" sizes="(min-width: 64rem) 62vw, 92vw" />
          ) : null}
        </div>
      </div>
      <SpecSheet />
    </Room>
  );
}

function InvestIQ() {
  const { project, study } = required("investiq");
  return (
    <Room project={project} door="right">
      <div className="room-head">
        <Tagline project={project} />
        <div>
          <p className="text-lead">{project.summary}</p>
          <ProjectLinks project={project} className="mt-6" />
          <ProjectStatus status={project.status} className="mt-5" />
        </div>
      </div>
      <ArchitectureDiagram diagram={study.architecture} initial="reviewer" className="mt-14 lg:mt-20" />
      <p className="mt-8 text-small text-fg-3">{project.origin}. A demonstration, not financial advice.</p>
    </Room>
  );
}

export function Work() {
  return (
    <section id="work" aria-label="Work">
      <div className="shell pt-[var(--section)] pb-[clamp(3rem,2rem+4vw,6rem)]">
        <SectionHead
          title="Four systems I can take you through"
          action={
            <Link href="/projects" className="go">
              See all {projects.length} projects
            </Link>
          }
        >
          A platform of my own, two live business sites, and an experiment in making AI agents check each other.
        </SectionHead>
      </div>

      <PyLake />
      <MedSarthi />
      <Raew />
      <InvestIQ />

      <div className="shell section">
        <h3 className="text-title">More work</h3>
        <ul className="rows mt-8">
          {archiveProjects
            .filter((project) => project.caseStudy || project.links.live)
            .slice(0, 6)
            .map((project) => (
              <li key={project.slug}>
                <ProjectRow project={project} />
              </li>
            ))}
        </ul>
        <Link href="/projects" className="btn btn-line mt-8">
          Browse and filter all {projects.length}
        </Link>
      </div>
    </section>
  );
}
