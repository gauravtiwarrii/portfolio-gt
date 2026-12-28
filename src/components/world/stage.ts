import { getTheme } from "@/hooks/use-preferences";
import { experience, formatMonth, milestones } from "@/data/experience";
import { profile } from "@/data/profile";
import { PREFERENCE_EVENT, type Theme } from "@/lib/preferences";
import { inOrder, startOf } from "@/lib/timeline";
import { canRunWorld, type Power } from "./can-run";
import { type Engine, getEngine } from "./engine";
import { frames } from "./frames";
import type { LookId } from "./looks";
import type { Box } from "./poses";
import type { World } from "./world";

export interface View extends Box {
  /** Seconds since the last frame. 0 for a frame that starts afresh. */
  step: number;
  /** Where the pointer rests, -1 to 1 from the middle. It follows with a little delay. */
  lean: readonly [number, number];
}

/** One place on the page that shows the live world, and what is to be seen there. */
export interface Scene {
  looks: Record<Theme, LookId>;
  /** Sets the camera and everyone in the picture for the next frame. */
  update: (world: World, view: View) => void;
}

export interface Stage {
  stop: () => void;
}

const lettering = { name: profile.name, dates: inOrder(experience, milestones).map((row) => formatMonth(startOf(row))) };

const limits: Record<Power, { ratio: number; pixels: number; gap: number; slow: number }> = {
  // The shortest time between frames in milliseconds, and from where on it counts as slow.
  full: { ratio: 1.5, pixels: 1.8e6, gap: 10.5, slow: 21 },
  light: { ratio: 1.5, pixels: 0.72e6, gap: 14, slow: 30 },
};

/** The place that has the canvas right now. */
let holder: { leave: () => void } | null = null;

/**
 * Runs the live world inside a node that already shows the still. It waits for
 * the page to settle, fades in from the same view, rests while nobody can see
 * it, and lowers its resolution or gives up if the machine can't keep pace.
 */
