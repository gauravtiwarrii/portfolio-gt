"use client";

import { Search } from "lucide-react";
import { openOverlay } from "@/lib/overlays";

export function PaletteSearch() {
  return (
    <button type="button" className="btn btn-quiet btn-lg" onClick={() => openOverlay("palette")}>
      <Search size={17} aria-hidden="true" /> Search the site
    </button>
  );
}
