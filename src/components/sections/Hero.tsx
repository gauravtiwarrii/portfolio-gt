import Link from "next/link";
import { ResumeMenu } from "@/components/ui/ResumeMenu";
import { profile } from "@/data/profile";

const floors = [
  { id: "bronze", name: "Bronze", body: "Raw data, as it arrived" },
  { id: "silver", name: "Silver", body: "Cleaned and checked" },
  { id: "gold", name: "Gold", body: "Shaped for people and AI" },
];

/** The opening view: what I have to say above the house, and a key to its floors on the water. */
export function Hero() {
  return (
    <section id="top" aria-label="Introduction" className="hero" data-stop="shore">
      <div className="hero-body">
        <div className="hero-copy">
          <h1 className="hero-title text-hero" tabIndex={-1}>
            <span>Hi, I&apos;m {profile.firstName}. </span>
            {profile.headline}
          </h1>
          <p className="hero-lead text-lead">{profile.summary}</p>
          <div className="hero-actions">
            <Link href="/#work" className="btn btn-solid btn-lg">
              Explore My Work
            </Link>
            <ResumeMenu />
          </div>
          <p className="hero-status">
            {profile.availability.open ? (
              <span className="flex items-center gap-2.5">
                <span className="status-dot" data-live aria-hidden="true" />
                {profile.availability.label}
              </span>
            ) : null}
            <Link href="/hire" className="go">
              <span>
                <span className="max-sm:sr-only">Read the </span>60-second summary
              </span>
            </Link>
          </p>
        </div>
        <div className="floor-key">
          <p>
            A data lakehouse, taken literally: a glass house on a lake, with a floor for every step. Go inside, or pick a floor.
          </p>
          <ul>
            {floors.map(({ id, name, body }) => (
              <li key={id}>
                <a href={`#${id}`} data-floor={id} data-metal={id}>
                  <strong>{name}</strong> <span>{body}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
