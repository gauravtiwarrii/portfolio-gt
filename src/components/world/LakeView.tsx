"use client";

import { useEffect, useRef } from "react";
import { useMotionPreference } from "@/hooks/use-preferences";
import { frameCss } from "./frame-css";
import { nightWatch, shoreScene } from "./scenes";
import { startStage } from "./stage";

const scenes = { near: nightWatch, far: shoreScene };

interface LakeViewProps {
  /** "near" is the opening view with only Bronze lit. "far" is the house from the other shore. */
  view: keyof typeof scenes;
  /** What the picture shows, for people who can't see it. */
  label: string;
}

/** The house as a picture behind a section. The still needs no JavaScript, the live water fades in over it. */
export function LakeView({ view, label }: LakeViewProps) {
  const root = useRef<HTMLDivElement>(null);
  const motion = useMotionPreference();

  useEffect(() => {
    if (motion !== "full" || !root.current) return;
    const stage = startStage(root.current, scenes[view]);
    return () => stage.stop();
  }, [motion, view]);

  return (
    <div ref={root} className="lake" data-view={view} data-focus={view === "near" ? "bronze" : undefined}>
      <style href="lake-frames" precedence="default">
        {frameCss}
      </style>
      <div className="lake-fold">
        <div className="lake-sheet" role="img" aria-label={label}>
          <div className="lake-still" />
          {view === "near" ? <div className="lake-veil" data-floor="bronze" /> : null}
        </div>
      </div>
    </div>
  );
}