export function startStage(node: HTMLElement, scene: Scene, area: HTMLElement = node): Stage {
  let engine: Engine | null = null;
  let limit = limits.full;
  let near = false;
  let settled = false;
  let starting = false;
  let over = false;
  let request = 0;
  let last = 0;
  let gaps: number[] = [];
  let calm = 0;
  const box: Box = { width: 0, height: 0, opening: 0, fold: 0, frame: frames.mid };
  const pointer = { x: 0.5, y: 0.5, on: false, lean: [0, 0] as [number, number] };
  const ring = { x: 0, y: 0, at: 0 };

  const look = () => scene.looks[getTheme()];

  const draw = (step: number) => {
    if (!engine) return;
    const { world } = engine;
    const follow = 1 - Math.exp(-step * 3.2);
    const aim = pointer.on ? [pointer.x * 2 - 1, pointer.y * 2 - 1] : [0, 0];
    pointer.lean = [0, 1].map((i) => pointer.lean[i]! + (aim[i]! - pointer.lean[i]!) * follow) as [number, number];
    world.pointer = pointer.on ? [pointer.x, pointer.y] : null;
    scene.update(world, { ...box, step, lean: pointer.lean });
    world.draw(step);
  };

  const fit = () => {
    if (!engine) return;
    box.width = node.clientWidth;
    box.height = node.clientHeight;
    box.opening = node.querySelector<HTMLElement>(".lake-fold")?.offsetHeight || box.height;
    // A sticky view starts to stick this far above the window, so the rest is what stays in it
    box.fold = box.opening + (parseFloat(getComputedStyle(node).top) || 0);
    box.frame = [frames.wide, frames.tall].find(({ media }) => matchMedia(media).matches) ?? frames.mid;
    if (!box.width || !box.height) return;
    const ratio = Math.min(devicePixelRatio, limit.ratio, Math.sqrt(limit.pixels / (box.width * box.height)));
    engine.world.resize(box.width, box.height, ratio * engine.scale);
    draw(0);
  };

  /**
   * Judge the pace by the middle of the last frames, so one hiccup doesn't count.
   * A graphics card takes a moment to wake up, so a slow start gets a second chance.
   */
  const pace = (gap: number) => {
    gaps.push(gap);
    if (gaps.length < 45 || !engine) return;
    const middle = gaps.toSorted((a, b) => a - b)[22]!;
    gaps = [];
    if (middle <= limit.slow) {
      calm++;
      if (engine.scale === 1 || engine.settled || calm < 6) return;
      engine.scale = Math.min(1, engine.scale / 0.85);
      engine.settled = engine.scale === 1;
      calm = 0;
      fit();
    } else if (engine.scale > 0.5) {
      engine.settled ||= calm > 0;
      engine.scale *= 0.85;
      calm = 0;
      fit();
    } else if (middle > 70) giveUp();
  };

  const tick = (now: number) => {
    request = requestAnimationFrame(tick);
    const gap = now - last;
    if (gap < limit.gap) return;
    last = now;
    // Under a dialog nobody sees the lake, and typing there should stay quick
    if (document.querySelector("dialog[open][data-modal]")) return;
    pace(gap);
    draw(Math.min(gap, 50) / 1000);
  };

  const rest = () => {
    cancelAnimationFrame(request);
    request = 0;
    gaps = [];
  };

  const update = () => {
    if (over) return;
    const wanted = near && !document.hidden;
    if (wanted && !engine) void begin();
    if (wanted && engine && !request) {
      last = performance.now();
      draw(0);
      request = requestAnimationFrame(tick);
    }
    if (!wanted) rest();
  };

  const leave = () => {
    rest();
    delete node.dataset.live;
    engine?.canvas.removeEventListener("gone", giveUp);
    engine?.canvas.remove();
    engine = null;
    if (holder === self) holder = null;
  };
  const self = { leave };

  const giveUp = () => {
    over = true;
    leave();
    node.dataset.still = "";
  };

  const begin = async () => {
    if (!settled || starting || over) return;
    const power = canRunWorld();
    if (!power) {
      giveUp();
      return;
    }
    starting = true;
    limit = limits[power];
    // The first start takes a second or two. A view that has no picture of its own asks for one then, see frame-css.ts
    const patience = setTimeout(() => (node.dataset.wait = ""), 250);
    const loaded = await getEngine(power, look(), lettering);
    clearTimeout(patience);
    starting = false;
    if (!loaded) giveUp();
    if (!loaded || over || !near) return;
    holder?.leave();
    holder = self;
    engine = loaded;
    loaded.canvas.addEventListener("gone", giveUp);
    try {
      node.append(loaded.canvas);
      loaded.world.setLook(look(), 0);
      fit();
    } catch (error) {
      console.warn("The live lake didn't start, so the picture stays.", error);
      giveUp();
      return;
    }
    // Let the lamps finish coming on before the water starts to move.
    await Promise.all(node.getAnimations({ subtree: true }).map((item) => item.finished.catch(() => undefined)));
    if (engine !== loaded || over) return;
    node.dataset.live = "";
    update();
  };

  const onPreference = () => {
    if (!engine) return;
    // Under a cross-fade the new time of day starts halfway and finishes on its own.
    const fading = "themeSwitching" in document.documentElement.dataset;
    engine.world.setLook(look(), request ? 2.2 : 0, fading ? 0.5 : 0);
    draw(0);
  };

  const onMove = (event: PointerEvent) => {
    if (!engine || !request) return;
    const box = node.getBoundingClientRect();
    pointer.x = (event.clientX - box.left) / box.width;
    pointer.y = (event.clientY - box.top) / box.height;
    pointer.on = event.pointerType === "mouse";
    const moved = Math.hypot(event.clientX - ring.x, event.clientY - ring.y);
    if (moved < 26 || event.timeStamp - ring.at < 90) return;
    Object.assign(ring, { x: event.clientX, y: event.clientY, at: event.timeStamp });
    engine.world.touch(pointer.x, pointer.y, Math.min(1, 0.35 + moved / 180));
  };
  const onDown = (event: PointerEvent) => {
    onMove(event);
    if (engine && request) engine.world.touch(pointer.x, pointer.y, 1.7);
  };
  const onOut = () => (pointer.on = false);

  const watcher = new IntersectionObserver(
    ([entry]) => {
      near = entry!.isIntersecting;
      update();
    },
    { rootMargin: "20% 0px" },
  );
  const sizer = new ResizeObserver(fit);
  let idle = 0;
  const settle = () => {
    const ready = () => {
      settled = true;
      update();
    };
    if ("requestIdleCallback" in window) idle = requestIdleCallback(ready, { timeout: 2000 });
    else idle = setTimeout(ready, 400) as unknown as number;
  };

  if (document.readyState === "complete") settle();
  else window.addEventListener("load", settle, { once: true });
  watcher.observe(node);
  sizer.observe(node);
  document.addEventListener("visibilitychange", update);
  window.addEventListener(PREFERENCE_EVENT, onPreference);
  area.addEventListener("pointermove", onMove, { passive: true });
  area.addEventListener("pointerdown", onDown, { passive: true });
  area.addEventListener("pointerleave", onOut);

  return {
    stop() {
      over = true;
      leave();
      delete node.dataset.still;
      delete node.dataset.wait;
      watcher.disconnect();
      sizer.disconnect();
      if ("cancelIdleCallback" in window) cancelIdleCallback(idle);
      else clearTimeout(idle);
      window.removeEventListener("load", settle);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener(PREFERENCE_EVENT, onPreference);
      area.removeEventListener("pointermove", onMove);
      area.removeEventListener("pointerdown", onDown);
      area.removeEventListener("pointerleave", onOut);
    },
  };
}
