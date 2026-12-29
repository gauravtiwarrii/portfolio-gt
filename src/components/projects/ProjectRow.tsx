import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { Project } from "@/types";
import { ProjectName } from "./ProjectName";

/** One line in a project list. Goes to the case study, else the live site or source, which get an arrow. */
export function ProjectRow({ project }: { project: Project }) {
  const internal = project.caseStudy ? `/projects/${project.slug}` : null;
  const external = project.links.live ?? project.links.source;
  const body = (
    <>
      <span className="row-name">{internal ? <ProjectName slug={project.slug}>{project.name}</ProjectName> : project.name}</span>
      <span className="row-text">{project.tagline}</span>
      <span className="row-meta">{project.period ?? project.status.label}</span>
      <span className="row-arrow" aria-hidden="true">
        {!internal && external ? <ArrowUpRight size={18} /> : null}
      </span>
    </>
  );

  if (internal) {
    return (
      <Link href={internal} className="row">
        {body}
      </Link>
    );
  }
  if (external) {
    return (
      <a href={external} className="row">
        {body}
      </a>
    );
  }
  return <div className="row">{body}</div>;
}
