"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

interface CopyButtonProps {
  value: string;
  /** Accessible name before copying, for example "Copy email address". */
  label: string;
  /** Visible text. Leave out for an icon-only button. */
  children?: React.ReactNode;
  className?: string;
}

export function CopyButton({ value, label, children, className }: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  }

  const copied = state === "copied";

  return (
    <button type="button" onClick={copy} className={className} aria-label={label}>
      <span className="relative grid size-4 place-items-center" aria-hidden="true">
        <Copy
          size={16}
          className={cn(
            "absolute transition duration-200 ease-out",
            copied && "scale-50 opacity-0",
          )}
        />
        <Check
          size={16}
          className={cn(
            "absolute text-green transition duration-200 ease-out",
            !copied && "scale-50 opacity-0",
          )}
        />
      </span>
      {children ? (
        <span aria-hidden="true">
          {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : children}
        </span>
      ) : null}
      <span role="status" className="sr-only">
        {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : ""}
      </span>
    </button>
  );
}
