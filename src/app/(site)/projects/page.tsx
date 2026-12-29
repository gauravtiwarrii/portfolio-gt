import type { Metadata } from "next";
import { ProjectExplorer } from "@/components/projects/ProjectExplorer";
import { JsonLd } from "@/components/ui/JsonLd";
import { SectionHead } from "@/components/ui/SectionHead";
import { allProjectsByDate, caseStudyProjects } from "@/data/projects";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, graph, personSchema, projectSchema } from "@/lib/schema";

export const metadata: Metadata = pageMetadata({
  title: "Projects",
  description:
    "Every project by Gaurav Tiwari: PyLake, MedSarthi, RAEW, InvestIQ and more, across data engineering, AI, full-stack development and analytics.",
  path: "/projects",
});

export default function ProjectsPage() {
  return (
    <div className="page-top pb-[var(--section)]">
      <JsonLd
        data={graph(
          personSchema(),
          ...caseStudyProjects.map(projectSchema),
          breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Projects", path: "/projects" }]),
        )}
      />
      <div className="shell">
        <SectionHead as="h1" title="Projects">
          Products, client work, take-home projects and coursework, each labelled as what it is. If a project has no
          public source, it says so.
        </SectionHead>
        <div className="mt-12">
          <ProjectExplorer projects={allProjectsByDate} />
        </div>
      </div>
    </div>
  );
}
