import type { Pose, World } from "./world";
import { type FloorId, frames } from "./frames";
import type { Person } from "./people";
import { framed, journey, opening } from "./poses";
import type { Scene, View } from "./stage";
import type { Walker } from "./walk";

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

/** Steps aside a little as the pointer moves, and keeps looking at the same thing. */
function lean(pose: Pose, [x, y]: View["lean"], reach: number, distance: number): Pose {
  const [aside, up] = [x * reach, -y * reach * 0.45];
  const [ex, ey, ez] = pose.eye;
  return {
    ...pose,
    eye: [ex + Math.cos(pose.yaw) * aside, ey + up, ez + Math.sin(pose.yaw) * aside],
    yaw: pose.yaw - aside / distance,
    pitch: pose.pitch - up / distance,
  };
}

const people: readonly Pick<Person, "at" | "turn">[] = [
  { at: [-17.6, 0.95, 7.3], turn: -0.5 },
  { at: [8.4, 4.94, 0.9], turn: 0.35 },
  { at: [3.4, 8.52, -1.6], turn: 0.6 },
];

/** Whoever is in the house, seen from the lake. Inside, the visitor has the rooms to themself. */
function crowd([x, y, z]: Pose["eye"]): Person[] {
  return people.map(({ at, turn }, i) => {
    const away = Math.hypot(at[0] - x, at[1] - y, at[2] - z);
    return { at, turn, stride: 0, pace: 0, shown: i ? clamp((away - 13) / 9, 0, 1) : 1 };
  });
}

interface Visitor {
  /** How far along the way the page has scrolled, see track.ts. */
  read: () => number;
  /** The page is racing past, because of a link to a section further down for example. */
  rushing: () => boolean;
  focus: () => FloorId | null;
  /** Called when a leap starts and ends. */
  onLeap: (leaping: boolean) => void;
}

/**
 * The opening view and the way through the house. The page says how far along
 * the visitor is, and the camera follows with a little weight. A leap, such as
 * the Back button or a link to a section further down, is a cut and not a
 * flight: the view closes, and opens again where the visitor lands.
 */
export function voyageScene({ read, rushing, focus, onLeap }: Visitor): Scene {
  let at = 0;
  let shut = 0;
  let leaping = false;
  return {
    looks: { dark: "night", light: "morning" },
    update(world: World, view: View) {
      const target = read();
      const rush = rushing();
      // A fresh start has nothing to fade from. It's either there already, or still on its way
      if (view.step === 0) [at, shut] = [target, rush ? 1 : 0];
      const leap = rush || (leaping ? shut < 1 : Math.abs(target - at) > 0.9);
      if (leap !== leaping) onLeap((leaping = leap));
      shut = clamp(shut + (leaping ? view.step / 0.12 : -view.step / 0.32), 0, 1);
      // Behind the closed view the camera is already there
      if (shut === 1) at = target;
      else if (!leaping) at += (target - at) * (1 - Math.exp(-view.step * 8));
      const pose = journey(at, view);
      const inside = clamp((pose.eye[2] - 5) / 24, 0, 1);
      world.pose = { ...lean(pose, view.lean, 0.09 + inside * 0.5, 4 + Math.max(0, pose.eye[2] - 5)), shut };
      world.people = crowd(pose.eye);
      world.pathLamps.fill(1);
      world.setFocus(at < 0.8 ? focus() : null);
    },
  };
}

/** The opening view with only the ground floor lit, for a page that didn't make it past Bronze. */
export const nightWatch: Scene = {
  looks: { dark: "night", light: "morning" },
  update(world, view) {
    world.pose = lean(opening(view), view.lean, 0.59, 62);
    world.people = crowd(world.pose.eye);
    world.pathLamps.fill(1);
    world.setFocus("bronze");
  },
};

/**
 * The résumé: one figure on the jetty, and the lamps they have passed. `read`
 * says how far the page has scrolled, `onFrame` lets the page move its signs along.
 */
export const walkScene = (walker: Walker, read: () => number, onFrame: (pose: Pose, view: View) => void): Scene => ({
  looks: { dark: "night", light: "morning" },
  update(world, view) {
    walker.tick(view.step, read());
    world.pose = lean(walker.pose(view), view.lean, 0.3, 9);
    world.people = [walker.person, { ...people[0]!, stride: 0, pace: 0, shown: 1 }];
    world.pathLamps.set(walker.lamps);
    world.setFocus(null);
    onFrame(world.pose, view);
  },
});

/** The same house from the far shore, at first light. */
export const shoreScene: Scene = {
  looks: { dark: "dawn", light: "morning" },
  update(world, view) {
    world.pose = lean(framed(frames.far, view.width, view.height), view.lean, 1.2, 60);
    world.people = crowd(world.pose.eye);
    world.pathLamps.fill(1);
    world.setFocus(null);
  },
};
