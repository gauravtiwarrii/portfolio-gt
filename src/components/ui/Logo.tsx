import { cn } from "@/lib/cn";

/**
 * The GT monogram: one line draws the G, and its top edge is also the T's bar.
 * On hover a packet runs the length of the stroke.
 */
export function Logo({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("logo", className)}
      fill="none"
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path d="M28 6H4.5v20H15V16h-5" stroke="currentColor" strokeWidth="3" />
      <path d="M21.5 6v21.5" stroke="currentColor" strokeWidth="3" />
      <path
        className="logo-packet"
        d="M28 6H4.5v20H15V16h-5"
        pathLength="100"
        stroke="var(--accent)"
        strokeWidth="3"
      />
    </svg>
  );
}
