"use client";

import { useEffect, useRef, useState } from "react";
import { type FloorId, floors } from "@/components/world/frames";
import { frameCss } from "@/components/world/frame-css";
import { voyageScene } from "@/components/world/scenes";
import { startStage } from "@/components/world/stage";
import { makeRoom, measure, ride, speedometer } from "@/components/world/track";
import { getMotion, useMotionPreference } from "@/hooks/use-preferences";
import { Lift, moveLift } from "./Lift";

/** The lamps come on once per visit, not every time someone returns to the page. */
let lampsAreOn = false;

const floorIds: readonly FloorId[] = ["gold", "silver", "bronze"];
const isFloor = (id: string | undefined): id is FloorId => id !== undefined && id in floors;

/**
 * The house and the way through it. `children` are the words: the opening and
 * the stops, plain HTML from the server that reads the same without any of this.
 * With motion on, one view of the lake stays put behind them and the camera
 * moves as they scroll by. Without it, every stop has its own picture.
 */
export function Voyage({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const focused = useRef<FloorId | null>(null);
  const [focus, setFocus] = useState<FloorId | null>(null);
  const motion = useMotionPreference();

  useEffect(() => {
    focused.current = focus;
  }, [focus]);

  useEffect(
    () => () => {
      if (lampsAreOn) document.documentElement.dataset.lamps = "";
    },
    [],
  );

  useEffect(() => {
    const [house, lake] = [root.current, view.current];
    if (motion !== "full" || !house || !lake) return;
    const stops = [...house.querySelectorAll<HTMLElement>("[data-stop]")];
    // The first view is as tall as the opening text. It scrolls with it, and stays put once the text has gone by.
    const opening = stops[0]!;
    const fit = () => house.style.setProperty("--opening", `${opening.offsetHeight}px`);
    const sizer = new ResizeObserver(fit);
    fit();
    sizer.observe(opening);
    house.dataset.open = "";
    const speed = speedometer();
    const scene = voyageScene({
      read: () => measure(stops),
      rushing: speed.rushing,
      focus: () => focused.current,
      onLeap: (leaping) => house.toggleAttribute("data-leaping", leaping),
    });
    const stage = startStage(lake, scene, house);

    let request = 0;
    let before = window.scrollY;
    const read = () => {
      request = 0;
      speed.note();
      const at = measure(stops);
      // A label is there while its floor is. It fades before the lift moves on.
      for (const [i, stop] of stops.entries()) stop.toggleAttribute("data-away", i > 0 && (at < i - 0.12 || at > i + 0.56));
      lake.toggleAttribute("data-moving", at > 0.52);
      moveLift(house, at);
      // The header makes room on the way in and comes back when you turn around
      const down = window.scrollY > before + 2;
      const up = window.scrollY < before - 2;
      const inside = at > 0.9 && at < 5.3 && house.getBoundingClientRect().bottom > window.innerHeight;
      if (!inside || up) makeRoom(house, false);
      else if (down && !("leaping" in house.dataset)) makeRoom(house, true);
      if (down || up) before = window.scrollY;
    };
    const onScroll = () => {
      request ||= requestAnimationFrame(read);
    };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      stage.stop();
      sizer.disconnect();
      delete house.dataset.open;
      delete house.dataset.leaping;
      delete house.dataset.riding;
      cancelAnimationFrame(request);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      makeRoom(house, false);
      for (const stop of stops) stop.removeAttribute("data-away");
    };
  }, [motion]);

  const travel = (id: string) => {
    const [house, target] = [root.current, document.getElementById(id)];
    if (!house || !target || !house.contains(target)) return false;
    const stops = [...house.querySelectorAll<HTMLElement>("[data-stop]")];
    const legs = Math.abs(stops.indexOf(target) - measure(stops));
    history.pushState(null, "", `#${id}`);
    house.dataset.riding = "";
    ride(target.getBoundingClientRect().top + window.scrollY, Math.min(4.2, 0.9 + legs * 0.95), (arrived) => {
      delete house.dataset.riding;
      if (!arrived) return;
      // Scrolling away from a section takes its name out of the address, see ReturnToPlace
      if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
      target.querySelector<HTMLElement>("h1, h3")?.focus({ preventScroll: true });
    });
    return true;
  };

  const floorOf = (event: React.SyntheticEvent) => (event.target as Element).closest<HTMLElement>("[data-floor]")?.dataset.floor;

  return (
    <div
      ref={root}
      className="voyage"
      onClick={(event) => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (getMotion() !== "full") return;
        const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
        const id = link ? link.hash.slice(1) : floorOf(event);
        if (id && travel(id)) event.preventDefault();
      }}
      onPointerOver={(event) => {
        if (event.pointerType !== "mouse") return;
        const id = floorOf(event);
        setFocus(isFloor(id) ? id : null);
      }}
      onPointerLeave={() => setFocus(null)}
      onFocus={(event) => {
        const id = floorOf(event);
        setFocus(isFloor(id) ? id : null);
      }}
      onBlur={() => setFocus(null)}
    >
      <div ref={view} className="lake" data-view="near" data-focus={focus ?? undefined} aria-hidden="true">
        <style href="lake-frames" precedence="default">
          {frameCss}
        </style>
        <div className="lake-fold">
          <div className="lake-sheet">
            <div className="lake-still" />
            <div className="lake-lamps" onAnimationEnd={() => (lampsAreOn = true)} />
            <div className="lake-veil" data-floor={focus ?? undefined} />
          </div>
          {/* A second way to do what the floor key does, for people who point at the house itself. */}
          <div className="lake-sheet lake-floors">
            {floorIds.map((id) => (
              <span key={id} data-floor={id} />
            ))}
          </div>
        </div>
      </div>
      {children}
      <Lift />
    </div>
  );
}
