"use client";

import { useEffect } from "react";
import { getMotion } from "@/hooks/use-preferences";

/** How far a button follows the pointer, and how far it may go in pixels. */
const FOLLOW = 0.2;
const REACH = 6;
const clamp = (value: number) => Math.min(REACH, Math.max(-REACH, value));

/** The main buttons lean towards the mouse a little, and spring back when it leaves. */
export function Handles() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let held: HTMLElement | null = null;
    let centre: readonly [number, number] = [0, 0];

    const release = () => {
      held?.style.removeProperty("translate");
      held?.removeAttribute("data-held");
      held = null;
    };
    const onMove = (event: PointerEvent) => {
      const button = (event.target as Element).closest?.<HTMLElement>(".btn-solid, .btn-lg") ?? null;
      if (button !== held) {
        release();
        if (!button || event.pointerType !== "mouse" || getMotion() !== "full") return;
        held = button;
        const box = button.getBoundingClientRect();
        centre = [box.left + box.width / 2, box.top + box.height / 2];
        button.dataset.held = "";
      }
      if (!held) return;
      const [x, y] = [clamp((event.clientX - centre[0]) * FOLLOW), clamp((event.clientY - centre[1]) * FOLLOW)];
      held.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`;
    };

    // A frame later: Firefox has a warning for pages that move something in a scroll event
    const onScroll = () => {
      if (held) requestAnimationFrame(release);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      release();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", release);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);
  return null;
}
