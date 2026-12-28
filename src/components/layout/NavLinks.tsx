"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { mainNav } from "@/data/navigation";
import { useActiveNav } from "@/hooks/use-active-nav";

/** The name on the left already leads home. Contact is the one thing to press, so it's a button. */
const items = mainNav.filter((item) => item.id !== "top");

export function NavLinks() {
  const active = useActiveNav();
  const list = useRef<HTMLUListElement>(null);

  // Slide the lamp under the active link. Re-measured when fonts land.
  useEffect(() => {
    const node = list.current;
    if (!node) return;
    const place = () => {
      const current = node.querySelector<HTMLElement>("[aria-current]:not(.btn)");
      node.style.setProperty("--ind-o", current ? "1" : "0");
      if (!current) return;
      node.style.setProperty("--ind-x", `${current.offsetLeft}px`);
      node.style.setProperty("--ind-w", `${current.offsetWidth}px`);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(node);
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul ref={list} className="nav-links">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              aria-current={active === item.id ? "location" : undefined}
              className={item.id === "contact" ? "btn btn-solid btn-sm" : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
