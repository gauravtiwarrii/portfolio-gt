import type { Diagram, DiagramEdge, DiagramNode } from "@/types";

/**
 * Pure layout for architecture diagrams. Columns become x positions, nodes are
 * stacked and centred inside them, and edges are routed as rounded orthogonal
 * lines through the gutters so they never cross a box.
 */
export const COLUMN = 240;
export const ROW = 104;
export const NODE = { width: 184, height: 66 };
const PAD = 26;
const RADIUS = 12;

export interface PlacedNode extends DiagramNode {
  column: number;
  /** Centre, in drawing units. */
  x: number;
  y: number;
}

export interface PlacedEdge extends DiagramEdge {
  id: string;
  path: string;
  /** The point its label hangs from. */
  labelAt?: { x: number; y: number };
}

export interface Layout {
  width: number;
  height: number;
  nodes: PlacedNode[];
  edges: PlacedEdge[];
}

type Point = readonly [number, number];

const round = (value: number) => Math.round(value * 10) / 10;

/** Joins points with straight lines and rounds every corner. */
export function roundedPath(points: readonly Point[], radius = RADIUS): string {
  const clean = points.filter(
    (point, index) => index === 0 || point[0] !== points[index - 1]![0] || point[1] !== points[index - 1]![1],
  );
  const [first] = clean;
  if (!first) return "";
  let path = `M${round(first[0])} ${round(first[1])}`;

  for (let index = 1; index < clean.length; index += 1) {
    const from = clean[index - 1]!;
    const at = clean[index]!;
    const to = clean[index + 1];
    if (!to) {
      path += `L${round(at[0])} ${round(at[1])}`;
      break;
    }
    const before = Math.hypot(at[0] - from[0], at[1] - from[1]);
    const after = Math.hypot(to[0] - at[0], to[1] - at[1]);
    const r = Math.min(radius, before / 2, after / 2);
    const start: Point = [at[0] - ((at[0] - from[0]) / before) * r, at[1] - ((at[1] - from[1]) / before) * r];
    const end: Point = [at[0] + ((to[0] - at[0]) / after) * r, at[1] + ((to[1] - at[1]) / after) * r];
    path += `L${round(start[0])} ${round(start[1])}Q${round(at[0])} ${round(at[1])} ${round(end[0])} ${round(end[1])}`;
  }
  return path;
}

export function layoutDiagram(diagram: Diagram): Layout {
  const byId = new Map(diagram.nodes.map((node) => [node.id, node]));
  const rows = Math.max(...diagram.columns.map((column) => column.length));
  const width = diagram.columns.length * COLUMN;
  const loops = diagram.edges.some((edge) => edge.back);

  const placed = new Map<string, PlacedNode>();
  const middle = PAD + (rows * ROW) / 2;
  diagram.columns.forEach((ids, column) => {
    ids.forEach((id, row) => {
      const node = byId.get(id);
      if (!node) throw new Error(`Diagram "${diagram.title}" has no node called "${id}"`);
      placed.set(id, {
        ...node,
        column,
        x: (column + 0.5) * COLUMN,
        y: middle + (row - (ids.length - 1) / 2) * ROW,
      });
    });
  });

  const nodes = [...placed.values()];
  const halfW = NODE.width / 2;
  const halfH = NODE.height / 2;
  let bottom = PAD * 2 + rows * ROW;

  /** True when a horizontal line at y would touch a box in the columns between. */
  const blocked = (y: number, fromColumn: number, toColumn: number) =>
    nodes.some(
      (node) => node.column > fromColumn && node.column < toColumn && Math.abs(node.y - y) < halfH + 10,
    );

  const edges = diagram.edges.map((edge): PlacedEdge => {
    const a = placed.get(edge.from);
    const b = placed.get(edge.to);
    if (!a || !b) throw new Error(`Diagram "${diagram.title}" has a loose edge: ${edge.from} to ${edge.to}`);
    const id = `${edge.from}-${edge.to}`;

    if (edge.back) {
      const depth = Math.max(a.y, b.y) + halfH + 34;
      bottom = Math.max(bottom, depth + 34);
      return {
        ...edge,
        id,
        path: roundedPath([
          [a.x, a.y + halfH],
          [a.x, depth],
          [b.x, depth],
          [b.x, b.y + halfH + 3],
        ]),
        labelAt: { x: (a.x + b.x) / 2, y: depth },
      };
    }

    if (a.column === b.column) {
      const down = b.y > a.y;
      return {
        ...edge,
        id,
        path: roundedPath([
          [a.x, a.y + (down ? halfH : -halfH)],
          [b.x, b.y + (down ? -halfH - 3 : halfH + 3)],
        ]),
      };
    }

    const start: Point = [a.x + halfW, a.y];
    const end: Point = [b.x - halfW - 3, b.y];
    const firstGutter = (a.column + 1) * COLUMN;
    const lastGutter = b.column * COLUMN;

    if (b.column - a.column === 1) {
      return { ...edge, id, path: roundedPath([start, [firstGutter, a.y], [firstGutter, b.y], end]) };
    }

    // Skips at least one column: take the nearest free lane past the boxes.
    const lanes = [b.y, a.y, ...Array.from({ length: rows * 2 + 1 }, (_, step) => middle + ((step - rows) * ROW) / 2)];
    const free = lanes
      .filter((y) => !blocked(y, a.column, b.column))
      .sort((p, q) => Math.abs(p - a.y) + Math.abs(p - b.y) - Math.abs(q - a.y) - Math.abs(q - b.y));
    const lane = free[0] ?? bottom - PAD / 2;
    return {
      ...edge,
      id,
      path: roundedPath([start, [firstGutter, a.y], [firstGutter, lane], [lastGutter, lane], [lastGutter, b.y], end]),
    };
  });

  return { width, height: loops ? bottom : PAD * 2 + rows * ROW, nodes, edges };
}
