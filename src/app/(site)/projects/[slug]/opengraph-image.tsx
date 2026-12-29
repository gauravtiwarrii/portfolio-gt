import { caseStudyProjects, getProject } from "@/data/projects";
import { ogSize, renderOg } from "@/lib/og";

export const alt = "Case study by Gaurav Tiwari";
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return caseStudyProjects.map(({ slug }) => ({ slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProject(slug);
  return renderOg({ title: project?.name ?? "Projects", kicker: project?.tagline, room: slug });
}
