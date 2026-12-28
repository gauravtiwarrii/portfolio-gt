"use client";

import { CONSENT_OPEN_EVENT } from "@/lib/consent";

export function CookieChoices({ className = "py-1 transition-colors hover:text-fg" }: { className?: string }) {
  return (
    <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(CONSENT_OPEN_EVENT))}>
      Cookie choices
    </button>
  );
}
