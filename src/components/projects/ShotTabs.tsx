"use client";

import { useId, useRef, useState } from "react";
import type { Screenshot } from "@/types";
import { Shot } from "./Shot";

interface ShotTabsProps {
  shots: readonly Screenshot[];
  address: string;
  sizes: string;
  note?: string;
  /** For a page that opens with these screens. */
  priority?: boolean;
}

/** Each caption starts with the name of the screen, which becomes its tab. */
const split = (caption: string) => {
  const [name = "", ...rest] = caption.split(": ");
  const text = rest.join(": ");
  return { name, text: text.charAt(0).toUpperCase() + text.slice(1) };
};

export function ShotTabs({ shots, address, sizes, note, priority }: ShotTabsProps) {
  const id = useId();
  const [active, setActive] = useState(0);
  // The hidden screens wait for the first one instead of competing with it.
  const [ready, setReady] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: React.KeyboardEvent) {
    const last = shots.length - 1;
    const next = {
      ArrowRight: active === last ? 0 : active + 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    show(next);
    tabs.current[next]?.focus();
  }

  function show(index: number) {
    setActive(index);
    setReady(true);
  }

  return (
    <div>
      <div role="tablist" aria-label="Screens" className="tab-strip" onKeyDown={onKeyDown}>
        {shots.map((shot, index) => (
          <button
            key={shot.src}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={index === active}
            tabIndex={index === active ? 0 : -1}
            onClick={() => show(index)}
          >
            {split(shot.caption).name}
          </button>
        ))}
      </div>
      <div className="grid">
        {shots.map((shot, index) => (
          <div
            key={shot.src}
            role="tabpanel"
            id={`${id}-panel-${index}`}
            aria-labelledby={`${id}-tab-${index}`}
            className="tab-panel"
            data-active={index === active}
            inert={index !== active}
          >
            <Shot
              shot={shot}
              address={address}
              sizes={sizes}
              priority={priority && index === 0}
              hold={index > 0 && !ready}
              onLoad={() => setReady(true)}
            />
            <p className="mt-4 text-small text-fg-3">
              {split(shot.caption).text} {note}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
