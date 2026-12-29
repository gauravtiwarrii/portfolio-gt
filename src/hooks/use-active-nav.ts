"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { mainNav } from "@/data/navigation";

/** The nav item for the section in view, or for the page you're on. */
export function useActiveNav(): string | null {
  const pathname = usePathname();
  const [section, setSection] = useState("top");
  const home = pathname === "/";

  useEffect(() => {
    if (!home) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setSection(entry.target.id);
        }
      },
      // A thin band just above the middle of the screen, so one section wins.
      { rootMargin: "-42% 0px -56% 0px" },
    );
    for (const item of mainNav) {
      const target = document.getElementById(item.id);
      if (target) observer.observe(target);
    }
    return () => observer.disconnect();
  }, [home]);

  if (home) return section;
  return mainNav.find((item) => item.owns?.some((prefix) => pathname.startsWith(prefix)))?.id ?? null;
}
