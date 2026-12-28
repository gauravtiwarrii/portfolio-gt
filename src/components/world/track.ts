/**
 * How far the page has come along the stops: 2 is "just arrived at the second
 * one", 2.5 is "about to leave it". Read from the page itself, so it holds for
 * any window and any length of text.
 */
export function measure(stops: readonly HTMLElement[]): number {
  const screen = document.documentElement.clientHeight;
  let at = 0.5;
  for (const [i, stop] of stops.entries()) {
    const { top, height } = stop.getBoundingClientRect();
    if (i > 0 && top > 0) break;
    const past = Math.max(0, -top);
    // While a stop fills the window it holds. After that the next one is on its way.
    const hold = Math.max(0, height - screen);
    const drift = hold > 1 ? Math.min(1, past / hold) : 1;
    at = i + 0.5 * drift + 0.5 * Math.min(1, Math.max(0, past - hold) / screen);
  }
  return at;
}

/** Screens a second. Faster than this, nobody is looking around. */
const RUSH = 6;

/** Keeps an eye on how fast the page is moving. Call `note` on every frame that scrolls. */
export function speedometer() {
  let y = window.scrollY;
  let at = performance.now();
  let recent = [0, 0];
  return {
    note() {
      const now = performance.now();
      recent = [recent[1]!, Math.abs(window.scrollY - y) / window.innerHeight / Math.max(0.004, (now - at) / 1000)];
      [y, at] = [window.scrollY, now];
    },
    /** One long step is a jump and already over. Several in a row are a rush. */
    rushing: () => performance.now() - at < 120 && Math.min(...recent) > RUSH,
  };
}

const claims = new Set<object>();

/** Inside a view that fills the window the header makes room. It comes back when nobody needs the room any more. */
export function makeRoom(who: object, wanted: boolean): void {
  if (wanted) claims.add(who);
  else claims.delete(who);
  document.documentElement.toggleAttribute("data-inside", claims.size > 0);
}

/** The pace of a lift: it picks up speed, holds it and slows down again. */
function ease(t: number): number {
  const ramp = 0.32;
  const top = 1 / (1 - ramp);
  if (t < ramp) return (top * t * t) / (2 * ramp);
  if (t > 1 - ramp) return 1 - (top * (1 - t) ** 2) / (2 * ramp);
  return top * (t - ramp / 2);
}

const own = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
let leave: (() => void) | null = null;

/**
 * Travels down the page at the pace of a lift instead of jumping. It only ever
 * follows a press, and the first scroll, touch or key of the visitor ends it.
 */
export function ride(to: number, seconds: number, onEnd: (arrived: boolean) => void): void {
  leave?.();
  const from = window.scrollY;
  const start = performance.now();
  let request = 0;
  const end = (arrived: boolean) => {
    cancelAnimationFrame(request);
    for (const type of own) window.removeEventListener(type, stop);
    leave = null;
    onEnd(arrived);
  };
  const stop = () => end(false);
  const step = (now: number) => {
    const t = Math.min(1, Math.max(0, (now - start) / (seconds * 1000)));
    window.scrollTo({ top: from + (to - from) * ease(t), behavior: "instant" });
    if (t < 1) request = requestAnimationFrame(step);
    else end(true);
  };
  leave = stop;
  request = requestAnimationFrame(step);
  for (const type of own) window.addEventListener(type, stop, { passive: true });
}
