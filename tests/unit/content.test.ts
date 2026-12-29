import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { getCaseStudy } from "@/content/projects";
import { legal } from "@/content/legal";
import { certifications } from "@/data/certifications";
import { experience, milestones } from "@/data/experience";
import { legalNav, mainNav } from "@/data/navigation";
import * as profileData from "@/data/profile";
import { caseStudyProjects, featuredProjects, projects } from "@/data/projects";
import { allSkills } from "@/data/skills";

const root = process.cwd();
const publicFile = (path: string) => join(root, "public", path);
const studies = caseStudyProjects.map((project) => ({ project, study: getCaseStudy(project.slug)! }));
/** Everything a visitor could read, page or bundle. */
const everything = JSON.stringify([profileData, projects, experience, milestones, certifications, allSkills, studies, legal]);

describe("projects", () => {
  it("have unique, clean addresses", () => {
    const slugs = projects.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("keep every address the old site had", () => {
    const now = caseStudyProjects.map((project) => project.slug);
    for (const slug of ["splitsmart", "investiq", "chatpulse", "flight-delay-prediction", "real-time-retail-data-pipeline", "distributed-web-crawler"]) {
      expect(now).toContain(slug);
    }
  });

  it("feature exactly four, all with full case studies", () => {
    expect(featuredProjects.map((project) => project.slug)).toEqual(["pylake", "medsarthi", "raew", "investiq"]);
    for (const project of featuredProjects) expect(project.caseStudy).toBe("full");
  });

  it("only link to secure addresses", () => {
    for (const project of projects) {
      for (const link of Object.values(project.links)) if (link) expect(new URL(link).protocol).toBe("https:");
    }
  });
});

describe("case studies", () => {
  it.each(studies.map(({ project, study }) => [project.slug, study] as const))("%s is complete", (_slug, study) => {
    expect(study.overview.length).toBeGreaterThan(0);
    expect(study.problem.length).toBeGreaterThan(0);
    expect(study.solution.length).toBeGreaterThan(0);
    expect(study.outcomes.length).toBeGreaterThan(0);
    expect(study.architecture.description.length).toBeGreaterThan(60);
  });

  it("have screenshots that exist, with the size they claim and a real description", async () => {
    for (const { study } of studies) {
      for (const shot of study.screenshots ?? []) {
        for (const src of [shot.src, shot.srcLight].filter((item) => item !== undefined)) {
          const { width, height } = await sharp(publicFile(src)).metadata();
          expect({ src, width, height }).toEqual({ src, width: shot.width, height: shot.height });
        }
        expect(shot.alt.length, shot.src).toBeGreaterThan(20);
      }
    }
  });
});

describe("files and references", () => {
  it("offers resumes that exist", () => {
    for (const resume of profileData.resumes) {
      expect(statSync(publicFile(resume.href)).size).toBeGreaterThan(10_000);
      expect(readFileSync(publicFile(resume.href)).subarray(0, 5).toString()).toBe("%PDF-");
    }
    expect(existsSync(publicFile("profile.png"))).toBe(true);
  });

  it("has an icon for every skill that asks for one", () => {
    const sprite = readFileSync(publicFile("tech-icons.svg"), "utf8");
    for (const skill of allSkills) if (skill.icon) expect(sprite, skill.name).toContain(`id="${skill.icon}"`);
  });

  it("only names projects that exist", () => {
    const known = new Set(projects.map((project) => project.slug));
    const used = [...allSkills.flatMap((skill) => skill.projects), ...experience.flatMap((entry) => entry.roles.flatMap((role) => role.projects ?? []))];
    for (const slug of used) expect(known.has(slug), slug).toBe(true);
  });

  it("points the menus at real pages", () => {
    const pages = ["", "/about", "/projects", "/blog", "/contact", "/privacy-policy", "/terms", "/cookie-policy", "/disclaimer"];
    for (const { href } of [...mainNav, ...legalNav]) expect(pages).toContain(href.split("#")[0]!.replace(/\/$/, ""));
  });
});

describe("what must never be public", () => {
  it("no phone numbers, and no email address but the public one", () => {
    expect(everything).not.toMatch(/(?:\+91|\b0)[\s-]?\d{5}[\s-]?\d{5}\b/);
    expect(new Set(everything.match(/[\w.+-]+@[\w-]+\.[\w.]+\w/g))).toEqual(new Set([profileData.profile.email]));
  });

  it("no filler, no notes to self, no unfinished entries", () => {
    expect(everything).not.toMatch(/lorem|ipsum|\bTODO\b|\bTBD\b|\bFIXME\b|to verify|placeholder|\bxxx\b/i);
    for (const role of experience.flatMap((entry) => entry.roles)) {
      expect(role.start).toMatch(/^\d{4}-\d{2}$/);
      expect(role.end === "" || role.end >= role.start).toBe(true);
    }
  });

  it("no grade unless someone sets one", () => {
    expect(profileData.education.grade).toBe("");
    expect(everything).not.toMatch(/\bC?GPA\b/);
  });
});
