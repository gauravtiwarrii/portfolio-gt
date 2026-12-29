import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { GitHubIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import type { Project } from "@/types";

/** Live site, source and case study. Only links that exist are shown. */
export function ProjectLinks({
  project,
  caseStudy = true,
  lead = "case-study",
  className,
}: {
  project: Project;
  caseStudy?: boolean;
  /** Which link gets the solid button. */
  lead?: "case-study" | "live";
  className?: string;
}) {
  const { live, source } = project.links;
  const study = caseStudy && project.caseStudy ? (
    <Link
      key="study"
      href={`/projects/${project.slug}`}
      className={cn("btn", lead === "case-study" ? "btn-solid" : "btn-line")}
      aria-label={`Read the ${project.name} case study`}
    >
      Case Study
    </Link>
  ) : null;
  const liveLabel = project.status.label.startsWith("Demo") ? "Demo page" : "Live site";
  const site = live ? (
    <a
      key="live"
      href={live}
      className={cn("btn", lead === "live" ? "btn-solid" : "btn-line")}
      aria-label={`${liveLabel}: ${project.name}`}
    >
      {liveLabel} <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  ) : null;

  if (!study && !site && !source) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-2.5", className)}>
      {lead === "live" ? [site, study] : [study, site]}
      {source ? (
        <a href={source} className="btn btn-quiet btn-source" aria-label={`${project.name} source on GitHub`}>
          <GitHubIcon width={16} height={16} /> <span>GitHub</span>
        </a>
      ) : null}
    </div>
  );
}
