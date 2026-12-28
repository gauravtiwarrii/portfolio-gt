import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { Walk } from "@/components/experience/Walk";
import { ResumeMenu } from "@/components/ui/ResumeMenu";
import { SectionHead } from "@/components/ui/SectionHead";
import { frameCss } from "@/components/world/frame-css";
import { formatMonth, formatRange, milestones, experience } from "@/data/experience";
import { profile } from "@/data/profile";
import { getProject } from "@/data/projects";
import { buildTimeline, inOrder, startOf, type TimelineRow } from "@/lib/timeline";

const rows = buildTimeline(experience, milestones);
const stops = inOrder(experience, milestones);
const dateOf = ({ role, at }: TimelineRow) => (role ? formatRange(role.start, role.end) : formatMonth(at));
const titleOf = ({ role, milestone }: TimelineRow) => role?.title ?? milestone?.title;

function Rail({ row, last }: { row: TimelineRow; last: boolean }) {
  const lane = (index: number) => ({ "--lane": index }) as React.CSSProperties;
  return (
    <div className="rail" aria-hidden="true">
      <span className="rail-line" data-end={last ? "" : undefined} style={lane(0)} />
      {row.through.map((index) => (
        <span key={index} className="rail-line" data-forks={row.forks.includes(index) ? "" : undefined} style={lane(index)} />
      ))}
      {row.lane > 0 ? (
        <>
          <span className="rail-line" data-from="" data-forks={row.forks.includes(row.lane) ? "" : undefined} style={lane(row.lane)} />
          <span className="rail-merge" style={lane(row.lane)} />
        </>
      ) : null}
      {row.forks.map((index) => (
        <span key={index} className="rail-fork" style={lane(index)} />
      ))}
      <span className="rail-node" data-role={row.role ? "" : undefined} style={lane(row.lane)} />
    </div>
  );
}

