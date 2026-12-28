"use client";

import { Search } from "lucide-react";
import { openOverlay } from "@/lib/overlays";

export function PaletteButton() {
  return (
    <button
      type="button"
      onClick={() => openOverlay("palette")}
      className="palette-btn tip"
      aria-label="Open command palette"
      aria-keyshortcuts="Control+K Meta+K"
      data-tip="Search and commands"
    >
      <Search size={17} aria-hidden="true" />
      <kbd className="shortcut hidden xl:inline-flex" aria-hidden="true" />
    </button>
  );
}
