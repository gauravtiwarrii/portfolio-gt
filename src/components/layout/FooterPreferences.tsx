"use client";

import { toggleMotion, toggleTheme, useMotionPreference, useTheme } from "@/hooks/use-preferences";

export function FooterPreferences() {
  const theme = useTheme();
  const motion = useMotionPreference();

  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-line btn-sm" onClick={toggleTheme}>
        {theme === "dark" ? "Light theme" : "Dark theme"}
      </button>
      <button type="button" className="btn btn-line btn-sm" onClick={toggleMotion}>
        {motion === "full" ? "Reduce motion" : "Allow motion"}
      </button>
    </div>
  );
}
