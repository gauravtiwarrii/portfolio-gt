import { describe, expect, it } from "vitest";
import { getCaseStudy } from "@/content/projects";
import { milestones, experience } from "@/data/experience";
import { caseStudyProjects } from "@/data/projects";
import { layoutDiagram, NODE, roundedPath } from "@/lib/diagram";
import { buildTimeline } from "@/lib/timeline";

/** Every corner and end point of a path, read back from the drawing itself. */
function points(path: string): [number, number][] {
  return [...path.matchAll(/([MLQ])([^MLQ]+)/g)].flatMap(([, , numbers = ""]) => {
    const values = numbers.trim().split(/[\s,]+/).map(Number);
    return Array.from({ length: values.length / 2 }, (_, i) => [values[i * 2]!, values[i * 2 + 1]!] as [number, number]);
  });
}

describe.each(caseStudyProjects.map((project) => project.slug))("the %s diagram", (slug) => {
  const diagram = getCaseStudy(slug)!.architecture;
  const layout = layoutDiagram(diagram);

  it("places every node exactly once, inside the drawing", () => {
    expect(layout.nodes.map((node) => node.id).sort()).toEqual(diagram.nodes.map((node) => node.id).sort());
    for (const node of layout.nodes) {
      expect(node.x - NODE.width / 2).toBeGreaterThanOrEqual(0);
      expect(node.x + NODE.width / 2).toBeLessThanOrEqual(layout.width);
      expect(node.y - NODE.height / 2).toBeGreaterThanOrEqual(0);
      expect(node.y + NODE.height / 2).toBeLessThanOrEqual(layout.height);
    }
  });

  it("never stacks two nodes on top of each other", () => {
    for (const a of layout.nodes) {
      for (const b of layout.nodes) {
        if (a.id >= b.id) continue;
        expect(Math.abs(a.x - b.x) >= NODE.width || Math.abs(a.y - b.y) >= NODE.height).toBe(true);
      }
    }
  });

  it("draws no line through a box it doesn't belong to", () => {
    for (const edge of layout.edges) {
      const line = points(edge.path);
      const others = layout.nodes.filter((node) => node.id !== edge.from && node.id !== edge.to);
      for (let i = 1; i < line.length; i += 1) {
        for (let t = 0; t <= 1; t += 0.05) {
          const x = line[i - 1]![0] + (line[i]![0] - line[i - 1]![0]) * t;
          const y = line[i - 1]![1] + (line[i]![1] - line[i - 1]![1]) * t;
          const hit = others.find((n) => Math.abs(n.x - x) < NODE.width / 2 && Math.abs(n.y - y) < NODE.height / 2);
          expect(hit?.id, `${edge.from} to ${edge.to}`).toBeUndefined();
        }
      }
    }
  });
});

describe("layoutDiagram", () => {
  const node = (id: string) => ({ id, label: id, role: "", detail: "" });

  it("reports a node that a column mentions but nobody defined", () => {
    expect(() => layoutDiagram({ title: "T", description: "", columns: [["a"]], nodes: [], edges: [] })).toThrow(/no node called "a"/);
  });

  it("reports an edge to nowhere", () => {
    expect(() =>
      layoutDiagram({ title: "T", description: "", columns: [["a"]], nodes: [node("a")], edges: [{ from: "a", to: "b" }] }),
    ).toThrow(/loose edge/);
  });
});

it("draws a straight line when there is nothing to round", () => {
  expect(roundedPath([[0, 0], [10, 0]])).toBe("M0 0L10 0");
  expect(roundedPath([])).toBe("");
});

describe("the experience timeline", () => {
  const rows = buildTimeline(experience, milestones);

  it("runs from newest to oldest and loses nothing", () => {
    const dates = rows.map((row) => row.at);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(rows).toHaveLength(experience.flatMap((entry) => entry.roles).length + milestones.length);
  });

  it("closes every branch it opens", () => {
    for (const row of rows.filter((item) => item.role)) {
      expect(rows.filter((item) => item.forks.includes(row.lane))).toHaveLength(1);
    }
  });
});
