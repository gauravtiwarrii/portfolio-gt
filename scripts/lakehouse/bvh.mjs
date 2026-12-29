/**
 * A bounding volume hierarchy the shader can walk without a stack. The tree is
 * written out eight times, once per ray octant, so the near child always comes
 * first. A node that is missed jumps to its "skip" index.
 */

const BINS = 16;
const LEAF = 3;

const grow = (box, min, max) => {
  for (let i = 0; i < 3; i++) {
    if (min[i] < box.min[i]) box.min[i] = min[i];
    if (max[i] > box.max[i]) box.max[i] = max[i];
  }
};
const empty = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
const area = ({ min, max }) => {
  const [x, y, z] = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  return x < 0 ? 0 : x * y + y * z + z * x;
};

function build(prims) {
  const order = prims.map((_, i) => i);
  const mid = prims.map(({ min, max }) => [0, 1, 2].map((i) => (min[i] + max[i]) / 2));

  const split = (from, to) => {
    const box = empty();
    const centers = empty();
    for (let i = from; i < to; i++) {
      grow(box, prims[order[i]].min, prims[order[i]].max);
      grow(centers, mid[order[i]], mid[order[i]]);
    }
    const count = to - from;
    if (count <= LEAF) return { box, from, count };

    let best = null;
    for (let axis = 0; axis < 3; axis++) {
      const lo = centers.min[axis];
      const span = centers.max[axis] - lo;
      if (span < 1e-6) continue;
      const bins = Array.from({ length: BINS }, () => ({ box: empty(), n: 0 }));
      const slot = (p) => Math.min(BINS - 1, Math.floor(((mid[p][axis] - lo) / span) * BINS));
      for (let i = from; i < to; i++) {
        const bin = bins[slot(order[i])];
        bin.n++;
        grow(bin.box, prims[order[i]].min, prims[order[i]].max);
      }
      const right = [];
      let run = empty();
      let n = 0;
      for (let i = BINS - 1; i > 0; i--) {
        grow(run, bins[i].box.min, bins[i].box.max);
        n += bins[i].n;
        right[i] = { cost: area(run) * n, n };
      }
      run = empty();
      n = 0;
      for (let i = 0; i < BINS - 1; i++) {
        grow(run, bins[i].box.min, bins[i].box.max);
        n += bins[i].n;
        if (!n || !right[i + 1].n) continue;
        const cost = area(run) * n + right[i + 1].cost;
        if (!best || cost < best.cost) best = { cost, axis, test: (p) => slot(p) <= i };
      }
    }
    if (!best) return { box, from, count };

    const part = order.slice(from, to);
    const left = part.filter(best.test);
    const rest = part.filter((p) => !best.test(p));
    [...left, ...rest].forEach((p, i) => (order[from + i] = p));
    const at = from + left.length;
    return { box, axis: best.axis, kids: [split(from, at), split(at, to)] };
  };

  return { root: split(0, prims.length), order };
}

const WIDTH = 2048;
const texture = (texels) => {
  const height = Math.ceil(texels / WIDTH);
  return { width: WIDTH, height, data: new Float32Array(WIDTH * height * 4) };
};

/** Everything the shader reads, as float textures. */
export function packScene({ prims, lights, mats }) {
  const { root, order } = build(prims);
  // 0 is the house. Every tree and plant has its own number, so it can be drawn alone.
  const tags = ["", ...new Set(prims.map((prim) => prim.tag).filter(Boolean))];

  let size = 0;
  const count = (node) => {
    size++;
    node.kids?.forEach(count);
  };
  count(root);

  const nodes = texture(size * 2 * 8);
  for (let octant = 0; octant < 8; octant++) {
    let cursor = 0;
    const write = (node) => {
      const at = cursor++;
      if (node.kids) {
        const flip = (octant >> node.axis) & 1;
        write(node.kids[flip ? 1 : 0]);
        write(node.kids[flip ? 0 : 1]);
      }
      const o = (octant * size + at) * 8;
      nodes.data.set([...node.box.min, cursor, ...node.box.max, node.kids ? -1 : node.from * 8 + node.count], o);
    };
    write(root);
  }

  const shapes = texture(prims.length * 4);
  order.forEach((p, i) => {
    const { inv, type, mat, taper, tag } = prims[p];
    shapes.data.set([...inv[0], ...inv[1], ...inv[2], type, mat, taper, tags.indexOf(tag)], i * 16);
  });

  const paint = texture(mats.length * 3);
  mats.forEach(({ albedo, kind, pattern, coat, rough, emit, group }, i) => {
    paint.data.set([...albedo, kind, pattern, coat, rough, emit, group, 0, 0, 0], i * 12);
  });

  // Lamps grouped by layer, so each layer can be sampled on its own.
  const sorted = [...lights].sort((a, b) => a.group - b.group);
  const lamps = texture(sorted.length * 4);
  sorted.forEach(({ center, type, u, v, radiance, group }, i) => {
    lamps.data.set([...center, type, ...u, radiance, ...v, group, 0, 0, 0, 0], i * 16);
  });
  const ranges = [0, 1, 2, 3].map((group) => {
    const from = sorted.findIndex((light) => light.group === group);
    return [from, sorted.filter((light) => light.group === group).length];
  });

  return { nodes, shapes, paint, lamps, ranges, tags, nodeCount: size, primCount: prims.length };
}
