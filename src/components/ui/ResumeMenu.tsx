"use client";

import { ArrowDownToLine, ChevronDown, FileText } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { resumeFileName, resumes } from "@/data/profile";
import { cn } from "@/lib/cn";

/** Two resumes, one button. Closes on Escape, on blur and on outside clicks. */
export function ResumeMenu({ className, size = "lg" }: { className?: string; size?: "lg" | "md" }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      trigger.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={root} className={cn("resume-menu", className)}>
      <button
        ref={trigger}
        type="button"
        className={cn("btn btn-line w-full", size === "lg" && "btn-lg")}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((value) => !value)}
      >
        Download Resume
        <ChevronDown
          size={17}
          aria-hidden="true"
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      <ul
        id={id}
        hidden={!open}
        className="absolute top-[calc(100%+0.5rem)] left-0 z-30 w-[min(20rem,calc(100vw-2.5rem))] rounded-3 bg-surface p-1.5 shadow-3"
      >
        {resumes.map((resume) => (
          <li key={resume.id}>
            <a
              href={resume.href}
              download={resumeFileName(resume)}
              onClick={() => setOpen(false)}
              className="group flex items-center gap-3 rounded-2 px-3 py-2.5 transition-colors hover:bg-surface-2"
            >
              <FileText size={18} className="flex-none text-fg-3" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-medium text-fg">{resume.short}</span>
                <span className="block text-small text-fg-3">{resume.description}</span>
              </span>
              <ArrowDownToLine
                size={16}
                aria-hidden="true"
                className="flex-none text-fg-3 transition-colors group-hover:text-fg"
              />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
