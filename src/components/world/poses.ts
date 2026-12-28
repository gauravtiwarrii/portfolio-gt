import { camera, type Frame, frames } from "./frames";
import type { Pose } from "./world";

/** The directions of a camera in the world: to its right, up and straight ahead. */
export function axes({ yaw, pitch }: Pick<Pose, "yaw" | "pitch">) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return {
    right: [cy, 0, sy],
    up: [-sy * sp, cp, cy * sp],
    ahead: [sy * cp, sp, -cy * cp],
  } as const;
}

/** The first view, exactly as the still shows it: a frame that covers the canvas like a CSS background. */
export function framed(frame: Frame, width: number, height: number): Pose {
  const cover = Math.max(width / frame.width, height / frame.height);
  const left = (width - frame.width * cover) * frame.x;
  const top = (height - frame.height * cover) * frame.y;
  return {
    eye: [camera.x, camera.height, 5 + camera.distance],
    yaw: 0,
    pitch: 0,
    focal: (frame.ppm * camera.distance * cover) / height,
    x: (left + (frame.houseX + camera.x * frame.ppm) * cover) / width,
    y: (top + (frame.waterY - camera.height * frame.ppm) * cover) / height,
  };
}

/** The frame that CSS picks for a window of this shape. The same numbers as in `media`. */
export function frameFor(width: number, height: number): Frame {
  const shape = width / height;
  return shape >= 1.351 ? frames.wide : shape <= 0.62 || width < 640 ? frames.tall : frames.mid;
}

/** The canvas and what stands where on it, in CSS pixels. */
export interface Box {
  width: number;
  height: number;
  /** How far down the opening reaches. The first view fills all of it, like the still, however long the text is. */
  opening: number;
  /** Height of the window. Once the opening has scrolled by, this much of the canvas is left, up from where it ended. */
  fold: number;
  frame: Frame;
}

/** A pose worked out for one band of the canvas, on the whole canvas. */
function onCanvas(pose: Pose, { height }: Box, top: number, share: number): Pose {
  return { ...pose, focal: (pose.focal * share) / height, y: (top + pose.y * share) / height };
}

/** The first view on this canvas. */
export const opening = (box: Box): Pose => onCanvas(framed(box.frame, box.width, box.opening), box, 0, box.opening);

/** The stops on the way through the house, in order. */
export const stops = ["shore", "lake", "bronze", "silver", "gold", "out"] as const;
export type StopId = (typeof stops)[number];

/**
 * The route. The whole part of `at` is a stop. The first half after it is spent
 * there, with the camera drifting slowly, and the second half on the way to the
 * next one. Then the eye in metres, yaw, pitch, focal length, and how far the
 * eye has adapted to the room.
 */
type Key = readonly [at: number, x: number, y: number, z: number, yaw: number, pitch: number, focal: number, exposure: number];

const route: readonly Key[] = [
  // Low over the water
  [0.78, -11.6, 1.5, 47, 0.06, 0.012, 1.12, 1],
  [1, -9.4, 1.35, 34, 0.12, 0.03, 0.95, 1],
  [1.5, -7.6, 1.5, 24, 0.12, 0.035, 0.9, 1],
  // Over the deck and through the third pane from the stairs
  [1.72, -4.7, 2.2, 11.2, 0.1, 0.02, 0.84, 0.97],
  [1.84, -3.91, 2.3, 5.9, 0.4, 0, 0.82, 0.92],
  [2, -2.7, 2.35, 3.7, 0.93, -0.03, 0.8, 0.88],
  [2.5, -1.35, 2.4, 3.45, 0.84, -0.07, 0.8, 0.88],
  // Straight up, slowest where the floor cuts the view in two
  [2.68, -1.75, 3.9, 3.4, 0.9, 0, 0.8, 0.84],
  [2.77, -1.85, 4.71, 3.4, 0.92, 0, 0.8, 0.8],
  [2.86, -1.95, 5.5, 3.45, 0.93, -0.02, 0.8, 0.86],
  [3, -2, 6.3, 3.7, 0.93, -0.06, 0.8, 0.94],
  [3.5, -0.4, 6.3, 3.9, 0.66, -0.1, 0.8, 0.94],
  // Between two of the light strips
  [3.68, 0.95, 7.6, 3.25, 0.8, -0.03, 0.8, 0.84],
  [3.77, 1.08, 8.31, 3.05, 0.86, 0, 0.8, 0.76],
  [3.86, 1.05, 9.1, 3, 0.88, 0, 0.8, 0.64],
  [4, 0.95, 10, 3, 0.86, -0.03, 0.8, 0.58],
  [4.5, 1.75, 10.05, 3, 0.7, -0.05, 0.8, 0.58],
  // Backwards through the glass, under the roof, and up
  [4.6, 1.95, 10.1, 3.9, 0.6, -0.03, 0.8, 0.66],
  [4.72, 0.4, 10.6, 8.6, 0.5, -0.07, 0.82, 0.84],
  [4.86, -11, 13.4, 20, 0.62, -0.17, 0.88, 0.96],
  [5, -24, 16, 29, 0.74, -0.25, 0.95, 1],
  [5.5, -28, 17.5, 32, 0.76, -0.27, 0.95, 1],
];

