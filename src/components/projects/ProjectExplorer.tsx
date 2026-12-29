"use client";

import { ArrowUpRight, Search } from "lucide-react";
import { AnimatePresence, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useSyncExternalStore } from "react";
import { GitHubIcon } from "@/components/ui/icons";
import { useMotionPreference } from "@/hooks/use-preferences";
import { PROJECT_CATEGORIES, type Project, type ProjectCategory } from "@/types";
import { ProjectName } from "./ProjectName";
import { ProjectStatus } from "./ProjectStatus";

const isCategory = (value: string | null): value is ProjectCategory =>
  PROJECT_CATEGORIES.includes(value as ProjectCategory);

const FILTER_EVENT = "gt-filter";
const announce = () => void window.dispatchEvent(new Event(FILTER_EVENT));
const loadFeatures = () => import("@/components/motion/list-features").then((features) => features.default);

function subscribe(onChange: () => void) {
  window.addEventListener(FILTER_EVENT, onChange);
  return () => window.removeEventListener(FILTER_EVENT, onChange);
}

/** Tells the list when something else changed the address: Back, Forward or a link to the whole archive. */
function AddressWatcher() {
  const params = useSearchParams();
  useEffect(announce, [params]);
  return null;
}

/** The address holds the filters, so a filtered view can be shared and survives a reload. */
function setFilters(query: string, category: ProjectCategory | null) {
  const params = new URLSearchParams();
  if (category) params.set("category", category);
  if (query.trim()) params.set("q", query);
  const search = params.toString();
  window.history.replaceState(null, "", search ? `?${search}` : window.location.pathname);
  announce();
}

const searchText = (project: Project) =>
  [project.name, project.fullName, project.tagline, project.summary, ...project.stack, ...project.categories]
    .join(" ")
    .toLowerCase();

const liveLabel = (project: Project) => (project.status.label.startsWith("Demo") ? "Demo page" : "Live site");

/** Search and filter over the whole archive. Rows that stay glide to their new place. */
export function ProjectExplorer({ projects }: { projects: readonly Project[] }) {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  const motion = useMotionPreference();
  const params = new URLSearchParams(search);
  const query = params.get("q")?.slice(0, 60) ?? "";
  const wanted = params.get("category");
  const category = isCategory(wanted) ? wanted : null;

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const searched = projects.filter((project) => words.every((word) => searchText(project).includes(word)));
  const found = category ? searched.filter((project) => project.categories.includes(category)) : searched;

  return (
    <div>
      {/* On its own, so the list itself is still part of the page the server sends. */}
      <Suspense fallback={null}>
        <AddressWatcher />
      </Suspense>
      <div className="grid gap-5">
        <label className="search-field">
          <span className="sr-only">Search projects</span>
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            maxLength={60}
            onChange={(event) => setFilters(event.target.value, category)}
            placeholder="Search by name or technology"
            autoComplete="off"
          />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button type="button" className="filter" aria-pressed={category === null} onClick={() => setFilters(query, null)}>
            All <span className="tnum opacity-85">{searched.length}</span>
          </button>
          {PROJECT_CATEGORIES.map((name) => (
            <button
              key={name}
              type="button"
              className="filter"
              aria-pressed={category === name}
              onClick={() => setFilters(query, category === name ? null : name)}
            >
              {name}{" "}
              <span className="tnum opacity-85">
                {searched.filter((project) => project.categories.includes(name)).length}
              </span>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-8 text-small text-fg-3" role="status">
        {found.length === projects.length ? `${projects.length} projects` : `${found.length} of ${projects.length} projects`}
      </p>

      {found.length ? (
        <LazyMotion features={loadFeatures} strict>
          <MotionConfig transition={{ duration: motion === "full" ? 0.34 : 0, ease: [0.2, 0.7, 0.2, 1] }}>
            <ul className="project-entries">
              <AnimatePresence initial={false} mode="popLayout">
                {found.map((project) => (
                  <m.li
                    key={project.slug}
                    layout={motion === "full" ? "position" : false}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={project.featured ? "project-entry room" : "project-entry"}
                    data-room={project.featured ? project.slug : undefined}
                  >
                    <div>
                      <h2 className={project.featured ? "project-sign" : "text-heading"}>
                        {project.caseStudy ? (
                          <Link href={`/projects/${project.slug}`} className="transition-colors hover:text-accent">
                            <ProjectName slug={project.slug}>{project.name}</ProjectName>
                          </Link>
                        ) : (
                          project.name
                        )}
                      </h2>
                      <ProjectStatus status={project.status} className={project.featured ? "mt-4" : "mt-2"} />
                      {project.period ? <p className="mt-1 text-small text-fg-3">{project.period}</p> : null}
                    </div>
                    <div>
                      <p className="font-medium">{project.tagline}</p>
                      <p className="mt-1.5 text-fg-2">{project.summary}</p>
                      <p className="mt-3 flex flex-wrap gap-1.5">
                        {project.stack.slice(0, 7).map((tech) => (
                          <span key={tech} className="tech">
                            {tech}
                          </span>
                        ))}
                      </p>
                    </div>
                    <div className="project-entry-links">
                      {project.caseStudy ? (
                        <Link href={`/projects/${project.slug}`} className="go" aria-label={`${project.name} case study`}>
                          Case study
                        </Link>
                      ) : null}
                      {project.links.live ? (
                        <a href={project.links.live} className="go" data-out aria-label={`${liveLabel(project)}: ${project.name}`}>
                          {liveLabel(project)}{" "}
                          <ArrowUpRight size={15} aria-hidden="true" />
                        </a>
                      ) : null}
                      {project.links.source ? (
                        <a href={project.links.source} className="go text-fg-2" aria-label={`${project.name} source on GitHub`}>
                          <GitHubIcon width={15} height={15} /> Source
                        </a>
                      ) : null}
                    </div>
                  </m.li>
                ))}
              </AnimatePresence>
            </ul>
          </MotionConfig>
        </LazyMotion>
      ) : (
        <div className="mt-4 border-t border-line-2 py-16">
          <p className="text-heading">No project matches that.</p>
          <p className="mt-2 text-fg-2">Try a technology such as Python or Next.js, or clear the filters.</p>
          <button
            type="button"
            className="btn btn-line mt-6"
            onClick={() => setFilters("", null)}
          >
            Show all projects
          </button>
        </div>
      )}
    </div>
  );
}
