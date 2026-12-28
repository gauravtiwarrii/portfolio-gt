import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyView } from "@/components/projects/CaseStudyView";
import { JsonLd } from "@/components/ui/JsonLd";
import { getCaseStudy } from "@/content/projects";
import { caseStudyProjects, getProject } from "@/data/projects";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, graph, personSchema, projectSchema } from "@/lib/schema";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudyProjects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project) return {};
  return pageMetadata({
    ownImage: true,
    title: `${project.name}: ${project.tagline}`,
    description: project.summary.length > 160 ? `${project.summary.slice(0, 157).replace(/\s+\S*$/, "")}…` : project.summary,
    path: `/projects/${slug}`,
    type: "article",
  });
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = getProject(slug);
  const study = getCaseStudy(slug);
  if (!project || !study) notFound();
  const index = caseStudyProjects.findIndex((item) => item.slug === slug);
  const next = caseStudyProjects[(index + 1) % caseStudyProjects.length]!;

  return (
    <>
      <JsonLd
        data={graph(
          projectSchema(project),
          personSchema(),
          breadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Projects", path: "/projects" },
            { name: project.name, path: `/projects/${slug}` },
          ]),
        )}
      />
      <CaseStudyView project={project} study={study} next={next} />
    </>
  );
}
