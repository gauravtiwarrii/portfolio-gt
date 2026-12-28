/**
 * The house, in metres. x runs along the front, y is up, z comes towards the
 * lake. The water is the plane y = 0 and the front of the deck is near z = 8.
 *
 * Every shape is a unit box, ball or tapered cylinder under an affine
 * transform, so the path tracer only has three intersection tests.
 */

import { ALL_RULES, bronzeOrders, toGold, toSilver } from "../../src/lib/medallion.ts";

export const GROUPS = ["bronze", "silver", "gold", "path"];

const BOX = 0;
const BALL = 1;
const TUBE = 2;

/** Small seeded generator, so the house comes out the same on every run. */
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 3x3 rotation, rows. Applied as R = Ry * Rx * Rz. */
function rotation(rx = 0, ry = 0, rz = 0) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return [
    [cy * cz + sy * sx * sz, -cy * sz + sy * sx * cz, sy * cx],
    [cx * sz, cx * cz, -sx],
    [-sy * cz + cy * sx * sz, sy * sz + cy * sx * cz, cy * cx],
  ];
}

class Builder {
  constructor(seed) {
    this.prims = [];
    this.lights = [];
    this.mats = [];
    this.rand = mulberry(seed);
    /** Shapes that belong together, like one tree. Empty for the house itself. */
    this.tag = "";
  }

  between(a, b) {
    return a + (b - a) * this.rand();
  }

  pick(list) {
    return list[Math.floor(this.rand() * list.length)];
  }

  material({ albedo = [0.5, 0.5, 0.5], kind = 0, pattern = 0, coat = 0, rough = 0.2, emit = 0, group = 0 }) {
    this.mats.push({ albedo, kind, pattern, coat, rough, emit, group });
    return this.mats.length - 1;
  }

  /** half: half extents. rot: 3x3 rows. */
  shape(type, center, half, rot, mat, taper = 1) {
    const h = half.map((value) => Math.max(value, 1e-4));
    // Inverse of T * R * S is S^-1 * R^T * T^-1.
    const inv = [0, 1, 2].map((i) => {
      const row = [rot[0][i] / h[i], rot[1][i] / h[i], rot[2][i] / h[i]];
      return [...row, -(row[0] * center[0] + row[1] * center[1] + row[2] * center[2])];
    });
    const reach = [0, 1, 2].map((axis) =>
      type === BALL
        ? Math.hypot(rot[axis][0] * h[0], rot[axis][1] * h[1], rot[axis][2] * h[2])
        : Math.abs(rot[axis][0]) * h[0] + Math.abs(rot[axis][1]) * h[1] + Math.abs(rot[axis][2]) * h[2],
    );
    this.prims.push({
      type,
      mat,
      taper,
      inv,
      center,
      half: h,
      rot,
      tag: this.tag,
      min: center.map((c, i) => c - reach[i]),
      max: center.map((c, i) => c + reach[i]),
    });
  }

  box(x0, x1, y0, y1, z0, z1, mat) {
    this.shape(BOX, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2], rotation(), mat);
  }

  block(center, half, rot, mat) {
    this.shape(BOX, center, half, rotation(...rot), mat);
  }

  ball(center, radii, mat, rot = [0, 0, 0]) {
    this.shape(BALL, center, Array.isArray(radii) ? radii : [radii, radii, radii], rotation(...rot), mat);
  }

  post(x, z, y0, y1, r, mat, taper = 1) {
    this.shape(TUBE, [x, (y0 + y1) / 2, z], [r, (y1 - y0) / 2, r], rotation(), mat, taper);
  }

  /** A tapered tube between two points. */
  limb(a, b, r, mat, taper = 1) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(...d);
    const y = d.map((v) => v / len);
    const helper = Math.abs(y[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    const x = norm(cross(helper, y));
    const z = cross(x, y);
    const rot = [0, 1, 2].map((i) => [x[i], y[i], z[i]]);
    this.shape(TUBE, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, len / 2, r], rot, mat, taper);
  }

  /** One-sided rectangle that gives light. n points out of the lit side. */
  panel(center, u, v, radiance, group) {
    this.lights.push({ type: 0, center, u, v, radiance, group });
  }

  bulb(center, radius, radiance, group, mat) {
    this.lights.push({ type: 1, center, u: [radius, 0, 0], v: [0, 0, 0], radiance, group });
    this.ball(center, radius, mat);
  }
}

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (v) => {
  const l = Math.hypot(...v) || 1;
  return v.map((x) => x / l);
};

