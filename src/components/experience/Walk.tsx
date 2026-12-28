"use client";

import { useEffect, useRef } from "react";
import { walkScene } from "@/components/world/scenes";
import { startStage } from "@/components/world/stage";
import { makeRoom, ride } from "@/components/world/track";
import { HOLD, Walker } from "@/components/world/walk";
import { useMotionPreference } from "@/hooks/use-preferences";

/**
 * The résumé as a walk along the jetty. `children` are plain HTML from the
 * server: the heading, the signs, the row of lamps, and the same history as a
 * list. CSS shows the list, and the walk only where motion is welcome. This part
 * follows the scroll: it moves the figure, the camera and the signs, and it
 * takes the arrow keys and a press on a lamp to their stop.
 */
export function Walk({ count, children }: { count: number; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const go = useRef<(stop: number, instant?: boolean) => void>(() => {});
  const motion = useMotionPreference();

  useEffect(() => {
    const [way, view, lake] = [".walk", ".walk-view", ".walk-view > .lake"].map((part) => root.current?.querySelector<HTMLElement>(part));
    if (motion !== "full" || !way || !view || !lake) return;
    const signs = [...view.querySelectorAll<HTMLElement>(".sign")];
    const lamps = [...view.querySelectorAll<HTMLElement>("[data-go]")];
    const rail = view.querySelector<HTMLElement>(".walk-rail > i");
    const walker = new Walker(count);
    const last = count + 1;

    /** How long the walk is on the page. 0 while the list stands in for it. */
    const length = () => (view.offsetHeight ? way.offsetHeight - view.offsetHeight : 0);
    /** How far the page has come: 2 is "just arrived at stop 2". */
    const read = () => (length() > 0 ? Math.max(0, Math.min(1, -way.getBoundingClientRect().top / length())) * last : 0);

    let spots: [number, number][] = [];
    const sizer = new ResizeObserver(() => {
      spots = signs.map((sign) => [sign.offsetLeft, sign.offsetTop]);
      onScroll();
    });
    sizer.observe(view);

    /** The sign someone reached with the keyboard. It can be read at once, while the figure is still on the way there. */
    let held = -1;
    let placed = false;
    const layBack = () => {
      if (placed) for (const { style } of signs) style.transform = style.opacity = "";
      placed = false;
    };
    const scene = walkScene(walker, read, (pose, size) => {
      placed = true;
      if (held >= 0 && Math.abs(walker.at - read()) < 0.04) held = -1;
      for (const [i, { style }] of signs.entries()) {
        if (held >= 0) {
          style.opacity = i === held ? "1" : "0";
          style.transform = "none";
          continue;
        }
        // The last sign isn't on the way. It waits until the figure has reached the house
        const to = i < count && spots[i] ? walker.sign(i + 1, spots[i], pose, size) : null;
        const shown = i < count ? (to?.shown ?? 0) : Math.max(0, Math.min(1, (walker.at - last + 0.24) / 0.2));
        style.opacity = shown < 0.01 ? "0" : shown > 0.99 ? "1" : shown.toFixed(3);
        if (!to || shown < 0.01) continue;
        // Standing still it is exactly where the page put it, so its text is as sharp as any other
        const settled = Math.abs(to.x) < 0.4 && Math.abs(to.y) < 0.4 && Math.abs(to.scale - 1) < 0.002;
        style.transform = settled ? "none" : `translate(${to.x.toFixed(2)}px, ${to.y.toFixed(2)}px) scale(${to.scale.toFixed(4)})`;
      }
    });
    const stage = startStage(lake, scene, view);

    let aim: number | null = null;
    go.current = (stop, instant) => {
      const to = Math.max(0, Math.min(last, stop));
      // A little way in, so the next small scroll doesn't leave the stop again
      const place = to > 0 && to < last ? to + HOLD / 2 : to;
      const top = Math.round(way.getBoundingClientRect().top + window.scrollY + (place / last) * length());
      held = instant ? to - 1 : -1;
      if (instant) window.scrollTo({ top, behavior: "instant" });
      else {
        const seconds = Math.min(4.5, 0.55 + Math.abs(place - read()) * 0.7);
        ride(top, seconds, () => (aim = null));
        aim = to;
      }
    };

    let request = 0;
    let before = window.scrollY;
    let here = -1;
    const update = () => {
      request = 0;
      const at = read();
      if (!("live" in lake.dataset)) layBack();
      rail?.style.setProperty("--way", (at / last).toFixed(4));
      const now = Math.min(last, Math.floor(at + 0.3));
      if (now !== here) {
        here = now;
        for (const [i, sign] of signs.entries()) sign.toggleAttribute("data-here", i + 1 === here);
        for (const lamp of lamps) {
          const stop = Number(lamp.dataset.go);
          lamp.toggleAttribute("data-lit", stop <= here);
          if (stop === here) lamp.setAttribute("aria-current", "step");
          else lamp.removeAttribute("aria-current");
        }
      }
      const { top, bottom } = way.getBoundingClientRect();
      const [down, up] = [window.scrollY > before + 2, window.scrollY < before - 2];
      if (up || !length() || top > -window.innerHeight * 0.3 || bottom < window.innerHeight) makeRoom(view, false);
      else if (down) makeRoom(view, true);
      if (down || up) before = window.scrollY;
    };
    const onScroll = () => {
      request ||= requestAnimationFrame(update);
    };

    const onKey = (event: KeyboardEvent) => {
      const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
      if (!by || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if ((event.target as Element).closest?.("input, textarea, select, [contenteditable], dialog, [role='menu'], [role='tablist']")) return;
      const { top, bottom } = way.getBoundingClientRect();
      if (!length() || top > 1 || bottom < view.offsetHeight - 1) return;
      event.preventDefault();
      const at = read();
      go.current((aim ?? (by > 0 ? Math.floor(at + 0.02) : Math.ceil(at - HOLD))) + by);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("keydown", onKey);
    return () => {
      stage.stop();
      sizer.disconnect();
      layBack();
      makeRoom(view, false);
      cancelAnimationFrame(request);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKey);
      go.current = () => {};
    };
  }, [motion, count]);

  /** Swaps the walk for the list, or back. The heading stays where it is, and the section changes below it. */
  const show = (view: string) => {
    const swap = () => {
      const title = root.current?.querySelector("h2");
      const before = title?.getBoundingClientRect().top ?? 0;
      document.documentElement.toggleAttribute("data-list", view === "list");
      window.scrollBy({ top: (title?.getBoundingClientRect().top ?? 0) - before, behavior: "instant" });
      root.current?.querySelector<HTMLElement>(`[data-show="${view === "list" ? "walk" : "list"}"]`)?.focus({ preventScroll: true });
    };
    if (document.startViewTransition) document.startViewTransition(swap);
    else swap();
  };

  return (
    <div
      ref={root}
      onClick={(event) => {
        const button = (event.target as Element).closest<HTMLElement>("[data-go], [data-show]");
        if (button?.dataset.go) go.current(Number(button.dataset.go));
        if (button?.dataset.show) show(button.dataset.show);
      }}
      onFocus={(event) => {
        // Tabbing to a link on a sign further along takes the page to that sign
        const sign = (event.target as Element).closest<HTMLElement>(".sign");
        if (sign && !("here" in sign.dataset)) go.current(Number(sign.dataset.stop), true);
      }}
    >
      {children}
    </div>
  );
}
