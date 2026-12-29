import { SkillFacade, type FacadeProject } from "@/components/skills/SkillFacade";
import { SectionHead } from "@/components/ui/SectionHead";
import { allProjectsByDate } from "@/data/projects";
import { allSkills, skillCategories, tierLabels } from "@/data/skills";

const used = new Set(allSkills.flatMap((skill) => skill.projects));
const projects: FacadeProject[] = allProjectsByDate
  .filter((project) => used.has(project.slug))
  .map((project) => ({
    slug: project.slug,
    name: project.name,
    href: project.caseStudy ? `/projects/${project.slug}` : (project.links.live ?? project.links.source),
  }));

export function Skills() {
  return (
    <section id="skills" className="section" aria-label="Skills">
      <div className="shell">
        <SkillFacade categories={skillCategories} projects={projects} tiers={tierLabels} initial="pylake">
          <SectionHead title="Skills, traced to the work">
            Pick a project and the windows light up for everything it took. Pick a window to see where I used it.
            Anything I&apos;ve only studied has its blinds down.
          </SectionHead>
        </SkillFacade>
      </div>
    </section>
  );
}