/** Someone standing, 1.76 m tall, seen from far away. */
function person(s, x, y, z, turn, { coat, legs, skin, hair }, stride = 0) {
  const c = Math.cos(turn);
  const n = Math.sin(turn);
  const at = (lx, ly, lz) => [x + lx * c + lz * n, y + ly, z - lx * n + lz * c];
  s.limb(at(-0.085, 0.02, stride), at(-0.075, 0.86, 0), 0.062, legs, 1.3);
  s.limb(at(0.085, 0.02, -stride), at(0.075, 0.86, 0), 0.062, legs, 1.3);
  s.ball(at(-0.085, 0.045, stride + 0.05), [0.05, 0.045, 0.13], legs, [0, turn, 0]);
  s.ball(at(0.085, 0.045, -stride + 0.05), [0.05, 0.045, 0.13], legs, [0, turn, 0]);
  s.ball(at(0, 1.14, 0), [0.185, 0.36, 0.125], coat, [0, turn, 0]);
  s.ball(at(0, 1.38, 0), [0.225, 0.11, 0.115], coat, [0, turn, 0]);
  s.ball(at(0, 0.88, 0), [0.175, 0.17, 0.125], coat, [0, turn, 0]);
  s.limb(at(-0.215, 1.39, 0), at(-0.255, 1.1, -0.03), 0.052, coat, 0.88);
  s.limb(at(-0.255, 1.1, -0.03), at(-0.19, 0.86, 0.08), 0.045, coat, 0.85);
  s.limb(at(0.215, 1.39, 0), at(0.255, 1.1, -0.03), 0.052, coat, 0.88);
  s.limb(at(0.255, 1.1, -0.03), at(0.19, 0.86, 0.08), 0.045, coat, 0.85);
  s.limb(at(0, 1.42, 0), at(0, 1.56, 0.01), 0.052, skin, 0.95);
  s.ball(at(0, 1.645, 0.015), [0.078, 0.112, 0.095], skin, [0, turn, 0]);
  s.ball(at(0, 1.68, -0.012), [0.084, 0.094, 0.1], hair, [0, turn, 0]);
}

/** A spruce: whorls of boughs that droop and lift at the tip, with feathered sprays along each one. */
function spruce(s, x, y, z, height, spread, mats) {
  const lean = [s.between(-0.018, 0.018), s.between(-0.018, 0.018)];
  const stem = (t) => [x + lean[0] * t * height, y + t * height, z + lean[1] * t * height];
  s.limb(stem(0), stem(0.985), height * 0.0115, mats.bark, 0.12);
  const bare = s.between(0.05, 0.11);
  const whorls = Math.round(height * 2.5);
  for (let w = 0; w < whorls; w++) {
    const t = bare + (1 - bare) * ((w + s.between(-0.3, 0.7)) / whorls);
    if (t <= 0 || t > 0.992) continue;
    const arms = t > 0.86 ? 4 : 5 + Math.floor(s.rand() * 3);
    const start = s.rand() * Math.PI * 2;
    // Slightly rounded cone, never the same length twice
    const reach = spread * (1 - t) ** 0.78 * (0.92 + 0.16 * Math.sin(t * 23 + x)) + 0.1;
    for (let a = 0; a < arms; a++) {
      const angle = start + (a / arms) * Math.PI * 2 + s.between(-0.4, 0.4);
      const long = reach * s.between(0.55, 1.1);
      const sag = s.between(0.28, 0.6) * (1.15 - t);
      const lift = s.between(0.08, 0.26);
      const from = stem(Math.min(0.99, t + s.between(-0.012, 0.012)));
      const dir = [Math.cos(angle), 0, Math.sin(angle)];
      const along = (u) => [from[0] + dir[0] * long * u, from[1] - sag * long * u + lift * long * u * u, from[2] + dir[2] * long * u];
      s.limb(along(0), along(0.55), 0.01 + long * 0.007, mats.bark, 0.6);
      s.limb(along(0.55), along(1), 0.006 + long * 0.004, mats.bark, 0.3);
      const sprays = Math.max(4, Math.round(long / 0.1));
      for (let k = 0; k < sprays; k++) {
        const u = 0.1 + 0.9 * ((k + s.rand()) / sprays);
        const at = along(u);
        const side = k % 2 ? 1 : -1;
        const size = s.between(0.13, 0.25) * (1.25 - 0.75 * u) * (0.7 + Math.min(long, 2.4) * 0.3);
        const heading = angle + side * s.between(0.45, 1.1);
        const tilt = -s.between(0.12, 0.62);
        const c = Math.cos(tilt);
        const d = [Math.cos(heading) * c, Math.sin(tilt), Math.sin(heading) * c];
        s.block(
          [at[0] + d[0] * size, at[1] + d[1] * size, at[2] + d[2] * size],
          [size, s.between(0.01, 0.022), s.between(0.035, 0.07)],
          // Yaw then pitch, so the long side follows d
          [s.between(-0.5, 0.5), -heading, tilt],
          s.rand() < 0.5 ? mats.needles : mats.needles2,
        );
      }
    }
  }
}

