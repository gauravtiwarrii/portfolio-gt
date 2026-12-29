import { ViewTransition } from "react";

/** The empty strip every letter has on its left, in em. On type this large it would look like an indent. */
const strip = (letter: string) => (/[BDEFHIKLMNPRU]/.test(letter) ? 0.07 : /[CGOQ]/.test(letter) ? 0.04 : 0.02);

/**
 * Sets a project's name like the sign on a building, with its first stroke right
 * above the edge of the text. Names of several words get a smaller one, so they
 * stay on two lines or so.
 */
export const sign = (name: string) => ({
  className: name.length > 16 ? "text-sign-long" : "text-sign",
  style: { marginLeft: `${-strip(name.charAt(0))}em` },
});

/** The project's name glides from wherever you clicked it to its case study. */
export function ProjectName({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <ViewTransition name={`project-${slug}`} share="morph" default="none">
      {/* inline-flex, so a name on two lines still lines up by its first. */}
      <span className="inline-flex">{children}</span>
    </ViewTransition>
  );
}
