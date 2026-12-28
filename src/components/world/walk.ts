import type { Person } from "./people";
import { axes, type Box } from "./poses";
import type { Pose } from "./world";

/**
 * The jetty as a timeline. Every stop has its own lamp: the oldest one is the
 * furthest out, the latest one is next to the house. Stop 1 is the first, 0 is
 * where the walk begins, and `count + 1` is at the house.
 */

/** Lamps along the jetty, in metres: the first one stands next to the house, the others further and further out. */
export const PATH_LAMPS = 18;
export const FIRST_LAMP = -24;
export const LAMP_GAP = 5.4;

const DECK = 0.78;
const MIDDLE = 5.35;
/** Towards the house, as a direction to face. */
const EAST = Math.PI / 2;
/** How far behind the figure the camera keeps. */
const BEHIND = 5.6;
/** Someone at a stop stays there for the first part of the scroll to the next one. */
export const HOLD = 0.4;

const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};
/** Share of a gap that closes in a moment, whatever the frame rate. */
const catchUp = (step: number, rate: number) => 1 - Math.exp(-step * rate);

export const stopAt = (stop: number, count: number) => FIRST_LAMP - LAMP_GAP * (count + 1 - stop);
/** Where the first date on the boards begins. Whoever stands at a stop has just walked over its date. */
export const dateFoot = (count: number) => stopAt(1, count) - 2.1;

/** The place on the jetty for a point of the way: 2 is "just arrived at stop 2", 2.4 is "about to leave it". */
export function wayTo(at: number, count: number): number {
  const way = clamp(at, 0, count + 1);
  const from = Math.min(count, Math.floor(way));
  return mix(stopAt(from, count), stopAt(from + 1, count), smooth(HOLD, 1, way - from));
}

type Size = Pick<Box, "width" | "height">;

/** Close behind the figure. On a wide window it keeps to the left, which leaves the water free for the signs. */
function follow(x: number, { width, height }: Size): Pose {
  const shape = width / height;
  const wide = clamp((shape - 1) / 0.5);
  const lens = clamp(shape / 1.65, 0.62, 1.35);
  return {
    eye: [x - BEHIND, DECK + 1.5, MIDDLE + 0.12],
    yaw: EAST,
    pitch: -0.03,
    focal: 0.95 * lens,
    x: mix(0.5, 0.37, wide),
    // The longer the lens, the further down the date in front of their feet would be
    y: mix(0.62, 0.48, wide) - 0.17 * Math.max(0, lens - 1),
  };
}

const between = (a: Pose, b: Pose, t: number): Pose => ({
  eye: [mix(a.eye[0], b.eye[0], t), mix(a.eye[1], b.eye[1], t), mix(a.eye[2], b.eye[2], t)],
  yaw: mix(a.yaw, b.yaw, t),
  pitch: mix(a.pitch, b.pitch, t),
  focal: mix(a.focal, b.focal, t),
  x: mix(a.x, b.x, t),
  y: mix(a.y, b.y, t),
});

/** One person who walks, runs, turns around and stands still. They follow the scroll with the weight of a body. */
export class Walker {
  /** How bright each lamp is. The ones they have passed are on. */
  readonly lamps = new Float32Array(PATH_LAMPS);
  /** The point of the way the camera has reached. */
  at = 0;
  private x = 0;
  private trail = 0;
  private speed = 0;
  private stride = 0;
  private turn = EAST;
  private still = 0;

  constructor(readonly count: number) {}

