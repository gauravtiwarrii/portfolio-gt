/** Water and hills, made on the spot from a seed: the same lake for everyone, and nothing to download. */
import { WAVES } from "./shaders";

/** Small seeded generator. */
export function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Waves of many lengths and directions: cycles in x and y, amplitude, phase. */
export function waves() {
  const rand = seeded(9);
  const list = new Float32Array(WAVES * 4);
  let slopes = 0;
  let heights = 0;
  for (let n = 0; n < WAVES; n++) {
    const angle = rand() * Math.PI * 2;
    const length = 1.6 + 17 * rand() ** 1.7;
    const x = Math.round(Math.cos(angle) * length);
    const y = Math.round(Math.sin(angle) * length);
    const amplitude = 1 / Math.hypot(x, y) ** 1.12;
    list.set([x, y, amplitude, rand() * Math.PI * 2], n * 4);
    slopes += (amplitude * Math.max(Math.abs(x), Math.abs(y))) ** 2;
    heights += amplitude ** 2;
  }
  const span = (sum: number) => 2.2 * Math.sqrt(sum / 2);
  return { list, span: [span(slopes), span(heights)] as const };
}

const view = new DataView(new ArrayBuffer(4));
function half(value: number): number {
  view.setFloat32(0, value);
  const x = view.getUint32(0);
  const e = ((x >>> 23) & 0xff) - 112;
  if (e <= 0) return 0;
  return ((x >>> 16) & 0x8000) | (e << 10) | ((x >>> 13) & 0x3ff);
}

const smooth = (low: number, high: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - low) / (high - low)));
  return t * t * (3 - 2 * t);
};

/**
 * Three rows of hills all the way round, as heights over the horizon. The
 * nearest two wear spruces. The ends meet behind the first view of the house.
 */
export function hills(size: number): Uint16Array {
  const rand = seeded(41);
  const wave = (seed: number) => {
    const points = Array.from({ length: 512 }, seeded(seed));
    return (x: number) => {
      const i = Math.floor(x);
      const f = x - i;
      const s = f * f * (3 - 2 * f);
      const a = points[((i % 512) + 512) % 512]!;
      const b = points[(((i + 1) % 512) + 512) % 512]!;
      return a + (b - a) * s;
    };
  };
  const [a, b, c] = [wave(3), wave(17), wave(29)];
  const ridged = (x: number) => 1 - Math.abs(2 * a(x) - 1);
  const shapes = [
    (x: number) => 0.03 + 0.034 * (0.5 + 0.5 * Math.sin(x * 4.2 + 2.1)) * ridged(x * 6 + 9) + 0.02 * b(x * 13) + 0.006 * a(x * 47) + 0.0018 * c(x * 190),
    (x: number) => 0.013 + 0.026 * b(x * 5.2 + 30) + 0.007 * a(x * 17 + 5) + 0.002 * c(x * 150),
    (x: number) => 0.0035 + 0.006 * c(x * 9 + 12),
  ];
  const turn = Math.PI * 2;
  const rows = shapes.map((shape) =>
    Float32Array.from({ length: size }, (_, i) => {
      const x = (i / size - 0.5) * turn;
      const join = smooth(2.5, Math.PI, Math.abs(x)) / 2;
      return join ? shape(x) * (1 - join) + shape(x - Math.sign(x) * turn) * join : shape(x);
    }),
  );
  /** Trees stand in woods with clearings between them, each one a narrow, uneven spire. */
  const plant = (row: Float32Array, count: number, low: number, high: number, woods: (x: number) => number) => {
    const ground = row.slice();
    for (let n = 0; n < count; n++) {
      const at = rand();
      const wood = woods((at - 0.5) * turn);
      if (rand() > wood) continue;
      const tall = (low + (high - low) * rand() ** 1.3) * (0.4 + 0.6 * wood);
      const reach = Math.max(1.4, (tall * size * (0.235 + rand() * 0.13)) / turn);
      const mid = at * size;
      const ragged = rand() * 50;
      for (let i = Math.ceil(mid - reach); i <= mid + reach; i++) {
        const edge = Math.abs(i - mid) / reach;
        const spire = (1 - edge) ** 1.15 + 0.1 * Math.sin((edge * 13 + ragged) * 2.4) * (1 - edge);
        const k = (i + size) % size;
        row[k] = Math.max(row[k]!, ground[Math.floor(mid)]! + tall * Math.max(0, spire));
      }
    }
  };
  plant(rows[1]!, 3900, 0.002, 0.0055, (x) => 0.35 + 0.65 * b(x * 24 + 8));
  plant(rows[2]!, 13600, 0.0025, 0.0125, (x) => smooth(0.34, 0.78, c(x * 15 + 4)));
  const out = new Uint16Array(size * 4);
  for (let i = 0; i < size; i++) for (let r = 0; r < 3; r++) out[i * 4 + r] = half(rows[r]![i]!);
  return out;
}
