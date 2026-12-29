"use client";

import Link from "next/link";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { TechIcon } from "@/components/ui/TechIcon";
import { useMotionPreference } from "@/hooks/use-preferences";
import type { SkillCategory, SkillTier } from "@/types";

export interface FacadeProject {
  slug: string;
  name: string;
  /** Case study, live site or source. Absent when nothing is public. */
  href?: string;
}

interface SkillFacadeProps {
  categories: readonly SkillCategory[];
  projects: readonly FacadeProject[];
  tiers: Record<SkillTier, { label: string; description: string }>;
  /** The project whose windows are lit to begin with. */
  initial: string;
  /** The section's heading. It shares a row with the list of projects. */
  children: React.ReactNode;
}

type Choice = { kind: "project" | "skill" | "tier"; key: string };

const TIERS: readonly SkillTier[] = ["core", "working", "explored"];

/** Windows across, per breakpoint in skills.css. */
const WIDTHS = [10, 8, 6, 4, 3] as const;

/** People don't switch their lights on in order, so the windows don't either. */
const delay = (index: number) => `${((index * 37) % 23) * 13}ms`;

/** The widths at which a floor has room for this many extra panes, "10 6" for example. */
const blanks = (count: number) =>
  Array.from({ length: Math.max(...WIDTHS) - 1 }, (_, index) =>
    WIDTHS.filter((across) => index < (across - (count % across)) % across).join(" "),
  ).filter(Boolean);

/**
 * Every technology is a window and every field is a floor. Pick a project and
 * the windows it needed light up. Pick a window to see where I used it.
 */