function Role({ role }: { role: NonNullable<TimelineRow["role"]> }) {
  const { entry } = role;
  const projects = (role.projects ?? []).map(getProject).filter((project) => project !== undefined);
  const head = (
    <>
      <span className="block text-heading">{role.title}</span>
      <span className="mt-1 block text-body font-normal tracking-normal text-fg-2">
        {entry.organization}
        {entry.location ? `, ${entry.location}` : ""}
      </span>
    </>
  );
  if (!role.responsibilities.length) return <h3>{head}</h3>;

  return (
    <details open className="role">
      <summary>
        <h3 className="min-w-0 flex-1">{head}</h3>
        <span className="role-toggle" aria-hidden="true">
          <Plus size={18} />
        </span>
      </summary>
      <div className="role-body">
        <div>
          <h4>Responsibilities</h4>
          <ul>
            {role.responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        {role.contributions?.length ? (
          <div>
            <h4>What I worked on</h4>
            <ul>
              {role.contributions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <p className="flex flex-wrap gap-1.5 sm:col-span-2">
          {role.technologies.map((tech) => (
            <span key={tech} className="tech">
              {tech}
            </span>
          ))}
        </p>
        <p className="flex flex-wrap items-center gap-x-6 sm:col-span-2">
          {projects.map((project) => (
            <Link key={project.slug} href={`/projects/${project.slug}`} className="go">
              Read the {project.name} case study
            </Link>
          ))}
          {entry.url ? (
            <a href={entry.url} className="go text-fg-2" data-out>
              {entry.url.replace("https://", "")} <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          ) : null}
          {role.certificate ? (
            <a href={role.certificate.href} className="go text-fg-2" data-out>
              {role.certificate.label} <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          ) : null}
        </p>
      </div>
    </details>
  );
}

/** One stop of the walk: a sign next to the jetty. The list has the rest of the details. */
function Sign({ row, stop }: { row: TimelineRow; stop: number }) {
  const { role, milestone } = row;
  const project = role?.projects?.map(getProject).find((item) => item !== undefined);
  return (
    <li className="sign" data-stop={stop} style={{ zIndex: stops.length + 1 - stop }}>
      <h3>
        {milestone?.href ? (
          <Link href={milestone.href} className="link">
            {milestone.title}
          </Link>
        ) : (
          titleOf(row)
        )}
      </h3>
      <p className="sign-date" data-range={role ? "" : undefined}>
        {dateOf(row)}
      </p>
      {role ? (
        <p>
          {role.entry.organization}
          {role.entry.location ? `, ${role.entry.location}` : ""}
        </p>
      ) : (
        <p>{milestone?.detail}</p>
      )}
      {role?.contributions?.length ? (
        <ul>
          {role.contributions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : null}
      {project ? (
        <Link href={`/projects/${project.slug}`} className="go">
          Read the {project.name} case study
        </Link>
      ) : null}
    </li>
  );
}

export function Experience() {
  const { open, detail } = profile.availability;
  return (
    <section id="experience" className="section experience" aria-label="Experience">
      <Walk count={stops.length}>
        <div className="walk" style={{ "--stops": stops.length + 1 } as React.CSSProperties}>
          <div className="shell walk-head">
            <SectionHead
              title="Experience"
              action={
                <div className="flex flex-wrap gap-2.5">
                  <ResumeMenu size="md" />
                  <button type="button" className="btn btn-line show-list" data-show="list">
                    Read it as a list
                  </button>
                  <button type="button" className="btn btn-line show-walk" data-show="walk">
                    Walk it instead
                  </button>
                </div>
              }
            >
              <span className="walk-only">
                Scroll to walk from my first semester to today. Every lamp is something that happened on the way.
                <span className="walk-keys"> The left and right arrow keys go from lamp to lamp.</span>
              </span>
              <span className="list-only">Work branches off, study runs through. Read it like a commit graph, newest at the top.</span>
            </SectionHead>
          </div>

          <div className="walk-view">
            <div className="lake" data-view="walk" aria-hidden="true">
              <style href="lake-frames" precedence="default">
                {frameCss}
              </style>
              <div className="lake-fold">
                <div className="lake-sheet">
                  <div className="lake-still" />
                </div>
              </div>
            </div>
            <ol className="signs">
              {stops.map((row, index) => (
                <Sign key={row.key} row={row} stop={index + 1} />
              ))}
              {open ? (
                <li className="sign" data-stop={stops.length + 1} data-end="">
                  <h3>Ready for what comes next</h3>
                  <p>{detail}</p>
                  <Link href="/#contact" className="go">
                    Get in touch
                  </Link>
                </li>
              ) : null}
            </ol>
            <nav className="walk-rail" aria-label="Stops on the way">
              <i aria-hidden="true" />
              <ol>
                {stops.map((row, index) => (
                  <li key={row.key} style={{ "--stop": index + 1 } as React.CSSProperties}>
                    <button type="button" data-go={index + 1} aria-label={`${dateOf(row)}: ${titleOf(row)}`}>
                      <span aria-hidden="true">{formatMonth(startOf(row))}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          </div>
        </div>

        <div className="shell experience-list">
          <ol className="timeline">
            {rows.map((row, index) => (
              <li key={row.key} className="timeline-row" data-role={row.role ? "" : undefined}>
                <Rail row={row} last={index === rows.length - 1} />
                <p className="timeline-date">{dateOf(row)}</p>
                <div className="min-w-0">
                  {row.role ? <Role role={row.role} /> : null}
                  {row.milestone ? (
                    <>
                      <h3 className="font-medium">
                        {row.milestone.href ? (
                          <Link href={row.milestone.href} className="link">
                            {row.milestone.title}
                          </Link>
                        ) : (
                          row.milestone.title
                        )}
                      </h3>
                      <p className="mt-1 text-[0.9375rem] text-fg-2">{row.milestone.detail}</p>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Walk>
    </section>
  );
}
