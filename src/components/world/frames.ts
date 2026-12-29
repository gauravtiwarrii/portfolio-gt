/**
 * How the picture is framed. A frame is a virtual sheet of paper that covers
 * the element, exactly like a CSS background with `background-size: cover`.
 * The still images are printed from the same numbers, so the live canvas can
 * take over from a still without anything moving.
 */
export interface Frame {
  id: FrameId;
  /** Picks the frame. Used by CSS, by the canvas and by the script that prints the stills. */
  media: string;
  width: number;
  height: number;
  /** Frame pixels per metre at the front of the house. */
  ppm: number;
  /** Where the middle of the house stands. */
  houseX: number;
  /** The waterline under the front of the deck. */
  waterY: number;
  /** background-position, 0 to 1. */
  x: number;
  y: number;
}

export type FrameId = "wide" | "mid" | "tall" | "far";

export const frames: Record<FrameId, Frame> = {
  wide: {
    id: "wide",
    media: "(min-aspect-ratio: 1351/1000)",
    width: 1920,
    height: 1200,
    ppm: 29,
    houseX: 1340,
    waterY: 930,
    x: 0.72,
    y: 0.8,
  },
  mid: {
    id: "mid",
    media: "(min-width: 640px) and (min-aspect-ratio: 621/1000) and (max-aspect-ratio: 135/100)",
    width: 1280,
    height: 1200,
    ppm: 21.5,
    houseX: 806,
    waterY: 968,
    x: 0.6,
    y: 0.9,
  },
  tall: {
    id: "tall",
    // Any phone held upright, also when its browser takes a large part of the screen
    media: "(max-aspect-ratio: 62/100), (max-width: 639.98px) and (max-aspect-ratio: 135/100)",
    width: 900,
    height: 2050,
    ppm: 31,
    houseX: 440,
    waterY: 1560,
    x: 0.5,
    y: 1,
  },
  /** The same house from the far shore, for the end of the page. The words go in the sky, the form at the right. */
  far: {
    id: "far",
    media: "all",
    width: 1920,
    height: 1080,
    ppm: 13.5,
    houseX: 500,
    waterY: 846,
    x: 0.12,
    y: 0.9,
  },
};

/** Where the first view is taken from, in metres. Distance is from the front of the house. */
export const camera = { x: -13, height: 1.7, distance: 62 };

/** Where each floor sits, in metres, for pointing at them. */
export const floors = {
  bronze: { x0: -15.6, x1: 14, y0: 0.95, y1: 4.7 },
  silver: { x0: -5.7, x1: 17.5, y0: 4.7, y1: 8.3 },
  gold: { x0: -3.3, x1: 9.5, y0: 8.3, y1: 12 },
} as const;

export type FloorId = keyof typeof floors;
