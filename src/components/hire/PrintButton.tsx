"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" className="btn btn-line" onClick={() => window.print()}>
      <Printer size={16} aria-hidden="true" />
      <span>
        Print<span className="max-sm:hidden"> or save as PDF</span>
      </span>
    </button>
  );
}
