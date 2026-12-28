"use client";

import { useEffect, useState } from "react";
import { useMotionPreference } from "@/hooks/use-preferences";

/** A photo of 66 bytes. What is on it doesn't matter, as long as browsers treat it as one. */
const photo = "data:image/webp;base64,UklGRjoAAABXRUJQVlA4IC4AAAAwAwCdASowADAAPzmcxFqvK6ekJygB4CcJaQAAA4k1qaVAAPmAUY5EcI4RdYAA";

/**
 * The first time a browser meets a new kind of surface, it stops to build a program
 * for the graphics card, for up to half a second on a slow laptop. That used to
 * swallow the first page change whole. So the kinds that take longest are painted
 * once, too faint to see, in a moment when nothing moves.
 */
export function Swatches() {
  const motion = useMotionPreference();
  const [paint, setPaint] = useState<"mixed" | "wet" | "dry">("mixed");

  useEffect(() => {
    if (motion !== "full" || paint === "dry") return;
    if (paint === "wet") {
      const timer = window.setTimeout(() => setPaint("dry"), 1500);
      return () => window.clearTimeout(timer);
    }
    const start = () => setPaint("wet");
    // The home page opens with its lamps coming on, and then the water starts to move
    let timer = window.setTimeout(start, document.querySelector(".voyage") ? 3800 : 500);
    const later = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(start, 700);
    };
    window.addEventListener("scroll", later, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", later);
    };
  }, [motion, paint]);

  if (motion !== "full" || paint !== "wet") return null;
  // eslint-disable-next-line @next/next/no-img-element -- it's already smaller than the address of a better one
  const print = <img src={photo} alt="" />;
  return (
    <div className="swatches" aria-hidden="true">
      <i />
      <b />
      <b />
      {print}
      <span>{print}</span>
    </div>
  );
}
