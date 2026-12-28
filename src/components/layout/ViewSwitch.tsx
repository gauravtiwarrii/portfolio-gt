"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const views = [
  { href: "/", label: "Portfolio" },
  { href: "/hire", label: "Recruiter" },
  { href: "/engineer", label: "Engineer" },
] as const;

/** The same facts, three ways to read them. */
export function ViewSwitch() {
  const pathname = usePathname();
  return (
    <nav aria-label="View" className="view-switch">
      {views.map((view) => (
        <Link key={view.href} href={view.href} aria-current={pathname === view.href ? "page" : undefined}>
          {view.label}
        </Link>
      ))}
    </nav>
  );
}
