"use client";

import { useEffect, useRef } from "react";
import { useMotionPreference } from "@/hooks/use-preferences";

/** Narrowest and widest cut of the typeface. */
const NARROW = 75;
const WIDE = 125;
/** How far the pull of the pointer reaches, as a share of the word. */
const REACH = 0.13;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/**
 * The name across the whole width of the page. Letters near the pointer get
 * wider and push the others together, so both ends stay where they are. Without
 * a pointer, a wave runs through it once as the page scrolls to its end.
 */
export function SignName({ children: name }: { children: string }) {
  const root = useRef<HTMLParagraphElement>(null);
  const motion = useMotionPreference();

  useEffect(() => {
    const sign = root.current;
    if (motion !== "full" || !sign) return;
    const letters = [...sign.querySelectorAll<HTMLElement>("[data-letter]")];
    let narrow: number[] = [];
    let wide: number[] = [];
    let width = 0;
    let left = 0;

    /** How much room every letter takes in both cuts, once per size of the window. */
    const measure = () => {
      const read = (stretch: number) => {
        // The letters inherit it
        sign.style.fontStretch = `${stretch}%`;
        return letters.map((letter) => letter.getBoundingClientRect().width);
      };
      for (const letter of letters) letter.style.fontStretch = "";
      narrow = read(NARROW);
      wide = read(WIDE);
      sign.style.fontStretch = "";
      const box = sign.getBoundingClientRect();
      left = box.left;
      width = [...sign.children].reduce((rest, child) => rest - (letters.includes(child as HTMLElement) ? 0 : child.getBoundingClientRect().width), box.width);
      apply();
    };

    let at = -1;
    let pull = 0;
    let [wantedAt, wantedPull] = [-1, 0];
    /** Shares the width out: a hill of wide letters around the pointer, and whatever is left for the rest. */
    const apply = () => {
      let x = 0;
      const total = narrow.reduce((sum, w, i) => sum + (w + wide[i]!) / 2, 0);
      const hill = narrow.map((w, i) => {
        const middle = (x + (w + wide[i]!) / 4) / total;
        x += (w + wide[i]!) / 2;
        return pull * Math.exp(-(((middle - at) / REACH) ** 2));
      });
      let [low, high] = [-1, 1];
      for (let step = 0; step < 18; step++) {
        const base = (low + high) / 2;
        const sum = narrow.reduce((all, w, i) => all + w + (wide[i]! - w) * clamp(base + hill[i]!), 0);
        if (sum > width) high = base;
        else low = base;
      }
      letters.forEach((letter, i) => {
        letter.style.fontStretch = `${(NARROW + (WIDE - NARROW) * clamp(low + hill[i]!)).toFixed(1)}%`;
      });
    };

    let request = 0;
    let last = 0;
    const tick = (now: number) => {
      const step = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ease = 1 - Math.exp(-step * 9);
      if (at < 0) at = wantedAt;
      at += (wantedAt - at) * ease;
      pull += (wantedPull - pull) * ease;
      const still = Math.abs(wantedAt - at) < 0.001 && Math.abs(wantedPull - pull) < 0.002;
      if (still) [at, pull] = [wantedAt, wantedPull];
      apply();
      request = still ? 0 : requestAnimationFrame(tick);
    };
    const go = (to: number, strength: number) => {
      [wantedAt, wantedPull] = [strength ? to : wantedAt, strength];
      if (request) return;
      last = performance.now();
      request = requestAnimationFrame(tick);
    };

    let pointed = false;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      pointed = true;
      go((event.clientX - left) / width, 0.95);
    };
    const onLeave = () => {
      pointed = false;
      go(0, 0);
    };
    const onScroll = () => {
      if (pointed) return;
      const box = sign.getBoundingClientRect();
      if (box.top > window.innerHeight || box.bottom < 0) return;
      // From the first sight of the sign until the page can't scroll any further
      const left = document.documentElement.scrollHeight - window.innerHeight - window.scrollY;
      const seen = window.innerHeight - box.top;
      const way = clamp(seen / Math.max(1, seen + left));
      go(way * 1.3 - 0.15, 0.85 * Math.sin(Math.PI * way));
    };

    const sizer = new ResizeObserver(measure);
    sizer.observe(sign);
    sign.addEventListener("pointermove", onMove);
    sign.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      sizer.disconnect();
      cancelAnimationFrame(request);
      sign.removeEventListener("pointermove", onMove);
      sign.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      for (const letter of letters) letter.style.fontStretch = "";
    };
  }, [motion]);

  return (
    <p ref={root} className="sign-name" aria-hidden="true">
      {[...name].map((letter, index) => (
        <span key={index} data-letter={letter === " " ? undefined : ""}>
          {letter === " " ? "\u00a0" : letter}
        </span>
      ))}
    </p>
  );
}
