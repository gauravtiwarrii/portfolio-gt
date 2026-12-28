/**
 * Someone in a coat with a backpack, 1.76 m tall. The body is a distance field:
 * a few rounded limbs that melt into each other, so it bends without seams.
 * Joints are worked out here and drawn by the graphics card.
 */
export interface Person {
  /** Where the feet are, in metres. */
  at: readonly [number, number, number];
  /** Radians. 0 faces the lake, a quarter turn to the right faces the house's far end. */
  turn: number;
  /** Steps taken so far, in full strides. */
  stride: number;
  /** 0 stands, 1 walks. */
  pace: number;
  /** 0 walks, 1 runs. */
  run?: number;
  /** 0 to 1. People inside fade out before the camera gets close. */
  shown: number;
  /** Carries a backpack, and walks right in front of the camera. */
  bag?: boolean;
}

/** Hips, knees, ankles, toes, shoulders, elbows and hands, left and right, then hip centre, neck and head. */
export const JOINTS = 17;

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Joints in the person's own space: x to their left, y up, z forward. */
export function pose({ stride, pace, run = 0 }: Pick<Person, "stride" | "pace" | "run">, time: number): Float32Array {
  const out = new Float32Array(JOINTS * 3);
  const phase = stride * TAU;
  const breath = Math.sin(time * 1.5) * 0.004;
  const bob = pace * mix(0.022, 0.045, run) * Math.cos(phase * 2 + 0.5);
  const hip = 0.9 + bob - pace * mix(0.018, 0.035, run);
  const sway = pace * 0.014 * Math.sin(phase);
  const lean = mix(0.035, 0.13, run) * pace;
  const put = (i: number, x: number, y: number, z: number) => out.set([x, y, z], i * 3);

  for (const side of [0, 1]) {
    const s = side ? -1 : 1;
    const swing = phase + (side ? Math.PI : 0);
    // A leg swings from the hip, and the knee folds while the foot is in the air
    const thigh = pace * (mix(0.42, 0.72, run) * Math.sin(swing) + mix(0.06, 0.2, run)) + (1 - pace) * (side ? 0.05 : -0.03);
    const fold = pace * (mix(0.12, 0.3, run) + mix(0.95, 1.55, run) * Math.max(0, Math.sin(swing + 1.75)) ** 1.6) + (1 - pace) * 0.05;
    const hx = s * 0.088 + sway;
    const kz = Math.sin(thigh) * 0.43;
    const ky = hip - 0.02 - Math.cos(thigh) * 0.43;
    const shin = thigh - fold;
    const az = kz + Math.sin(shin) * 0.42;
    const ay = Math.max(0.075, ky - Math.cos(shin) * 0.42);
    const flex = pace * Math.max(-0.35, Math.min(0.5, -shin * 0.75));
    put(side, hx, hip - 0.02, 0);
    put(2 + side, hx, ky, kz);
    put(4 + side, hx * 1.05, ay, az);
    put(6 + side, hx * 1.25, Math.max(0.035, ay - 0.045 - Math.sin(flex) * 0.1), az + 0.155);

    // Arms go the other way, elbows never quite straight
    const arm = -pace * mix(0.36, 0.7, run) * Math.sin(swing) + mix(0.03, -0.12, run);
    const bend = 0.22 + pace * (mix(0.22, 1.2, run) + 0.16 * Math.max(0, -Math.sin(swing)));
    const sy = hip + 0.51 + breath;
    const sz = lean * 0.9 - 0.01 + pace * 0.02 * Math.sin(swing + Math.PI);
    const ez = sz + Math.sin(arm) * 0.285;
    const ey = sy - Math.cos(arm) * 0.285;
    put(8 + side, s * 0.182 + sway * 0.4, sy, sz);
    put(10 + side, s * 0.232 + sway * 0.4, ey, ez);
    put(12 + side, s * 0.215 + sway * 0.4, ey - Math.cos(arm + bend) * 0.255, ez + Math.sin(arm + bend) * 0.255);
  }
  put(14, sway, hip, 0);
  put(15, sway * 0.3, hip + 0.575 + breath, lean);
  put(16, sway * 0.15, hip + 0.735 + breath, mix(0.022, 0.05, pace));
  return out;
}
