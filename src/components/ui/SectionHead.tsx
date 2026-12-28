import { Lines } from "@/components/motion/Lines";
import { cn } from "@/lib/cn";

interface SectionHeadProps {
  title: React.ReactNode;
  children?: React.ReactNode;
  /** A link or control on the far side of the heading. */
  action?: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
}

export function SectionHead({ title, children, action, as: Tag = "h2", className }: SectionHeadProps) {
  return (
    <header className={cn("flex flex-wrap items-end justify-between gap-x-12 gap-y-5", className)}>
      <div className="max-w-[56rem]">
        <Tag className="text-display">{Tag === "h2" && typeof title === "string" ? <Lines>{title}</Lines> : title}</Tag>
        {children ? <p className="mt-5 max-w-[38rem] text-lead text-fg-2">{children}</p> : null}
      </div>
      {action}
    </header>
  );
}
