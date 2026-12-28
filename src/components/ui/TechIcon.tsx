import { cn } from "@/lib/cn";

/** A brand mark from the sprite, or the first letter when no official mark is available. */
export function TechIcon({ icon, name, className }: { icon?: string; name: string; className?: string }) {
  if (!icon) {
    return (
      <span className={cn("tech-letter", className)} aria-hidden="true">
        {name.charAt(0)}
      </span>
    );
  }
  return (
    <svg className={cn("size-4 flex-none", className)} fill="currentColor" aria-hidden="true">
      <use href={`/tech-icons.svg#${icon}`} />
    </svg>
  );
}
