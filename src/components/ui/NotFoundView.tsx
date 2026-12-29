import Link from "next/link";
import { LakeView } from "@/components/world/LakeView";
import { PaletteSearch } from "./PaletteSearch";

/** The house from the home page, with nobody past the ground floor. */
export function NotFoundView() {
  return (
    <section className="hero" aria-label="Page not found">
      <div className="hero-body">
        <div className="hero-copy">
          <h1 className="hero-title text-hero">This page was rejected at Bronze.</h1>
          <p className="hero-lead text-lead">
            The address doesn&apos;t match anything here. It may have moved, or the link may have a typo.
          </p>
          <div className="hero-actions">
            <Link href="/" className="btn btn-solid btn-lg">
              Back to the start
            </Link>
            <Link href="/projects" className="btn btn-line btn-lg">
              See all projects
            </Link>
            <PaletteSearch />
          </div>
        </div>
      </div>
      <LakeView view="near" label="The glass house by the lake. Only its ground floor is lit." />
    </section>
  );
}
