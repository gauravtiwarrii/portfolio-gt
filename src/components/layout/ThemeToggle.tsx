"use client";

import { toggleTheme, useTheme } from "@/hooks/use-preferences";
import { cn } from "@/lib/cn";

/** Both icons are in the markup and CSS picks one, so there is no flash. */
export function ThemeToggle({ className }: { className?: string }) {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={cn("icon-btn tip", className)}
      aria-label={`Switch to ${next} theme`}
      data-tip={next === "light" ? "Light theme" : "Dark theme"}
    >
      <svg className="theme-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
        <mask id="theme-moon">
          <rect width="24" height="24" fill="#fff" />
          <circle className="theme-bite" cx="17.5" cy="7" r="6.5" fill="#000" />
        </mask>
        <circle className="theme-core" cx="12" cy="12" r="8.2" fill="currentColor" mask="url(#theme-moon)" />
        <g className="theme-rays" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round">
          <path d="M12 1.6v2.2M12 20.2v2.2M1.6 12h2.2M20.2 12h2.2M4.65 4.65 6.2 6.2M17.8 17.8l1.55 1.55M4.65 19.35 6.2 17.8M17.8 6.2l1.55-1.55" />
        </g>
      </svg>
    </button>
  );
}
