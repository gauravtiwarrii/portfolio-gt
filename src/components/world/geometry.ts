/**
 * The shape of the house and where each of its faces keeps its light. The bake
 * script and the browser both run this file, so it imports nothing, and the
 * light map needs no table of its own.
 */
export const BOX = 0;
export const BALL = 1;
export const TUBE = 2;

/** Written by scripts/lakehouse/bake.mjs next to house.bin. */
export interface Scale {
  /** Per axis: smallest centre in metres, and metres per step. */
  origin: readonly number[];
  step: readonly number[];
  /** Half sizes are stored as logarithms: smallest, and size of a step. */
  least: number;
  grow: number;
}

export interface Shape {
  type: number;
  mat: number;
  /** Radius at the top of a tube, as a share of the radius at the bottom. */
  taper: number;
  centre: [number, number, number];
  half: [number, number, number];
  /** Rotation as a quaternion. */
  turn: [number, number, number, number];
}

const BYTES = 24;

/** Three centres, three half sizes, four turns, then type, material and taper. */
export function readShapes(buffer: ArrayBufferLike, scale: Scale): Shape[] {
  const view = new DataView(buffer);
  return Array.from({ length: view.byteLength / BYTES }, (_, i) => {
    const at = i * BYTES;
    const word = (n: number) => view.getUint16(at + n * 2, true);
    const centre = (axis: number) => scale.origin[axis]! + word(axis) * scale.step[axis]!;
    const half = (axis: number) => Math.exp(scale.least + word(3 + axis) * scale.grow);
    const turn = [6, 7, 8, 9].map((n) => view.getInt16(at + n * 2, true) / 32767) as Shape["turn"];
    const length = Math.hypot(...turn);
    return {
      centre: [centre(0), centre(1), centre(2)],
      half: [half(0), half(1), half(2)],
      turn: turn.map((value) => value / length) as Shape["turn"],
      type: view.getUint8(at + 20),
      mat: view.getUint8(at + 21),
      taper: view.getUint8(at + 22) / 100,
    };
  });
}

/** The three axes of a shape as rows of a matrix: turn times half size, then the centre. */
export function placeShape({ centre, half, turn: [x, y, z, w] }: Shape): number[] {
  const rows = [
    [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)],
    [2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)],
    [2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)],
  ];
  return rows.flatMap((row, i) => [row[0]! * half[0], row[1]! * half[1], row[2]! * half[2], centre[i]!]);
}

export interface Face {
  shape: number;
  /** Box: +x, -x, +y, -y, +z, -z. Balls and tubes have one face, wrapped around them. */
  side: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const LIGHT_WIDTH = 2048;

const texels = (metres: number, density: number) =>
  metres < 0.09 ? 1 : Math.min(LIGHT_WIDTH - 2, Math.max(2, Math.round(metres * density) + 1));

/** `density` is texels per metre for each material. Zero means the material gives off its own light. */
export function layOutLight(shapes: readonly Shape[], density: readonly number[]): { faces: Face[]; height: number } {
  const faces: Face[] = [];
  shapes.forEach(({ type, mat, half }, shape) => {
    const d = density[mat]!;
    if (!d) return;
    const [x, y, z] = [half[0] * 2, half[1] * 2, half[2] * 2];
    const add = (side: number, w: number, h: number) => faces.push({ shape, side, x: 0, y: 0, w, h });
    if (type === BOX) {
      const [w, h, l] = [texels(x, d), texels(y, d), texels(z, d)];
      add(0, l, h);
      add(1, l, h);
      add(2, w, l);
      add(3, w, l);
      add(4, w, h);
      add(5, w, h);
    } else {
      const round = Math.PI * Math.max(x, z);
      const around = round < 0.2 ? 1 : Math.min(33, Math.max(9, Math.round(round * d) + 1));
      add(0, around, type === BALL ? Math.max(3, Math.ceil(around / 2)) : texels(y, d));
    }
  });

  // Shelves: tallest first, left to right, one spare texel between neighbours.
  const order = faces.map((_, i) => i).sort((a, b) => faces[b]!.h - faces[a]!.h || faces[b]!.w - faces[a]!.w || a - b);
  let x = 0;
  let y = 0;
  let shelf = 0;
  for (const i of order) {
    const face = faces[i]!;
    if (x + face.w + 1 > LIGHT_WIDTH) {
      x = 0;
      y += shelf;
      shelf = 0;
    }
    if (!shelf) shelf = face.h + 1;
    face.x = x;
    face.y = y;
    x += face.w + 1;
  }
  return { faces, height: y + shelf };
}
