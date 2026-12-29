import { cn } from "@/lib/cn";
import type { Project, StatusTone } from "@/types";

const dots: Record<StatusTone, string> = {
  live: "var(--green)",
  beta: "var(--accent)",
  archived: "var(--faint)",
  private: "transparent",
};

export function ProjectStatus({ status, className }: { status: Project["status"]; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-small text-fg-2", className)}>
      <span
        aria-hidden="true"
        className={cn("status-dot", status.tone === "private" && "border border-faint")}
        style={{ "--dot": dots[status.tone] } as React.CSSProperties}
      />
      {status.label}
    </span>
  );
}
