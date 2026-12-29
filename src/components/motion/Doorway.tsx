"use client";

import { useEffect } from "react";

const sides = ["top", "right", "bottom", "left"] as const;

/**
 * Remembers where a link was pressed, so the next page can open from there like
 * a door, see "Route changes" in motion.css. Without a press, for example from the
 * command palette, the page opens from the middle of the window.
 */
export function Doorway() {
  useEffect(() => {
    const { style, dataset } = document.documentElement;
    let pressed: HTMLElement | null = null;
    const forget = () => {
      for (const side of sides) style.removeProperty(`--door-${side}`);
      delete dataset.doorway;
      pressed?.removeAttribute("data-pressed");
      pressed = null;
    };
    let timer = 0;
    const onClick = (event: MouseEvent) => {
      window.clearTimeout(timer);
      forget();
      const link = (event.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.origin !== location.origin || link.pathname === location.pathname) return;
      // A page that starts further down has no edge to open from
      if (link.hash) dataset.doorway = "none";
      // The browser forgets what is hovered when it takes its picture of the old page
      pressed = link;
      link.dataset.pressed = "";
      const box = (link.closest<HTMLElement>(".next-project") ?? link).getBoundingClientRect();
      style.setProperty("--door-top", `${Math.max(0, box.top)}px`);
      style.setProperty("--door-right", `${box.right}px`);
      style.setProperty("--door-bottom", `${Math.min(window.innerHeight, box.bottom)}px`);
      style.setProperty("--door-left", `${Math.max(0, box.left)}px`);
      timer = window.setTimeout(forget, 4000);
    };
    // Before the router hears about it
    document.addEventListener("click", onClick, true);
    return () => {
      window.clearTimeout(timer);
      forget();
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}
