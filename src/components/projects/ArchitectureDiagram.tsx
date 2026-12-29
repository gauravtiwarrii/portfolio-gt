"use client";

import { useId, useMemo, useRef, useState } from "react";
import { useRestOffscreen } from "@/hooks/use-rest-offscreen";
import { cn } from "@/lib/cn";
import { layoutDiagram, NODE } from "@/lib/diagram";
import type { Diagram } from "@/types";

interface ArchitectureDiagramProps {
  diagram: Diagram;
  /** Node to open first. Defaults to the first one. */
  initial?: string;
  className?: string;
}

/**
 * Select a part to see what it does and which data passes through it. Wide
 * containers get the drawing. Narrow ones get the same parts as a stack.
 */
export function ArchitectureDiagram({ diagram, initial, className }: ArchitectureDiagramProps) {
  const id = useId();
  const figure = useRef<HTMLElement>(null);
  useRestOffscreen(figure);
  const layout = useMemo(() => layoutDiagram(diagram), [diagram]);
  const [selected, setSelected] = useState(initial ?? diagram.columns[0]?.[0] ?? "");
  const names = useMemo(() => new Map(diagram.nodes.map((node) => [node.id, node.label])), [diagram]);

  const node = diagram.nodes.find((item) => item.id === selected);
  const touches = (edge: { from: string; to: string }) => edge.from === selected || edge.to === selected;
  const incoming = diagram.edges.filter((edge) => edge.to === selected).map((edge) => names.get(edge.from));
  const outgoing = diagram.edges.filter((edge) => edge.from === selected).map((edge) => names.get(edge.to));
  // Lit edges are drawn last, so nothing crosses over them.
  const edges = [...layout.edges].sort((a, b) => Number(touches(a)) - Number(touches(b)));

  return (
    <figure ref={figure} className={cn("diagram", className)}>
      <figcaption className="sr-only">
        {diagram.title}. {diagram.description}
      </figcaption>

      <div className="diagram-wide" style={{ aspectRatio: `${layout.width} / ${layout.height}` }}>
        <svg viewBox={`0 0 ${layout.width} ${layout.height}`} aria-hidden="true" className="absolute inset-0 size-full">
          <defs>
            {(["rest", "lit"] as const).map((state) => (
              <marker
                key={state}
                id={`${id}-${state}`}
                viewBox="0 0 8 8"
                refX="7"
                refY="4"
                markerWidth="7"
                markerHeight="7"
                orient="auto-start-reverse"
              >
                <path d="M1 1l6 3-6 3" className={state === "lit" ? "diagram-tip-lit" : "diagram-tip"} />
              </marker>
            ))}
          </defs>
          {edges.map((edge) => {
            const lit = touches(edge);
            return (
              <g key={edge.id}>
                <path
                  d={edge.path}
                  className={cn("diagram-edge", lit && "is-lit")}
                  strokeDasharray={edge.dashed ? "5 5" : undefined}
                  markerEnd={`url(#${id}-${lit ? "lit" : "rest"})`}
                />
                {lit ? <path d={edge.path} pathLength="100" className="packet stroke-accent" /> : null}
              </g>
            );
          })}
        </svg>
        {/* Outside the drawing, so the text keeps a readable size when the drawing shrinks. */}
        {edges.map((edge) =>
          edge.label && edge.labelAt ? (
            <span
              key={edge.id}
              aria-hidden="true"
              className={cn("diagram-label", touches(edge) && "is-lit")}
              style={{
                left: `${(edge.labelAt.x / layout.width) * 100}%`,
                top: `${(edge.labelAt.y / layout.height) * 100}%`,
              }}
            >
              {edge.label}
            </span>
          ) : null,
        )}
        {layout.nodes.map((item) => (
          <button
            key={item.id}
            type="button"
            className="diagram-node"
            data-tone={item.tone ?? "neutral"}
            aria-pressed={item.id === selected}
            onClick={() => setSelected(item.id)}
            style={{
              left: `${(item.x / layout.width) * 100}%`,
              top: `${(item.y / layout.height) * 100}%`,
              width: `${(NODE.width / layout.width) * 100}%`,
              height: `${(NODE.height / layout.height) * 100}%`,
            }}
          >
            <span className="diagram-name">{item.label}</span>
            <span className="diagram-role">{item.role}</span>
          </button>
        ))}
      </div>

      <ol className="diagram-stack">
        {diagram.columns.map((ids) => (
          <li key={ids.join()}>
            {ids.map((nodeId) => {
              const item = diagram.nodes.find((candidate) => candidate.id === nodeId);
              return item ? (
                <button
                  key={item.id}
                  type="button"
                  className="diagram-node"
                  data-tone={item.tone ?? "neutral"}
                  aria-pressed={item.id === selected}
                  onClick={() => setSelected(item.id)}
                >
                  <span className="diagram-name">{item.label}</span>
                  <span className="diagram-role">{item.role}</span>
                </button>
              ) : null;
            })}
          </li>
        ))}
      </ol>

      {node ? (
        <div className="diagram-detail" aria-live="polite">
          <p className="diagram-detail-name" data-tone={node.tone ?? "neutral"}>
            {node.label}
          </p>
          <p className="text-fg-2">{node.detail}</p>
          <p className="text-small text-fg-3">
            {[
              incoming.length ? `Receives from ${incoming.join(", ")}.` : null,
              outgoing.length ? `Sends to ${outgoing.join(", ")}.` : null,
            ]
              .filter(Boolean)
              .join(" ")}
          </p>
        </div>
      ) : null}
    </figure>
  );
}
