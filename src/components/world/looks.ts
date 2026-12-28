/** Light and weather. All colours are linear, before tone mapping. */
export type LookId = "night" | "morning" | "dawn";
type Rgb = readonly [number, number, number];

export interface Look {
  skyTop: Rgb;
  skyLow: Rgb;
  /** A patch of brighter sky near the horizon. */
  glow: Rgb;
  glowAt: number;
  fog: Rgb;
  /** Far, middle and near hills. */
  hills: readonly [Rgb, Rgb, Rgb];
  /** Colour of the water itself, seen looking down. */
  deep: Rgb;
  /** Light on the house: day, bronze, silver, gold, path. */
  day: Rgb;
  bronze: Rgb;
  silver: Rgb;
  gold: Rgb;
  path: Rgb;
  /** Lights drifting on the water. */
  drift: Rgb;
  mist: number;
  stars: number;
  bloom: number;
  clouds: number;
  exposure: number;
  /** How much further the eye opens inside the house. By day the rooms are darker than the lake outside. */
  indoors: number;
  /** The ground of the page at this time of day, --bg in tokens.css. The view fades into it. */
  page: Rgb;
}

export const looks: Record<LookId, Look> = {
  night: {
    skyTop: [0.0026, 0.0068, 0.0165],
    skyLow: [0.041, 0.089, 0.138],
    glow: [0.085, 0.056, 0.036],
    glowAt: -0.32,
    fog: [0.031, 0.062, 0.093],
    hills: [
      [0.0195, 0.04, 0.0625],
      [0.0105, 0.0225, 0.0365],
      [0.004, 0.009, 0.0145],
    ],
    deep: [0.0016, 0.005, 0.0088],
    day: [0.026, 0.042, 0.066],
    bronze: [2.6, 1.12, 0.44],
    silver: [1.2, 1.5, 1.8],
    gold: [2.7, 1.68, 0.64],
    path: [2.1, 1.38, 0.76],
    drift: [1.9, 1.02, 0.42],
    mist: 0.5,
    stars: 1,
    bloom: 1,
    clouds: 0.36,
    exposure: 1.18,
    indoors: 1,
    page: [0.031, 0.055, 0.082],
  },
  morning: {
    skyTop: [0.4, 0.52, 0.6],
    skyLow: [0.8, 0.835, 0.835],
    glow: [0.13, 0.085, 0.045],
    glowAt: -0.42,
    fog: [0.76, 0.805, 0.815],
    hills: [
      [0.5, 0.575, 0.61],
      [0.3, 0.375, 0.405],
      [0.1, 0.14, 0.145],
    ],
    deep: [0.085, 0.135, 0.145],
    day: [1, 1, 1],
    bronze: [0.62, 0.36, 0.2],
    silver: [0.34, 0.4, 0.46],
    gold: [0.72, 0.5, 0.25],
    path: [0.4, 0.3, 0.2],
    drift: [0.5, 0.42, 0.3],
    mist: 1,
    stars: 0,
    bloom: 0.1,
    clouds: 1,
    exposure: 0.9,
    indoors: 1.32,
    page: [0.91, 0.933, 0.945],
  },
  /** First light, for the far shore at the end of the page. The sky stays dark where the words are. */
  dawn: {
    skyTop: [0.0028, 0.0074, 0.0178],
    skyLow: [0.068, 0.096, 0.132],
    glow: [0.92, 0.4, 0.13],
    glowAt: 0.04,
    fog: [0.064, 0.076, 0.1],
    hills: [
      [0.034, 0.047, 0.069],
      [0.0165, 0.025, 0.039],
      [0.0055, 0.0095, 0.0155],
    ],
    deep: [0.0022, 0.0055, 0.0095],
    day: [0.045, 0.052, 0.07],
    bronze: [2.5, 1.08, 0.42],
    silver: [1.12, 1.38, 1.64],
    gold: [2.6, 1.62, 0.62],
    path: [2, 1.32, 0.73],
    drift: [1.8, 0.97, 0.41],
    mist: 0.6,
    stars: 0.55,
    bloom: 0.9,
    clouds: 0.32,
    exposure: 1.14,
    indoors: 1,
    page: [0.031, 0.055, 0.082],
  },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** A moment between two looks. */
export function blend(a: Look, b: Look, t: number): Look {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    skyTop: lerp3(a.skyTop, b.skyTop, t),
    skyLow: lerp3(a.skyLow, b.skyLow, t),
    glow: lerp3(a.glow, b.glow, t),
    glowAt: lerp(a.glowAt, b.glowAt, t),
    fog: lerp3(a.fog, b.fog, t),
    hills: [lerp3(a.hills[0], b.hills[0], t), lerp3(a.hills[1], b.hills[1], t), lerp3(a.hills[2], b.hills[2], t)],
    deep: lerp3(a.deep, b.deep, t),
    day: lerp3(a.day, b.day, t),
    bronze: lerp3(a.bronze, b.bronze, t),
    silver: lerp3(a.silver, b.silver, t),
    gold: lerp3(a.gold, b.gold, t),
    path: lerp3(a.path, b.path, t),
    drift: lerp3(a.drift, b.drift, t),
    mist: lerp(a.mist, b.mist, t),
    stars: lerp(a.stars, b.stars, t),
    bloom: lerp(a.bloom, b.bloom, t),
    clouds: lerp(a.clouds, b.clouds, t),
    exposure: lerp(a.exposure, b.exposure, t),
    indoors: lerp(a.indoors, b.indoors, t),
    page: lerp3(a.page, b.page, t),
  };
}
