/**
 * Turns a bake into the files the site ships: the light map, the pictures of
 * the trees, the shapes, and a small JSON that describes them.
 *
 *   node scripts/lakehouse/pack.mjs <bake dir> [<out dir>]
 */
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import sharp from "sharp";
import { layOutLight, readShapes } from "../../src/components/world/geometry.ts";

const dir = resolve(process.argv[2] ?? "lakehouse-bake");
const root = resolve(import.meta.dirname, "../..");
const out = resolve(process.argv[3] ?? join(root, "public/lakehouse"));
await mkdir(out, { recursive: true });
const bake = JSON.parse(await readFile(join(dir, "bake.json"), "utf8"));
const GROUPS = ["bronze", "silver", "gold", "path", "sky", "sun"];

const load = async (name) => {
  const file = await readFile(join(dir, `${name}.f32`));
  return new Float32Array(file.buffer, file.byteOffset, file.byteLength / 4);
};
const luma = (data, i) => data[i] * 0.3 + data[i + 1] * 0.55 + data[i + 2] * 0.15;

/* ---- The light map ---- */
const { width: W, height: H } = bake.light;
const binary = await readFile(join(dir, "house.bin"));
const shapes = readShapes(binary.buffer.slice(binary.byteOffset, binary.byteOffset + binary.byteLength), bake.scale);
const { faces } = layOutLight(shapes, bake.density);
const light = await Promise.all(GROUPS.map((name) => load(`light-${name}`)));
const seen = light[0];

/** The colour light picks up from the walls, per lamp. The map itself is grey. */
const chroma = light.map((data) => {
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
  const grey = sum[0] * 0.3 + sum[1] * 0.55 + sum[2] * 0.15;
  return sum.map((v) => Math.round((v / grey) * 1000) / 1000);
});

const KERNEL = [1 / 16, 1 / 4, 3 / 8, 1 / 4, 1 / 16];
/** One face at a time: fill what lies inside other things from its surroundings, then smooth out the grain. */
function finish(data) {
  const map = new Float32Array(W * H);
  for (const { x, y, w, h } of faces) {
    let face = new Float32Array(w * h).fill(-1);
    let open = 0;
    for (let b = 0; b < h; b++)
      for (let a = 0; a < w; a++) {
        const i = ((y + b) * W + x + a) * 4;
        const share = seen[i + 3];
        if (share > 0.2) face[b * w + a] = luma(data, i) / share;
        else open++;
      }
    if (open === w * h) face.fill(0);
    else
      while (open) {
        const next = face.slice();
        for (let b = 0; b < h; b++)
          for (let a = 0; a < w; a++) {
            if (face[b * w + a] >= 0) continue;
            let [sum, n] = [0, 0];
            for (let q = Math.max(0, b - 1); q <= Math.min(h - 1, b + 1); q++)
              for (let p = Math.max(0, a - 1); p <= Math.min(w - 1, a + 1); p++) if (face[q * w + p] >= 0) [sum, n] = [sum + face[q * w + p], n + 1];
            if (n) {
              next[b * w + a] = sum / n;
              open--;
            }
          }
        face = next;
      }
    for (let pass = 0; pass < 3 && w * h > 8; pass++) {
      const step = 1 << pass;
      const next = new Float32Array(w * h);
      for (let b = 0; b < h; b++)
        for (let a = 0; a < w; a++) {
          const here = Math.sqrt(face[b * w + a]);
          let [sum, total] = [0, 0];
          for (let j = -2; j <= 2; j++) {
            const q = b + j * step;
            if (q < 0 || q >= h) continue;
            for (let i = -2; i <= 2; i++) {
              const p = a + i * step;
              if (p < 0 || p >= w) continue;
              const there = face[q * w + p];
              const gap = (Math.sqrt(there) - here) / (0.03 + here * 0.16);
              const k = KERNEL[i + 2] * KERNEL[j + 2] * Math.exp(-gap * gap);
              sum += there * k;
              total += k;
            }
          }
          next[b * w + a] = sum / total;
        }
      face = next;
    }
    // The spare texel on the right and below repeats the edge, so compression can't bleed in
    for (let b = 0; b <= h; b++)
      for (let a = 0; a <= w; a++) if (x + a < W && y + b < H) map[(y + b) * W + x + a] = face[Math.min(b, h - 1) * w + Math.min(a, w - 1)];
  }
  return map;
}

/** Brightest value worth keeping. A few texels next to a lamp are brighter still. */
const ceiling = (map, share) => {
  const sorted = Float32Array.from(map).sort();
  return sorted[Math.floor(sorted.length * share)];
};
const maps = light.map(finish);
const strength = maps.map((map) => ceiling(map, 0.9985));
const save = async (image, name, options) => {
  const { size } = await image.avif({ effort: 6, ...options }).toFile(join(out, name));
  console.warn(`${name}: ${Math.round(size / 1024)} KB`);
};

