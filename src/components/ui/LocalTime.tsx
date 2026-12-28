"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 10_000);
  return () => window.clearInterval(timer);
}

/** The time where I am, so you know if it's a good moment to write. */
export function LocalTime({ timeZone, label }: { timeZone: string; label: string }) {
  const time = useSyncExternalStore(
    subscribe,
    () =>
      new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone }).format(
        new Date(),
      ),
    () => null,
  );

  return (
    <span className="tnum">
      <span className="inline-block min-w-[2.6em]">{time ?? ""}</span> {label}
    </span>
  );
}