export function SkillFacade({ categories, projects, tiers, initial, children }: SkillFacadeProps) {
  const id = useId();
  const [chosen, setChosen] = useState<Choice>({ kind: "project", key: initial });
  const [preview, setPreview] = useState<string | null>(null);
  const [pointed, setPointed] = useState<string | null>(null);
  const building = useRef<HTMLDivElement>(null);
  const torch = useRef<HTMLElement>(null);
  const motion = useMotionPreference();

  // The lamps wait until someone is there to see them come on.
  useEffect(() => {
    const node = building.current;
    if (motion !== "full" || !node || node.getBoundingClientRect().top < window.innerHeight) return;
    node.dataset.asleep = "";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        delete node.dataset.asleep;
        observer.disconnect();
      },
      { rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      delete node.dataset.asleep;
    };
  }, [motion]);

  /** At night the mouse is a torch that shines on the building. */
  const shine = (event: React.PointerEvent) => {
    if (event.pointerType !== "mouse" || motion !== "full" || !building.current || !torch.current) return;
    const box = building.current.getBoundingClientRect();
    torch.current.style.translate = `${Math.round(event.clientX - box.left)}px ${Math.round(event.clientY - box.top)}px`;
  };

  const skills = useMemo(() => categories.flatMap((category) => category.skills), [categories]);
  const projectBySlug = useMemo(() => new Map(projects.map((project) => [project.slug, project])), [projects]);
  const order = useMemo(() => new Map(skills.map((skill, index) => [skill.name, index])), [skills]);

  const shown: Choice = preview ? { kind: "project", key: preview } : chosen;
  const lit = useMemo(
    () =>
      new Set(
        skills
          .filter((skill) =>
            shown.kind === "project"
              ? skill.projects.includes(shown.key)
              : shown.kind === "tier"
                ? skill.tier === shown.key
                : skill.name === shown.key,
          )
          .map((skill) => skill.name),
      ),
    [skills, shown.kind, shown.key],
  );

  // Pointing at a window names its projects without touching the lights.
  const asked = skills.find((skill) => skill.name === (pointed ?? (chosen.kind === "skill" ? chosen.key : null)));
  const named = new Set(asked ? asked.projects : shown.kind === "project" ? [shown.key] : []);

  const choose = (value: string) => {
    const [kind, key] = value.split(":") as [Choice["kind"], string];
    setChosen({ kind, key });
  };

  return (
    <div className="facade-board">
      <div className="facade-head">
        <div>
          {children}
          <div className="facade-tiers" role="group" aria-label="How much I use it">
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                className="tier"
                data-tier={tier}
                aria-pressed={chosen.kind === "tier" && chosen.key === tier}
                onClick={() => setChosen({ kind: "tier", key: tier })}
              >
                <span className="tier-pane" aria-hidden="true" />
                {tiers[tier].label}
              </button>
            ))}
          </div>
        </div>
        <ul className="lineage-projects" aria-label="Projects">
          {projects.map((project) => (
            <li key={project.slug}>
              <button
                type="button"
                className="lineage-project"
                data-lit={named.has(project.slug) ? "" : undefined}
                aria-pressed={chosen.kind === "project" && chosen.key === project.slug}
                onClick={() => setChosen({ kind: "project", key: project.slug })}
                onPointerEnter={(event) => event.pointerType === "mouse" && setPreview(project.slug)}
                onPointerLeave={() => setPreview(null)}
              >
                {project.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="facade-pick">
        <label htmlFor={`${id}-pick`} className="field-label">
          Light the windows for
        </label>
        <select
          id={`${id}-pick`}
          className="field"
          value={chosen.kind === "skill" ? "" : `${chosen.kind}:${chosen.key}`}
          onChange={(event) => choose(event.target.value)}
        >
          {chosen.kind === "skill" ? <option value="">{chosen.key}</option> : null}
          <optgroup label="A project">
            {projects.map((project) => (
              <option key={project.slug} value={`project:${project.slug}`}>
                {project.name}
              </option>
            ))}
          </optgroup>
          <optgroup label="How much I use it">
            {TIERS.map((tier) => (
              <option key={tier} value={`tier:${tier}`}>
                {tiers[tier].label}
              </option>
            ))}
          </optgroup>
        </select>
      </div>

      <div>
        <div ref={building} className="facade" onPointerMove={shine}>
          <i ref={torch} className="facade-torch" aria-hidden="true" />
          {categories.map((category) => (
            <section key={category.id} className="facade-floor" aria-labelledby={`skills-${category.id}`}>
              <h3 id={`skills-${category.id}`}>{category.name}</h3>
              <ul>
                {category.skills.map((skill) => (
                  <li key={skill.name}>
                    <button
                      type="button"
                      className="skill"
                      data-tier={skill.tier}
                      data-lit={lit.has(skill.name) ? "" : undefined}
                      aria-pressed={chosen.kind === "skill" && chosen.key === skill.name}
                      style={{ "--wait": delay(order.get(skill.name) ?? 0) } as React.CSSProperties}
                      onClick={() => setChosen({ kind: "skill", key: skill.name })}
                      onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(skill.name)}
                      onPointerLeave={() => setPointed(null)}
                    >
                      <TechIcon icon={skill.icon} name={skill.name} />
                      {skill.name}
                    </button>
                  </li>
                ))}
                {blanks(category.skills.length).map((across, index) => (
                  <li key={index} className="blank-pane" data-across={across} aria-hidden="true" />
                ))}
              </ul>
            </section>
          ))}
        </div>

        <Caption
          choice={chosen}
          skills={skills}
          projects={projectBySlug}
          tier={chosen.kind === "tier" ? tiers[chosen.key as SkillTier] : undefined}
          tiers={tiers}
        />
      </div>
    </div>
  );
}

function Caption({
  choice,
  skills,
  projects,
  tier,
  tiers,
}: {
  choice: Choice;
  skills: SkillCategory["skills"];
  projects: ReadonlyMap<string, FacadeProject>;
  tier?: { label: string; description: string };
  tiers: SkillFacadeProps["tiers"];
}) {
  let text: React.ReactNode = null;

  if (choice.kind === "project") {
    const project = projects.get(choice.key);
    const used = skills.filter((skill) => skill.projects.includes(choice.key)).map((skill) => skill.name);
    text = (
      <>
        {project?.name} uses {used.length} of these<span className="sr-only">: {used.join(", ")}</span>.{" "}
        {project?.href ? <ProjectLink project={project}>See the project</ProjectLink> : null}
      </>
    );
  } else if (tier) {
    const count = skills.filter((skill) => skill.tier === choice.key).length;
    text = (
      <>
        {tier.label}: {count} of these. {tier.description}.
      </>
    );
  } else {
    const skill = skills.find((item) => item.name === choice.key);
    const where = (skill?.projects ?? []).flatMap((slug) => projects.get(slug) ?? []);
    if (skill) {
      text = (
        <>
          {skill.name}, {tiers[skill.tier].label.toLowerCase()}.{" "}
          {where.length ? "Used in " : "Studied or tried, with no public project yet."}
          {where.map((project, index) => (
            <span key={project.slug}>
              {index > 0 ? (index === where.length - 1 ? " and " : ", ") : ""}
              {project.href ? <ProjectLink project={project}>{project.name}</ProjectLink> : project.name}
            </span>
          ))}
          {where.length ? "." : ""}
        </>
      );
    }
  }

  return (
    <p className="facade-caption" role="status">
      {text}
    </p>
  );
}

const ProjectLink = ({ project, children }: { project: FacadeProject; children: React.ReactNode }) => (
  <Link href={project.href!} className="link">
    {children}
  </Link>
);
