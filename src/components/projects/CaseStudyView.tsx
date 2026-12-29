import Link from "next/link";
import { ArticleContents } from "@/components/blog/ArticleContents";
import { CodeBlock } from "@/components/blog/CodeBlock";
import { cn } from "@/lib/cn";
import { highlight } from "@/lib/highlight";
import type { CaseStudy, FeatureItem, Project } from "@/types";
import { ArchitectureDiagram } from "./ArchitectureDiagram";
import { ProjectLinks } from "./ProjectLinks";
import { ProjectName, sign } from "./ProjectName";
import { ProjectStatus } from "./ProjectStatus";
import { Shot } from "./Shot";
import { ShotTabs } from "./ShotTabs";

const stateLabel: Record<NonNullable<FeatureItem["state"]>, string | null> = {
  shipped: null,
  experimental: "Experimental",
  preview: "Preview",
};

function Section({ id, title, children, wide }: { id: string; title: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <section aria-labelledby={id} className="case-section">
      <h2 id={id}>{title}</h2>
      <div className={wide ? undefined : "case-text"}>{children}</div>
    </section>
  );
}

const Paragraphs = ({ items }: { items: readonly string[] }) => items.map((text) => <p key={text}>{text}</p>);

const Points = ({ items }: { items: readonly string[] }) => (
  <ul className="case-points">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

export async function CaseStudyView({ project, study, next }: { project: Project; study: CaseStudy; next: Project }) {
  const address = project.links.live?.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const shots = study.screenshots ?? [];
  const browserShots = shots.filter((shot) => shot.frame !== "phone");
  const phoneShots = shots.filter((shot) => shot.frame === "phone");
  const tabbed = browserShots.length > 1 && browserShots.every((shot) => shot.caption.includes(": "));
  const snippets = await Promise.all(
    (study.implementation ?? []).map(async (item) => ({
      ...item,
      html: item.code ? await highlight(item.code.source, item.code.language) : null,
    })),
  );

  const sections = [
    ["overview", "Overview"],
    ["problem", "Problem"],
    ["role", "My role"],
    study.challenges?.length ? ["challenges", "Challenges"] : null,
    ["solution", "Solution"],
    ["architecture", "Architecture"],
    ["stack", "Stack"],
    ["features", "Features"],
    study.decisions?.length ? ["decisions", "Design decisions"] : null,
    snippets.length ? ["implementation", "Implementation"] : null,
    shots.length > 1 && !tabbed ? ["screens", "Screens"] : null,
    study.testing?.length ? ["testing", "Testing"] : null,
    ["outcomes", "Outcomes"],
    study.lessons?.length ? ["lessons", "Lessons"] : null,
    study.future?.length ? ["future", "What comes next"] : null,
  ].filter((entry): entry is [string, string] => entry !== null);

  const nextSign = sign(next.name);

  return (
    <article>
      <div className="room case-room" data-room={project.slug}>
        <div className="shell">
          <header>
            <h1 {...sign(project.name)}>
              <ProjectName slug={project.slug}>{project.name}</ProjectName>
            </h1>
            <div className="room-head">
              <div>
                {project.fullName ? <p className="mb-4 text-heading">{project.fullName}</p> : null}
                <p className="max-w-[32rem] text-heading text-balance text-fg-2">{project.tagline}</p>
                <ProjectStatus status={project.status} className="mt-5" />
              </div>
              <div>
                <dl className="case-facts">
                  <div>
                    <dt>Role</dt>
                    <dd>{study.role.title}</dd>
                  </div>
                  {project.origin ? (
                    <div>
                      <dt>Origin</dt>
                      <dd>{project.origin}</dd>
                    </div>
                  ) : null}
                  {project.period ? (
                    <div>
                      <dt>When</dt>
                      <dd>{project.period}</dd>
                    </div>
                  ) : null}
                </dl>
                <ProjectLinks project={project} caseStudy={false} lead="live" className="mt-6" />
              </div>
            </div>
          </header>

          {browserShots[0] ? (
            <div className="mt-12 lg:mt-16">
              {tabbed && address ? (
                <ShotTabs
                  shots={browserShots}
                  address={address}
                  sizes="(min-width: 100rem) 92rem, 94vw"
                  note={study.screenshotNote}
                  priority
                />
              ) : (
                <Shot shot={browserShots[0]} address={address} sizes="(min-width: 100rem) 92rem, 94vw" priority />
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="shell">
        <div className="case-grid">
          <ArticleContents entries={sections.map(([id, text]) => ({ id, text, depth: 2 }))} />
          <div className="min-w-0">
            {study.caveat ? <p className="note mb-12">{study.caveat}</p> : null}

            <Section id="overview" title="Overview">
              <Paragraphs items={study.overview} />
            </Section>
            <Section id="problem" title="Problem">
              <Paragraphs items={study.problem} />
            </Section>
            <Section id="role" title="My role">
              <Points items={study.role.points} />
            </Section>
            {study.challenges?.length ? (
              <Section id="challenges" title="Challenges">
                {study.challenges.map((item) => (
                  <div key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.body}</p>
                  </div>
                ))}
              </Section>
            ) : null}
            <Section id="solution" title="Solution">
              <Paragraphs items={study.solution} />
            </Section>

            <Section id="architecture" title="Architecture" wide>
              <p className="case-hint">Select a part to see what it does and what flows through it.</p>
              <ArchitectureDiagram diagram={study.architecture} />
            </Section>

            <Section id="stack" title="Stack">
              <p className="flex flex-wrap gap-2">
                {project.stack.map((tech) => (
                  <span key={tech} className="tech text-[0.9375rem]">
                    {tech}
                  </span>
                ))}
              </p>
            </Section>

            <Section id="features" title="Features" wide>
              <ul className="grid gap-x-12 sm:grid-cols-2">
                {study.features.map((feature) => {
                  const label = feature.state ? stateLabel[feature.state] : null;
                  return (
                    <li key={feature.title} className="border-t border-line py-5">
                      <p className="flex items-center justify-between gap-3 font-medium">
                        {feature.title}
                        {label ? <span className="state">{label}</span> : null}
                      </p>
                      <p className="mt-1.5 text-[0.9375rem] text-fg-2">{feature.body}</p>
                    </li>
                  );
                })}
              </ul>
            </Section>

            {study.decisions?.length ? (
              <Section id="decisions" title="Design decisions">
                {study.decisions.map((item) => (
                  <div key={item.decision}>
                    <h3>{item.decision}</h3>
                    <p>{item.why}</p>
                    {item.tradeoff ? (
                      <p className="!mt-2 text-fg-3">
                        <span className="text-fg">The cost:</span> {item.tradeoff}
                      </p>
                    ) : null}
                  </div>
                ))}
              </Section>
            ) : null}

            {snippets.length ? (
              <Section id="implementation" title="Implementation" wide>
                <div className="grid grid-cols-1 gap-12">
                  {snippets.map((item) => (
                    <div key={item.title}>
                      <div className="case-text">
                        <h3>{item.title}</h3>
                        <p>{item.body}</p>
                      </div>
                      {item.code && item.html ? (
                        <div className="mt-5">
                          <CodeBlock title={item.code.caption} html={item.html} />
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </Section>
            ) : null}

            {shots.length > 1 && !tabbed ? (
              <Section id="screens" title="Screens" wide>
                <div className="case-screens" data-phone={phoneShots.length ? "" : undefined}>
                  {browserShots.slice(1).map((shot) => (
                    <figure key={shot.src}>
                      <Shot shot={shot} sizes="(min-width: 64rem) 55rem, 92vw" />
                      <figcaption>{shot.caption}</figcaption>
                    </figure>
                  ))}
                  {phoneShots.map((shot) => (
                    <figure key={shot.src} data-phone="">
                      <Shot shot={shot} sizes="16rem" />
                      <figcaption>{shot.caption}</figcaption>
                    </figure>
                  ))}
                </div>
              </Section>
            ) : null}

            {study.testing?.length ? (
              <Section id="testing" title="Testing">
                <Paragraphs items={study.testing} />
              </Section>
            ) : null}
            <Section id="outcomes" title="Outcomes">
              <Points items={study.outcomes} />
            </Section>
            {study.lessons?.length ? (
              <Section id="lessons" title="Lessons">
                <Paragraphs items={study.lessons} />
              </Section>
            ) : null}
            {study.future?.length ? (
              <Section id="future" title="What comes next">
                <Points items={study.future} />
              </Section>
            ) : null}
          </div>
        </div>
      </div>

      <Link href={`/projects/${next.slug}`} className="room next-project" data-room={next.slug} data-door="left">
        <span className="shell block">
          <span className="block text-lead text-fg-2">Next project</span>
          <span className={cn("next-name mt-3 block", nextSign.className)} style={nextSign.style}>
            <ProjectName slug={next.slug}>{next.name}</ProjectName>
          </span>
          <span className="next-tagline block max-w-[32rem] text-heading text-balance text-fg-2">{next.tagline}</span>
        </span>
      </Link>
    </article>
  );
}
