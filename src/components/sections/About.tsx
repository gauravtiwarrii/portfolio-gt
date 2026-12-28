import Link from "next/link";
import { Suspense } from "react";
import { Bio } from "@/components/about/Bio";
import { Portrait } from "@/components/about/Portrait";
import { Lines } from "@/components/motion/Lines";
import { ResumeMenu } from "@/components/ui/ResumeMenu";
import { bio, education, principles, profile } from "@/data/profile";
import { formatDay } from "@/lib/format";
import { getLastPush } from "@/lib/github";

/** Straight from GitHub. When it can't be reached, the line is left out. */
async function LastPush() {
  const at = await getLastPush(profile.currently.repo);
  return at ? (
    <span>
      Last public push <time dateTime={at}>{formatDay(at)}</time>
    </span>
  ) : null;
}

export function About({ as: Tag = "h2" }: { as?: "h1" | "h2" }) {
  return (
    <section id="about" className={Tag === "h1" ? "page-top pb-[var(--section)]" : "section"} aria-label="About">
      <div className="shell">
        <Bio
          paragraphs={bio}
          title={
            <Tag className="text-display">
              <Lines>Curiosity turned into engineering.</Lines>
            </Tag>
          }
          portrait={<Portrait first={Tag === "h1"} sizes="(min-width: 64rem) 27rem, (min-width: 40rem) 17rem, 92vw" />}
          actions={
            <>
              <ResumeMenu size="md" />
              <a href={profile.links.github} className="go">
                GitHub
              </a>
              <a href={profile.links.linkedin} className="go">
                LinkedIn
              </a>
              <a href={`mailto:${profile.email}`} className="go">
                Email
              </a>
            </>
          }
        />

        <dl className="facts">
          <div>
            <dt>Education</dt>
            <dd>
              {education.degree}, {education.specialization}
              <span>
                {education.institution}, {education.start} to {education.end}
              </span>
            </dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>
              {profile.location.current}
              <span>Hometown: {profile.location.hometown}</span>
            </dd>
          </div>
          <div>
            <dt>Currently building</dt>
            <dd>
              <Link href={profile.currently.href} className="link">
                {profile.currently.label}
              </Link>
              , {profile.currently.description}
              <Suspense fallback={null}>
                <LastPush />
              </Suspense>
            </dd>
          </div>
          <div>
            <dt>Interested in</dt>
            <dd>
              {profile.interests.slice(0, 3).join(", ")}
              <span>{profile.interests.slice(3).join(", ")}</span>
            </dd>
          </div>
        </dl>

        {/* The home page has said enough by here. This part is for people who came to read about me. */}
        {Tag === "h1" ? (
          <div className="principles">
            <h2 className="text-title">How I like to work</h2>
            <ul>
              {principles.map((principle) => (
                <li key={principle.title}>
                  <h3 className="text-heading">{principle.title}</h3>
                  <p className="text-fg-2">{principle.body}</p>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
  );
}
