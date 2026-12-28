"use client";

import Link from "next/link";
import { useId, useState } from "react";
import type { BioSegment } from "@/data/profile";

type Claim = Exclude<BioSegment, string>;

interface BioProps {
  paragraphs: readonly (readonly BioSegment[])[];
  title: React.ReactNode;
  portrait: React.ReactNode;
  actions: React.ReactNode;
}

/** The bio. Marked phrases put their evidence under the portrait. */
export function Bio({ paragraphs, title, portrait, actions }: BioProps) {
  const id = useId();
  const claims = paragraphs.flat().filter((segment): segment is Claim => typeof segment !== "string");
  const [open, setOpen] = useState(claims[0]?.text ?? "");
  const note = claims.find((claim) => claim.text === open);

  return (
    <div className="about-grid">
      <div className="about-words">
        <div className="about-title">{title}</div>
        <div className="bio">
          {paragraphs.map((segments, index) => (
            <p key={index}>
              {segments.map((segment) =>
                typeof segment === "string" ? (
                  segment
                ) : (
                  <button
                    key={segment.text}
                    type="button"
                    className="claim"
                    aria-expanded={segment.text === open}
                    aria-controls={id}
                    onClick={() => setOpen(segment.text)}
                  >
                    {segment.text}
                  </button>
                ),
              )}
            </p>
          ))}
        </div>
        <div className="about-actions">{actions}</div>
      </div>
      <div className="about-side">
        <div className="about-portrait">{portrait}</div>
        {note ? (
          <aside id={id} className="bio-note" aria-live="polite">
            <p>{note.proof}</p>
            <Link href={`/projects/${note.project}`} className="go">
              Read the case study
            </Link>
          </aside>
        ) : null}
      </div>
    </div>
  );
}
