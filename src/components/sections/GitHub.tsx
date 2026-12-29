import { ArrowUpRight, Star } from "lucide-react";
import { SectionHead } from "@/components/ui/SectionHead";
import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { cn } from "@/lib/cn";
import { formatDay, plural } from "@/lib/format";
import { type ContributionCalendar, getGitHubOverview } from "@/lib/github";

function Calendar({ calendar }: { calendar: ContributionCalendar }) {
  return (
    <figure className="mt-14">
      <figcaption className="mb-4 text-fg-2">{plural(calendar.total, "contribution")} in the last year</figcaption>
      <div className="calendar" aria-hidden="true">
        {calendar.weeks.map((week) => (
          <div key={week[0]?.date}>
            {week.map((day) => (
              <span key={day.date} data-level={day.level} title={`${plural(day.count, "contribution")} on ${formatDay(day.date)}`} />
            ))}
          </div>
        ))}
      </div>
    </figure>
  );
}

/** Most of my repositories have no description on GitHub, so the site's own line fills in. */
const taglines = new Map(
  projects.flatMap((project) =>
    project.links.source ? [[project.links.source.toLowerCase(), project.tagline] as const] : [],
  ),
);

/** Nobody waits for this: the page is made ahead of time, and made again in the background every hour. */
export async function GitHub() {
  const data = await getGitHubOverview();

  if (!data.available) {
    return (
      <section className="section" aria-label="GitHub activity">
        <div className="shell">
          <SectionHead
            title="On GitHub"
            action={
              <a href={profile.links.github} className="btn btn-line">
                Open GitHub <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            }
          >
            {data.reason === "rate-limited"
              ? "GitHub has reached its request limit for this hour, so live numbers are paused. The repositories are all still there."
              : "GitHub isn't answering right now, so live numbers are paused. The repositories are all still there."}
          </SectionHead>
        </div>
      </section>
    );
  }

  const repos = data.repos.slice(0, 5);
  const languages = data.languages.slice(0, 6);
  const most = Math.max(1, ...languages.map((language) => language.count));

  return (
    <section className="section" aria-label="GitHub activity">
      <div className="shell">
        <SectionHead
          title={
            <>
              {plural(data.publicRepos, "public repository", "public repositories")} since{" "}
              {new Date(data.since).getUTCFullYear()}
            </>
          }
          action={
            <a href={data.url} className="btn btn-line">
              Open GitHub <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          }
        >
          {[
            data.stars ? plural(data.stars, "star") : null,
            data.followers ? plural(data.followers, "follower") : null,
          ]
            .filter(Boolean)
            .join(", ")}
          {data.stars || data.followers ? ". " : ""}
          Read from GitHub&apos;s API and refreshed every hour.
        </SectionHead>

        {data.calendar ? <Calendar calendar={data.calendar} /> : null}

        <div className="mt-12 grid gap-x-14 gap-y-12 lg:mt-14 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h3 className="text-heading">Recently updated</h3>
            <ul className="mt-5">
              {repos.map((repo, index) => (
                <li key={repo.name} className={cn("border-t border-line py-4", index > 2 && "max-sm:hidden")}>
                  <a href={repo.url} className="group block">
                    <span className="flex items-baseline justify-between gap-4">
                      <span className="font-medium transition-colors group-hover:text-accent">{repo.name}</span>
                      <time dateTime={repo.pushedAt} className="flex-none text-small text-fg-3">
                        {formatDay(repo.pushedAt)}
                      </time>
                    </span>
                    <span className="mt-1 line-clamp-2 text-[0.9375rem] text-fg-2 empty:hidden">
                      {taglines.get(repo.url.toLowerCase()) ?? repo.description}
                    </span>
                    <span className="mt-1.5 flex items-center gap-4 text-small text-fg-3">
                      {repo.language}
                      {repo.stars ? (
                        <span className="inline-flex items-center gap-1">
                          <Star size={13} aria-hidden="true" /> {repo.stars}
                          <span className="sr-only"> stars</span>
                        </span>
                      ) : null}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-heading">Main language</h3>
            <p className="mt-1 text-small text-fg-3">Repositories, by the language GitHub lists first</p>
            <ul className="mt-5 grid gap-3.5">
              {languages.map((language) => (
                <li key={language.name}>
                  <span className="flex justify-between gap-3 text-[0.9375rem]">
                    <span>{language.name}</span>
                    <span className="text-fg-3 tnum">{language.count}</span>
                  </span>
                  <span className="meter" aria-hidden="true" style={{ "--share": language.count / most } as React.CSSProperties} />
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-heading">Lately</h3>
            {data.activity.length ? (
              <ol className="mt-5 grid gap-4">
                {data.activity.slice(0, 5).map((item, index) => (
                  <li key={item.id} className={cn("text-[0.9375rem]", index > 2 && "max-sm:hidden")}>
                    <span className="flex items-baseline justify-between gap-4">
                      <a href={item.url} className="link">
                        {item.repo}
                      </a>
                      <time dateTime={item.at} className="flex-none text-small text-fg-3">
                        {formatDay(item.at)}
                      </time>
                    </span>
                    <span className="mt-1 block text-fg-2">{item.text}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-5 text-[0.9375rem] text-fg-2">No public activity in GitHub&apos;s recent feed.</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