/** Slopes for a curve through all the keys that never overshoots, so the camera can't swing into a wall. */
function slopes(times: readonly number[], values: readonly number[]): number[] {
  const steps = times.slice(1).map((time, i) => (values[i + 1]! - values[i]!) / (time - times[i]!));
  return values.map((_, i) => {
    const [before, after] = [steps[i - 1], steps[i]];
    if (before === undefined || after === undefined || before * after <= 0) return 0;
    const [near, far] = [times[i]! - times[i - 1]!, times[i + 1]! - times[i]!];
    const [a, b] = [2 * far + near, far + 2 * near];
    return (a + b) / (a / before + b / after);
  });
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

interface Track {
  values: readonly number[];
  slopes: readonly number[];
}

/** The route on one canvas, starting from the first view. */
function plan(box: Box) {
  const home = opening(box);
  const shape = box.width / box.fold;
  // Tall screens see less to the sides, so they get a wider lens
  const lens = clamp(shape / 1.65, 0.62, 1.35);
  // The label covers the bottom of a tall screen and the left of a wide one
  const wide = clamp((shape - 1) / 0.5, 0, 1);
  const axis = [mix(0.5, 0.57, wide), mix(0.4, 0.5, wide)] as const;
  const times = [0.5, ...route.map(([at]) => at)];
  const rows = [
    [...home.eye, home.yaw, home.pitch, home.focal, home.x, home.y, 1],
    ...route.map(([at, x, y, z, yaw, pitch, focal, exposure]) => {
      // The first view has its lens off centre. That settles on the way over the water.
      const settled = clamp((at - 0.5) / 0.5, 0, 1);
      const there = onCanvas({ eye: [x, y, z], yaw, pitch, focal: focal * lens, x: axis[0], y: axis[1] }, box, box.opening - box.fold, box.fold);
      return [x, y, z, yaw, pitch, there.focal, mix(home.x, there.x, settled), mix(home.y, there.y, settled), exposure];
    }),
  ];
  const tracks = rows[0]!.map((_, column): Track => {
    const values = rows.map((row) => row[column]!);
    return { values, slopes: slopes(times, values) };
  });
  return { home, times, tracks };
}

const sizes = ["width", "height", "opening", "fold", "frame"] as const;
let last: { box: Box; route: ReturnType<typeof plan> } | null = null;

/** Where the camera is at one point of the route. */
export function journey(at: number, box: Box): Pose {
  if (!last || sizes.some((key) => last!.box[key] !== box[key])) last = { box: { ...box }, route: plan(box) };
  const { home, times, tracks } = last.route;
  if (at <= times[0]!) return home;

  const time = Math.min(at, times.at(-1)!);
  let i = 0;
  while (i < times.length - 2 && times[i + 1]! <= time) i++;
  const span = times[i + 1]! - times[i]!;
  const u = (time - times[i]!) / span;
  const [x, y, z, yaw, pitch, focal, cx, cy, exposure] = tracks.map((track) => {
    const [a, b] = [track.values[i]!, track.values[i + 1]!];
    const [da, db] = [track.slopes[i]! * span, track.slopes[i + 1]! * span];
    return a + u * (da + u * (3 * (b - a) - 2 * da - db + u * (2 * (a - b) + da + db)));
  }) as [number, number, number, number, number, number, number, number, number];
  return { eye: [x, y, z], yaw, pitch, focal, x: cx, y: cy, exposure };
}