  /** `step` is in seconds. 0 puts them where they belong at once. */
  tick(step: number, at: number) {
    const aim = wayTo(at, this.count);
    if (step === 0) {
      this.at = at;
      this.x = this.trail = aim;
      this.speed = 0;
      this.turn = EAST;
    } else {
      this.at += (at - this.at) * catchUp(step, 7);
      const away = aim - this.x;
      // At a stroll for a few steps, and at a run for someone who scrolls fast
      const wish = Math.min(Math.abs(away) * 3.4, 6.5 + Math.abs(away) * 0.9) * Math.sign(away);
      this.speed += (wish - this.speed) * catchUp(step, 9);
      this.x += this.speed * step;
      this.trail += (this.x - this.trail) * catchUp(step, 5.5);
      const pace = Math.abs(this.speed);
      this.stride += (0.42 + 0.45 * Math.sqrt(pace)) * clamp(pace / 0.6) * step;
      this.still = pace < 0.25 ? this.still + step : 0;
      // Back in time they turn around. After a moment at a stop they look at its sign
      const face = this.speed < -0.35 ? -EAST : this.speed > 0.35 ? EAST : this.still > 0.35 ? EAST + 0.6 : this.turn;
      this.turn += (face - this.turn) * catchUp(step, this.still ? 4 : 11);
    }
    for (let k = 0; k < PATH_LAMPS; k++) {
      const lit = this.x > FIRST_LAMP - LAMP_GAP * k - 0.7 ? 1 : 0;
      this.lamps[k]! += (lit - this.lamps[k]!) * (step === 0 ? 1 : catchUp(step, lit ? 9 : 4));
    }
  }

  get person(): Person {
    const pace = Math.abs(this.speed);
    return { at: [this.x, DECK, MIDDLE], turn: this.turn, stride: this.stride, pace: clamp(pace / 1.2), run: smooth(2.2, 5.5, pace), shown: 1, bag: true };
  }

  /** The camera: from the side at first, then close behind, and at the house it stays back and rises. */
  pose(size: Size): Pose {
    const { at, count, trail } = this;
    const close = follow(trail, size);
    const wide = clamp((size.width / size.height - 1) / 0.5);
    const leaving = smooth(count + HOLD, count + 1, at);
    if (leaving > 0) {
      const last: Pose = { ...close, eye: [trail - 12.5, 3.4, 8.8], yaw: EAST - 0.16, pitch: 0.02, x: mix(0.5, 0.44, wide), y: mix(0.62, 0.56, wide) };
      return between(close, last, leaving);
    }
    const first: Pose = { ...close, eye: [stopAt(0, count) - 12, 3.7, 14], yaw: 1.16, pitch: -0.01, x: 0.5, y: mix(0.7, 0.64, wide) };
    return between(first, close, smooth(0.1, 0.96, at));
  }

  /**
   * Where the sign of a stop is on screen. The page lays a sign out where it
   * belongs when the figure stands next to it, `spot` in pixels, and this says
   * how it moves from there: like something that stands beside the jetty.
   */
  sign(stop: number, [sx, sy]: readonly [number, number], pose: Pose, size: Size) {
    const rest = follow(stopAt(stop, this.count), size);
    const to = axes(rest);
    const f = rest.focal * size.height;
    const [a, b] = [((sx - rest.x * size.width) / f) * BEHIND, ((rest.y * size.height - sy) / f) * BEHIND];
    const point = [0, 1, 2].map((i) => rest.eye[i]! + to.right[i]! * a + to.up[i]! * b + to.ahead[i]! * BEHIND - pose.eye[i]!);
    const { right, up, ahead } = axes(pose);
    const dot = (v: readonly number[]) => v[0]! * point[0]! + v[1]! * point[1]! + v[2]! * point[2]!;
    const away = dot(ahead);
    if (away < 1) return null;
    const scale = (BEHIND * pose.focal) / (away * rest.focal);
    const g = (pose.focal * size.height) / away;
    // It fades as it goes past. The next one stays in the dark until they are on their way to it
    const near = smooth(BEHIND - 2.6, BEHIND - 0.7, away);
    const far = clamp(1 - Math.max(0, away - BEHIND) / (LAMP_GAP - 0.4)) ** 1.6;
    const gone = 1 - smooth(stop + HOLD + 0.08, stop + 0.85, this.at);
    return {
      x: pose.x * size.width + dot(right) * g - sx,
      y: pose.y * size.height - dot(up) * g - sy,
      scale,
      shown: near * far * gone,
    };
  }
}