/** The same light at less detail. Every face is made smaller by itself, so neighbours never mix. */
function shrink(detail) {
  const { faces: small, height } = layOutLight(shapes, bake.density.map((d) => d * detail));
  return {
    height,
    maps: maps.map((map) => {
      const next = new Float32Array(W * height);
      small.forEach((to, i) => {
        const from = faces[i];
        const at = (a, b) => map[(from.y + Math.min(b, from.h - 1)) * W + from.x + Math.min(a, from.w - 1)];
        for (let b = 0; b <= to.h; b++)
          for (let a = 0; a <= to.w; a++) {
            if (to.x + a >= W || to.y + b >= height) continue;
            const u = to.w > 1 ? (Math.min(a, to.w - 1) / (to.w - 1)) * (from.w - 1) : (from.w - 1) / 2;
            const v = to.h > 1 ? (Math.min(b, to.h - 1) / (to.h - 1)) * (from.h - 1) : (from.h - 1) / 2;
            const [x, y] = [Math.floor(u), Math.floor(v)];
            const [s, t] = [u - x, v - y];
            next[(to.y + b) * W + to.x + a] = (at(x, y) * (1 - s) + at(x + 1, y) * s) * (1 - t) + (at(x, y + 1) * (1 - s) + at(x + 1, y + 1) * s) * t;
          }
      });
      return next;
    }),
  };
}

const COLS = 2;
const saveLight = async (name, { maps: list, height }, quality) => {
  const sheet = Buffer.alloc(W * COLS * height * 3);
  list.forEach((map, n) => {
    const [ox, oy] = [(n % COLS) * W, Math.floor(n / COLS) * height];
    for (let y = 0; y < height; y++)
      for (let x = 0; x < W; x++) sheet[(oy + y) * W * COLS + ox + x] = Math.round(255 * Math.sqrt(Math.min(1, map[y * W + x] / strength[n])));
  });
  await save(sharp(sheet, { raw: { width: W * COLS, height: height * 3, channels: 1 } }), name, { quality });
  return height;
};
const SMALL = 0.55;
// The pictures don't wait for each other: compressing them is most of the work
const saving = Promise.all([saveLight("light.avif", { maps, height: H }, 50), saveLight("light-small.avif", shrink(SMALL), 46)]);

/* ---- Trees and plants: grey light from sky, sun and lamps, and what they cover ---- */
const { width: CW, height: CH, list } = bake.cards;
const tree = await Promise.all(GROUPS.map((name) => load(`card-${name}`)));
const parts = [
  (i) => luma(tree[4], i),
  (i) => luma(tree[5], i),
  (i) => luma(tree[0], i) * 2 + luma(tree[1], i) * 1.4 + luma(tree[2], i) * 2 + luma(tree[3], i) * 1.6,
  (i) => tree[0][i + 3],
];
const plants = parts.map((pick, n) => {
  const map = new Float32Array(CW * CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) map[y * CW + x] = pick((y * CW + x) * 4);
  // Light is stored per needle, not per pixel, so thin tips don't turn dark
  if (n < 3) for (let i = 0; i < map.length; i++) map[i] = tree[0][i * 4 + 3] > 0.02 ? map[i] / tree[0][i * 4 + 3] : 0;
  return map;
});
const glow = plants.map((map, n) => (n === 3 ? 1 : ceiling(map, 0.997)));
const leaves = Buffer.alloc(CW * 2 * CH * 2);
plants.forEach((map, n) => {
  const [ox, oy] = [(n % 2) * CW, Math.floor(n / 2) * CH];
  for (let y = 0; y < CH; y++)
    for (let x = 0; x < CW; x++) leaves[(oy + y) * CW * 2 + ox + x] = Math.round(255 * (n === 3 ? map[y * CW + x] : Math.sqrt(Math.min(1, map[y * CW + x] / glow[n]))));
});
const [[full, small]] = await Promise.all([
  saving,
  save(sharp(leaves, { raw: { width: CW * 2, height: CH * 2, channels: 1 } }), "trees.avif", { quality: 40 }),
]);
const sizes = [
  { height: full, detail: 1 },
  { height: small, detail: SMALL },
];

await copyFile(join(dir, "house.bin"), join(out, "house.bin"));
const round = (value, digits = 4) => Math.round(value * 10 ** digits) / 10 ** digits;
// Browsers keep these files for a month. A new version gets a new address, so an old light map never meets a new house.
const hash = createHash("sha256");
for (const name of ["light.avif", "light-small.avif", "trees.avif", "house.bin"]) hash.update(await readFile(join(out, name)));
const manifest = {
  version: hash.digest("hex").slice(0, 8),
  scale: bake.scale,
  light: { strength: strength.map((v) => round(v)), chroma, sizes },
  trees: {
    width: CW,
    height: CH,
    strength: glow.map((v) => round(v)),
    list: list.map(({ kind, at, right, width, height, x, y, w, h }) => ({
      kind,
      at: at.map((v) => round(v, 3)),
      right: [round(right[0]), round(right[2])],
      size: [round(width, 3), round(height, 3)],
      rect: [x, y, w, h],
    })),
  },
  materials: bake.names.map((name, i) => {
    const { albedo, kind, pattern, coat, rough, emit, group } = bake.mats[i];
    return { name, density: bake.density[i], albedo, kind, pattern, coat, rough, emit, group };
  }),
};
await writeFile(process.argv[3] ? join(out, "house.json") : join(root, "src/components/world/house.json"), `${JSON.stringify(manifest)}\n`);
console.warn(`house.bin: ${Math.round(binary.length / 1024)} KB, strengths ${strength.map((v) => v.toFixed(2)).join(" ")}, trees ${glow.map((v) => v.toFixed(3)).join(" ")}`);
console.warn(`colour picked up: ${chroma.map((c, i) => `${GROUPS[i]} ${c.join("/")}`).join("  ")}`);
