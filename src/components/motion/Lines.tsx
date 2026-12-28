"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "@/hooks/use-preferences";

/** The lines a text was set in, read from the page. */
function readLines(node: Text): string[] {
  const range = document.createRange();
  const lines: string[] = [];
  let top = Number.NaN;
  for (const word of node.data.matchAll(/\S+/g)) {
    range.setStart(node, word.index);
    range.setEnd(node, word.index + word[0].length);
    const box = range.getBoundingClientRect();
    if (Math.abs(box.top - top) < box.height / 2) lines[lines.length - 1] += ` ${word[0]}`;
    else {
      lines.push(word[0]);
      top = box.top;
    }
  }
  return lines;
}

/**
 * A heading whose letters widen as it scrolls into view, see motion.css. The
 * real text keeps its place the whole time. What moves is a copy laid over it,
 * line by line, so no word can jump to another line and nothing below shifts.
 */
export function Lines({ children: text }: { children: string }) {
  const rest = useRef<HTMLSpanElement>(null);
  const [lines, setLines] = useState<readonly string[]>([]);
  const motion = useMotionPreference();

  useEffect(() => {
    const node = rest.current;
    const block = node?.parentElement;
    if (motion !== "full" || !node || !block || !CSS.supports("animation-timeline: view()")) return;
    const measure = () => {
      const now = readLines(node.firstChild as Text);
      setLines((before) => (before.join("\n") === now.join("\n") ? before : now));
    };
    const sizer = new ResizeObserver(measure);
    sizer.observe(block);
    // The real font can break the lines elsewhere without changing the size of the block
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      sizer.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [motion, text]);

  return (
    <span className="lines">
      <span ref={rest} className="lines-rest">
        {text}
      </span>
      {motion === "full" && lines.length ? (
        <span className="lines-open" aria-hidden="true">
          {lines.map((line, index) => (
            <span key={line} data-line={line} style={{ "--i": index } as React.CSSProperties} />
          ))}
        </span>
      ) : null}
    </span>
  );
}