/**
 * Eight orders make the trip through the house. They are the sample from
 * src/lib/medallion.ts, cleaned by the same functions, so the crates, the rows
 * on the bench and the height of the bars always agree with the page.
 */
const orders = toSilver(bronzeOrders, ALL_RULES);
const kept = orders.filter((order) => !order.rejected);
const setAside = orders.filter((order) => order.rejected);
const totals = toGold(orders).toSorted((a, b) => a.revenue - b.revenue);

export function buildScene() {
  const s = new Builder(20261228);

  const m = {
    concrete: s.material({ albedo: [0.47, 0.46, 0.44], pattern: 1 }),
    edge: s.material({ albedo: [0.66, 0.65, 0.63] }),
    soffit: s.material({ albedo: [0.6, 0.42, 0.27], pattern: 2 }),
    deck: s.material({ albedo: [0.36, 0.29, 0.23], pattern: 3, coat: 0.6, rough: 0.35 }),
    floor: s.material({ albedo: [0.42, 0.41, 0.39], pattern: 9, coat: 1, rough: 0.16 }),
    ceiling: s.material({ albedo: [0.74, 0.73, 0.71] }),
    wall: s.material({ albedo: [0.62, 0.6, 0.57] }),
    slat: s.material({ albedo: [0.3, 0.19, 0.115], pattern: 4 }),
    chair: s.material({ albedo: [0.52, 0.36, 0.22], pattern: 4 }),
    metal: s.material({ albedo: [0.045, 0.045, 0.048], coat: 1, rough: 0.3 }),
    steel: s.material({ albedo: [0.3, 0.3, 0.31], coat: 1, rough: 0.25 }),
    glass: s.material({ kind: 2 }),
    rail: s.material({ kind: 2 }),
    crateA: s.material({ albedo: [0.52, 0.37, 0.24], pattern: 5 }),
    crateB: s.material({ albedo: [0.36, 0.25, 0.17], pattern: 5 }),
    crateC: s.material({ albedo: [0.62, 0.5, 0.37], pattern: 5 }),
    crateD: s.material({ albedo: [0.2, 0.17, 0.15] }),
    block: s.material({ albedo: [0.68, 0.7, 0.72], pattern: 8 }),
    blockDim: s.material({ albedo: [0.4, 0.43, 0.46], pattern: 8 }),
    gilt: s.material({ albedo: [0.86, 0.74, 0.48], pattern: 10, coat: 1, rough: 0.14 }),
    plinth: s.material({ albedo: [0.7, 0.68, 0.65] }),
    coat: s.material({ albedo: [0.05, 0.055, 0.065] }),
    legs: s.material({ albedo: [0.035, 0.035, 0.04] }),
    skin: s.material({ albedo: [0.42, 0.27, 0.19] }),
    hair: s.material({ albedo: [0.015, 0.013, 0.012] }),
    bark: s.material({ albedo: [0.13, 0.1, 0.08] }),
    needles: s.material({ albedo: [0.055, 0.095, 0.05], kind: 4 }),
    needles2: s.material({ albedo: [0.075, 0.115, 0.055], kind: 4 }),
    rock: s.material({ albedo: [0.2, 0.2, 0.19], pattern: 6 }),
    earth: s.material({ albedo: [0.09, 0.085, 0.06], pattern: 6 }),
    reed: s.material({ albedo: [0.24, 0.23, 0.12], kind: 4 }),
    bulb: s.material({ kind: 1, emit: 46, group: 0 }),
    lineSilver: s.material({ kind: 1, emit: 2.1, group: 1 }),
    coveGold: s.material({ kind: 1, emit: 26, group: 2 }),
    slit: s.material({ kind: 1, emit: 7, group: 3 }),
    strip: s.material({ kind: 1, emit: 5, group: 3 }),
    lamp: s.material({ kind: 1, emit: 16, group: 3 }),
    paper: s.material({ albedo: [0.78, 0.76, 0.72], pattern: 7 }),
    // The gold room has a dark, polished floor, so the bars stand on their own reflection
    slate: s.material({ albedo: [0.105, 0.09, 0.078], pattern: 9, coat: 1, rough: 0.1 }),
  };

  /* Levels */
  const deckTop = 0.95;
  const b = { x0: -15.5, x1: 14, z0: -5.4, z1: 5.2, y0: deckTop, y1: 4.5 };
  const v = { x0: -5.6, x1: 17.4, z0: -5.2, z1: 4.4, y0: 4.92, y1: 8.12 };
  const g = { x0: -3.2, x1: 9.4, z0: -4.6, z1: 3.4, y0: 8.5, y1: 11.7 };

  /** A thin roof or floor plate: pale edge, timber underneath, planks or stone on top. */
  const slab = (x0, x1, z0, z1, y0, y1, top) => {
    s.box(x0, x1, y0 + 0.05, y1 - 0.03, z0, z1, m.edge);
    s.box(x0 + 0.06, x1 - 0.06, y0, y0 + 0.05, z0 + 0.06, z1 - 0.06, m.soffit);
    s.box(x0 + 0.05, x1 - 0.05, y1 - 0.03, y1, z0 + 0.05, z1 - 0.05, top);
  };

  /* Deck on a recessed plinth, floating over a strip of light */
  slab(-21.5, 20.5, -7.4, 8.2, deckTop - 0.36, deckTop, m.deck);
  s.box(-20.2, 19.2, -1, deckTop - 0.36, -5.6, 5.6, m.concrete);
  // A lamp behind a lip washes the underside, so the house floats on its own glow
  s.box(-21.5, 20.5, deckTop - 0.5, deckTop - 0.3, 8.06, 8.2, m.edge);
  s.box(-21.5, -21.36, deckTop - 0.5, deckTop - 0.3, -7.4, 8.2, m.edge);
  s.box(-20.4, 19.4, deckTop - 0.47, deckTop - 0.42, 8.0, 8.05, m.strip);
  for (let i = 0; i < 10; i++) s.panel([-18.4 + i * 3.98, deckTop - 0.44, 7.98], [-1.99, 0, 0], [0, 0.03, 0.008], 36, 3);
  // Two broad steps down to the water
  s.box(-20.2, -16.4, 0.3, 0.42, 8.2, 9.2, m.edge);
  s.box(-20.2, -16.4, 0.58, 0.7, 8.2, 8.75, m.edge);

  /* Plates between the floors */
  slab(-18.6, 20.6, -6.6, 7.0, 4.5, 4.92, m.deck);
  slab(-8.2, 21.2, -6.4, 6.2, 8.12, 8.5, m.deck);
  slab(-6.4, 12.9, -6.0, 5.4, 11.7, 11.98, m.edge);

  /* Glass rooms */
  const room = (r, bays, floor = m.floor, { mullion = 0.05, depth = 0.14 } = {}) => {
    const { x0, x1, z0, z1, y0, y1 } = r;
    // Panes
    s.box(x0, x1, y0, y1, z1 - 0.012, z1 + 0.012, m.glass);
    s.box(x0 - 0.012, x0 + 0.012, y0, y1, z0, z1, m.glass);
    s.box(x1 - 0.012, x1 + 0.012, y0, y1, z0, z1, m.glass);
    // Frames
    for (let i = 0; i <= bays; i++) {
      const x = x0 + ((x1 - x0) * i) / bays;
      s.box(x - mullion / 2, x + mullion / 2, y0, y1, z1 - depth / 2, z1 + depth / 2, m.metal);
    }
    const sides = Math.max(2, Math.round((z1 - z0) / 2.4));
    for (const x of [x0, x1])
      for (let i = 0; i <= sides; i++) {
        const z = z0 + ((z1 - z0) * i) / sides;
        s.box(x - depth / 2, x + depth / 2, y0, y1, z - mullion / 2, z + mullion / 2, m.metal);
      }
    for (const [lo, hi] of [
      [y0, y0 + 0.07],
      [y1 - 0.07, y1],
    ]) {
      s.box(x0, x1, lo, hi, z1 - depth / 2, z1 + depth / 2, m.metal);
      s.box(x0 - depth / 2, x0 + depth / 2, lo, hi, z0, z1, m.metal);
      s.box(x1 - depth / 2, x1 + depth / 2, lo, hi, z0, z1, m.metal);
    }
    s.box(x0, x1, y0, y0 + 0.02, z0, z1, floor);
  };
  room(b, 14);
  room(v, 15);
  room(g, 6, m.slate);

  /* Slim columns set back from the glass */
  for (let x = b.x0 + 4.4; x < b.x1; x += 5.85) s.post(x, 3.7, b.y0, b.y1, 0.11, m.steel);
  for (let x = v.x0 + 2.4; x < v.x1; x += 6.1) s.post(x, 3.7, v.y0, v.y1, 0.1, m.steel);
  for (const x of [g.x0 + 1.9, g.x1 - 1.9]) s.post(x, 2.2, g.y0, g.y1, 0.09, m.steel);

  /* ---- Bronze: what arrived, still in its crates ---- */
  s.box(b.x0, b.x1, b.y0, b.y1, b.z0 - 0.2, b.z0, m.concrete);
  s.box(b.x0, b.x1, b.y1 - 0.03, b.y1, b.z0, b.z1, m.ceiling);
  const crate = () => s.pick([m.crateA, m.crateA, m.crateB, m.crateC, m.crateC, m.crateD]);
  for (const [z, limit, gap] of [
    [-4.2, 3.0, 0.1],
    [-2.4, 2.1, 0.55],
    [-0.4, 1.25, 1.7],
  ]) {
    let x = b.x0 + 0.7;
    while (x < b.x1 - 1.2) {
      if (z > -4 && x > -9.6 && x < -6.6) {
        x = -6.4;
        continue;
      }
      const w = s.between(0.45, 1.35);
      let y = b.y0 + 0.02;
      const top = b.y0 + limit * s.between(0.35, 1);
      let width = w;
      while (y < top) {
        const h = Math.min(s.between(0.28, 0.85), Math.max(0.24, top - y + 0.12));
        const d = s.between(0.32, 0.62);
        s.block(
          [x + w / 2 + s.between(-0.07, 0.07), y + h / 2, z + s.between(-0.16, 0.16)],
          [width / 2, h / 2 - 0.006, d],
          [0, s.between(-0.16, 0.16), 0],
          crate(),
        );
        y += h;
        width = Math.max(0.3, width * s.between(0.62, 1.02));
      }
      x += w + s.between(0.03, gap);
    }
  }
  /** A sheet of paper on the side of a box that faces the lake. The site prints the words on it, in the order they are added here. */
  const label = ([x, y, z], [, , depth], turn, w, h, dy = 0) => {
    const reach = depth + 0.003;
    s.block([x + Math.sin(turn) * reach, y + dy, z + Math.cos(turn) * reach], [w / 2, h / 2, 0.002], [0, turn, 0], m.paper);
  };
  // Today's delivery: eight orders, two of them the same
  for (const [x, z, y, w, h, d, turn, mat] of [
    [-0.15, 1.75, 0, 0.92, 0.6, 0.66, -0.42, m.crateA],
    [1.3, 1.15, 0, 0.84, 0.66, 0.7, -0.72, m.crateC],
    [1.27, 1.17, 0.66, 0.78, 0.56, 0.62, -0.58, m.crateC],
    [-0.12, 1.7, 0.6, 0.74, 0.52, 0.56, -0.66, m.crateB],
    [2.62, 0.72, 0, 1.0, 0.72, 0.72, -0.5, m.crateA],
    [2.75, 1.95, 0, 0.72, 0.5, 0.56, -0.95, m.crateB],
    [2.6, 0.74, 0.72, 0.8, 0.54, 0.6, -0.74, m.crateA],
    [3.98, 1.25, 0, 0.86, 0.62, 0.66, -0.62, m.crateC],
  ]) {
    const at = [x, b.y0 + 0.02 + y + h / 2, z];
    const half = [w / 2, h / 2 - 0.003, d / 2];
    s.block(at, half, [0, turn, 0], mat);
    label(at, half, turn, w * 0.62, h * 0.62);
  }
  // A few loose ones that nobody has filed yet
  for (const [x, z] of [
    [-13.6, 2.1],
    [-12.5, 2.6],
    [2.7, 2.0],
    [8.8, 1.6],
    [9.9, 2.2],
    [12.3, 2.4],
  ]) {
    const loose = [[x, b.y0 + 0.27, z], [s.between(0.24, 0.42), 0.25, s.between(0.24, 0.4)], [0, s.between(-0.6, 0.6), 0], crate()];
    if (x !== 2.7) s.block(...loose);
  }
  // Bare bulbs at uneven heights
  for (let i = 0; i < 13; i++) {
    const x = b.x0 + 1.3 + i * 2.25 + s.between(-0.4, 0.4);
    const z = s.between(-1.6, 2.4);
    const y = b.y1 - s.between(0.55, 1.35);
    s.bulb([x, y, z], 0.075, 60, 0, m.bulb);
    s.post(x, z, y + 0.07, b.y1, 0.008, m.metal);
    s.post(x, z, y + 0.06, y + 0.17, 0.035, m.metal);
  }

  /* ---- Silver: the same things, checked and shelved ---- */
  s.box(v.x0, v.x1, v.y0, v.y1, v.z0 - 0.2, v.z0, m.wall);
  s.box(v.x0, v.x1, v.y1 - 0.03, v.y1, v.z0, v.z1, m.ceiling);
  for (const [z, from, to] of [
    [-4.6, v.x0 + 0.5, v.x1 - 0.5],
    [-1.5, v.x0 + 3.6, v.x1 - 2.4],
  ]) {
    const bay = 1.42;
    const count = Math.floor((to - from) / bay);
    const high = 2.55;
    for (let i = 0; i <= count; i++) {
      const x = from + i * bay;
      s.box(x - 0.02, x + 0.02, v.y0, v.y0 + high, z - 0.24, z + 0.24, m.steel);
      if (i === count) break;
      for (let k = 0; k <= 5; k++) {
        const y = v.y0 + 0.08 + k * 0.49;
        s.box(x, x + bay, y - 0.014, y + 0.014, z - 0.24, z + 0.24, m.steel);
        if (k === 5) break;
        // Same size, same spacing. A few slots are still free.
        for (let j = 0; j < 4; j++) {
          if (s.rand() < 0.1) continue;
          const cx = x + 0.2 + j * 0.34;
          s.box(cx - 0.13, cx + 0.13, y + 0.014, y + 0.36, z - 0.2, z + 0.2, s.rand() < 0.72 ? m.block : m.blockDim);
        }
      }
    }
  }
  // Even lines of light
  for (const z of [-3.1, 0.6, 2.9]) {
    for (let i = 0; i < 7; i++) {
      const x = v.x0 + 1.9 + i * 3.2;
      s.box(x - 1.25, x + 1.25, v.y1 - 0.1, v.y1 - 0.04, z - 0.03, z + 0.03, m.lineSilver);
      s.panel([x, v.y1 - 0.105, z], [1.25, 0, 0], [0, 0, 0.03], 34, 1);
    }
  }
  // A long bench by the glass
  s.box(v.x0 + 5.2, v.x0 + 9.4, v.y0 + 0.7, v.y0 + 0.75, 1.5, 2.5, m.plinth);
  for (const x of [v.x0 + 5.5, v.x0 + 9.1]) s.box(x - 0.03, x + 0.03, v.y0, v.y0 + 0.7, 1.6, 2.4, m.metal);
  // The orders that passed every check, in a row. The others wait beside them, with the reason on the label.
  kept.forEach((_, i) => {
    const half = [0.27, 0.19, 0.2];
    const at = [v.x0 + 5.7 + i * 0.8, v.y0 + 0.75 + half[1], 2.14];
    s.block(at, half, [0, 0, 0], m.block);
    label(at, half, 0, 0.42, 0.28);
  });
  setAside.forEach((_, i) => {
    const half = [0.34, 0.22, 0.27];
    const at = [v.x0 + 10.2 + [0, 0.78, 0.36][i % 3], v.y0 + 0.02 + half[1] + (i > 1 ? 0.44 : 0), 2.3];
    const turn = [-0.1, 0.12, -0.05][i % 3];
    s.block(at, half, [0, turn, 0], [m.crateC, m.crateB, m.crateA][i % 3]);
    label(at, half, turn, 0.48, 0.3);
  });

  /* ---- Gold: almost empty. Three numbers worth reading ---- */
  s.box(g.x0, g.x1, g.y0, g.y1, g.z0 - 0.2, g.z0, m.wall);
  s.box(g.x0, g.x1, g.y1 - 0.03, g.y1, g.z0, g.z1, m.soffit);
  for (let x = g.x0 + 0.1; x < g.x1; x += 0.15) s.box(x - 0.032, x + 0.032, g.y0, g.y1, g.z0, g.z0 + 0.1, m.slat);
  s.box(g.x0 + 0.1, g.x1 - 0.1, g.y1 - 0.16, g.y1 - 0.03, g.z0 + 0.46, g.z0 + 0.52, m.edge);
  s.box(g.x0 + 0.2, g.x1 - 0.2, g.y1 - 0.12, g.y1 - 0.08, g.z0 + 0.34, g.z0 + 0.4, m.coveGold);
  s.panel([(g.x0 + g.x1) / 2, g.y1 - 0.13, g.z0 + 0.36], [(g.x1 - g.x0) / 2 - 0.2, 0, 0], [0, 0, 0.04], 40, 2);
  s.box(g.x0 + 5.3, g.x0 + 11.6, g.y0 + 0.02, g.y0 + 0.2, 0.5, 1.7, m.plinth);
  // One metre for every thousand rupees
  totals.forEach(({ revenue }, i) => {
    const half = [0.5, revenue / 2000, 0.3];
    const at = [g.x0 + 8.45 + (i - (totals.length - 1) / 2) * 1.95, g.y0 + 0.2 + half[1], 1.1];
    s.block(at, half, [0, 0, 0], m.gilt);
    label(at, half, 0, 0.72, 0.44, half[1] - 0.32);
    s.panel([at[0], g.y1 - 0.06, 2.1], [0.11, 0, 0], [0, 0, 0.11], 210, 2);
  });
  for (const x of [g.x0 + 2.2, g.x0 + 4.2]) s.panel([x, g.y1 - 0.06, 1.2], [0.11, 0, 0], [0, 0, 0.11], 95, 2);
  // One low bench
  s.box(g.x0 + 1.1, g.x0 + 3.4, g.y0 + 0.38, g.y0 + 0.46, -1.7, -1.1, m.slat);
  for (const x of [g.x0 + 1.3, g.x0 + 3.2]) s.box(x - 0.04, x + 0.04, g.y0, g.y0 + 0.38, -1.65, -1.15, m.metal);

  /* The shaft that carries everything up, with a slit of light */
  const c = { x0: -10.6, x1: -7.0, z0: -3.4, z1: 1.7, top: 14.6 };
  s.box(c.x0, c.x1, 4.92, c.top, c.z0, c.z1, m.concrete);
  s.box(c.x0, -9.0, deckTop, 4.5, c.z0, c.z1, m.concrete);
  s.box(-8.6, c.x1, deckTop, 4.5, c.z0, c.z1, m.concrete);
  s.box(-9.0, -8.6, deckTop, 4.5, c.z0, c.z1 - 0.5, m.concrete);
  s.box(-8.86, -8.74, 5.1, c.top - 0.5, c.z1 + 0.002, c.z1 + 0.03, m.slit);
  s.panel([-8.8, (5.1 + c.top - 0.5) / 2, c.z1 + 0.035], [0.06, 0, 0], [0, (c.top - 5.6) / 2, 0], 7, 3);
  s.box(-8.86, -8.74, deckTop + 0.1, 4.5, c.z1 - 0.49, c.z1 - 0.46, m.slit);
  s.panel([-8.8, (deckTop + 4.6) / 2, c.z1 - 0.45], [0.06, 0, 0], [0, (4.4 - deckTop) / 2, 0], 7, 3);

  /* Floating stair from the deck to the first terrace */
  const steps = 23;
  for (let i = 0; i < steps; i++) {
    const x = -20.2 + i * 0.29 + 1.2;
    const y = deckTop + ((i + 1) * (4.92 - deckTop)) / (steps + 1);
    s.box(x - 0.17, x + 0.17, y - 0.03, y + 0.03, 5.62, 6.86, m.edge);
  }
  s.limb([-19.1, deckTop + 0.02, 6.24], [-12.4, 4.72, 6.24], 0.07, m.metal);
  for (const z of [5.62, 6.86]) s.limb([-19.2, deckTop + 1.1, z], [-12.5, 5.82, z], 0.018, m.metal);
  for (let i = 0; i <= 6; i++) {
    const x = -19.1 + i * 1.1;
    const y = deckTop + ((x + 19.1) / 6.7) * 3.8;
    s.post(x, 6.86, y, y + 1.12, 0.012, m.metal);
  }

  /* Glass balustrades with a thin top rail */
  const balustrade = (x0, x1, y, z) => {
    s.box(x0, x1, y + 0.06, y + 1.02, z - 0.008, z + 0.008, m.rail);
    s.box(x0, x1, y + 1.02, y + 1.055, z - 0.022, z + 0.022, m.steel);
    for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.max(1, Math.round((x1 - x0) / 2.6))) s.box(x - 0.012, x + 0.012, y, y + 1.02, z - 0.016, z + 0.016, m.steel);
  };
  balustrade(-12.2, 20.4, 4.92, 6.75);
  balustrade(-8.0, 21.0, 8.5, 5.95);

  /* Terrace life: two chairs, a table, planters */
  const chair = (x, y, z, turn) => {
    const cc = Math.cos(turn);
    const sn = Math.sin(turn);
    const at = (lx, ly, lz) => [x + lx * cc + lz * sn, y + ly, z - lx * sn + lz * cc];
    s.block(at(0, 0.36, 0), [0.3, 0.035, 0.32], [-0.12, turn, 0], m.chair);
    s.block(at(0, 0.66, -0.36), [0.3, 0.33, 0.03], [-0.42, turn, 0], m.chair);
    for (const [lx, lz] of [
      [-0.27, 0.28],
      [0.27, 0.28],
      [-0.27, -0.26],
      [0.27, -0.26],
    ])
      s.limb(at(lx, 0, lz), at(lx, 0.36, lz), 0.018, m.metal);
  };
  chair(17.3, deckTop, 6.4, -0.5);
  chair(18.9, deckTop, 6.3, 0.35);
  s.post(18.1, 6.8, deckTop, deckTop + 0.34, 0.2, m.metal);
  chair(12.0, 8.5, 4.5, -0.2);
  for (const [x, y, z, w] of [
    [-16.8, 4.92, 6.0, 1.2],
    [19.4, 4.92, 5.6, 0.9],
    [15.3, 8.5, 5.2, 1.3],
  ]) {
    s.box(x - w, x + w, y, y + 0.42, z - 0.28, z + 0.28, m.concrete);
    s.tag = `plant${x}`;
    for (let i = 0; i < 90 * w; i++) {
      const px = x + s.between(-w, w) * 0.94;
      const pz = z + s.between(-0.24, 0.24);
      const h = s.between(0.22, 0.62);
      s.block([px, y + 0.42 + h * 0.8, pz], [0.012, h, 0.012], [s.between(-0.35, 0.35), 0, s.between(-0.42, 0.42)], s.pick([m.reed, m.needles, m.needles2]));
    }
    s.tag = "";
  }

  /* Someone reading the gold floor, someone out on the deck */
  const clothes = { coat: m.coat, legs: m.legs, skin: m.skin, hair: m.hair };
  s.tag = "person";
  person(s, g.x0 + 11.9, g.y0 + 0.02, 2.1, -0.9, clothes);
  person(s, 1.4, v.y0 + 0.02, 1.4, 1.35, clothes, 0.16);
  person(s, -17.6, deckTop, 7.3, -0.5, clothes);
  s.tag = "";

  /* The path in from the shore */
  s.box(-120, -21.5, 0.62, 0.78, 4.4, 6.3, m.deck);
  s.box(-120, -21.5, 0.5, 0.64, 4.36, 4.46, m.edge);
  s.box(-120, -21.5, 0.5, 0.78, 6.26, 6.34, m.edge);
  for (let x = -24; x > -120; x -= 5.4) {
    for (const z of [4.7, 6.0]) s.post(x, z, -1, 0.62, 0.075, m.metal);
    s.box(x - 0.04, x + 0.04, 0.78, 1.16, 6.12, 6.2, m.metal);
    s.box(x - 0.035, x + 0.035, 1.0, 1.12, 6.2, 6.215, m.lamp);
    s.box(x - 0.035, x + 0.035, 1.0, 1.12, 6.105, 6.12, m.lamp);
    s.panel([x, 1.06, 6.1], [0, 0.05, 0], [0.035, 0, 0], 320, 3);
    s.panel([x, 1.06, 6.22], [0.035, 0, 0], [0, 0.05, 0], 220, 3);
  }

  /* Rocks and pines on the island behind */
  for (let i = 0; i < 80; i++) {
    const x = s.between(12, 50);
    const z = s.between(-22, -8.5);
    const r = s.between(0.7, 2.4);
    s.ball([x, s.between(-0.5, 0.1), z], [r * 1.5, r * s.between(0.38, 0.72), r], m.rock, [s.between(-0.3, 0.3), s.between(0, 3), s.between(-0.3, 0.3)]);
  }
  for (let i = 0; i < 26; i++) {
    const x = s.between(21.2, 29);
    const r = s.between(0.35, 1.25);
    s.ball([x, s.between(-0.25, 0.1), s.between(-7, 5)], [r * 1.4, r * s.between(0.4, 0.75), r], m.rock, [s.between(-0.3, 0.3), s.between(0, 3), s.between(-0.3, 0.3)]);
  }
  s.ball([30, -1.0, -14], [23, 2.0, 8], m.earth);
  const wood = { bark: m.bark, needles: m.needles, needles2: m.needles2 };
  for (const [x, z, h, w] of [
    // The first one stands clear of the name on the roof, seen from where visitors arrive
    [12.4, -17.5, 22.6, 3.3],
    [14.4, -15.5, 19.2, 2.9],
    [17.0, -12.6, 20.6, 3.1],
    [19.8, -14.8, 18.2, 2.8],
    [20.6, -10.4, 15.2, 2.6],
    [23.4, -12.8, 21.4, 3.2],
    [24.6, -7.2, 13.2, 2.5],
    [26.8, -10.6, 17.6, 2.9],
    [30.2, -9.2, 14.6, 2.7],
    [32.6, -13.8, 19.4, 3.1],
    [36.4, -10.8, 15.8, 2.8],
    [39.4, -14.6, 17.2, 2.9],
    [42.6, -11.4, 12.4, 2.5],
    [46.2, -13.2, 10.6, 2.3],
  ]) {
    s.tag = `tree${x}`;
    spruce(s, x, 0.3, z, h, w, wood);
  }
  s.tag = "";
  // Undergrowth and reeds at the waterline
  for (let i = 0; i < 420; i++) {
    const x = 20.9 + Math.pow(s.rand(), 1.4) * 9;
    const h = s.between(0.35, 1.05);
    // The bank is drawn in four strips, front to back
    s.tag = `reed${i % 4}`;
    s.block([x, h * 0.75, s.between(4.5, 8.4) - (x - 21) * 0.35], [0.011, h, 0.011], [s.between(-0.16, 0.16), 0, s.between(-0.2, 0.2)], m.reed);
  }

  return { prims: s.prims, lights: s.lights, mats: s.mats, names: Object.keys(m), groups: GROUPS };
}
