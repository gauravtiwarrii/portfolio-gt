"use client";

import { MessageCircleQuestion } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { openOverlay } from "@/lib/overlays";

/** How far the page has to move before it counts as reading on or turning back, in pixels. Thumbs tremble. */
const TURN = 28;

/**
 * On smaller screens the text reaches under this button. So it steps aside while
 * someone reads on, and is back as soon as they turn around or arrive at the end.
 * What stepping aside looks like, and on which screens, is up to layout.css.
 */
export function AssistantLauncher() {
  const button = useRef<HTMLButtonElement>(null);
  const path = usePathname();

  useEffect(() => {
    const node = button.current;
    if (!node) return;
    let away = false;
    let turned = window.scrollY;
    const step = (aside: boolean) => {
      if (aside === away) return;
      away = aside;
      turned = window.scrollY;
      node.toggleAttribute("data-aside", away);
    };
    const move = () => {
      const y = window.scrollY;
      turned = away ? Math.max(turned, y) : Math.min(turned, y);
      step(away ? y > turned - TURN : y > turned + TURN);
      node.toggleAttribute("data-start", y < TURN);
    };
    const rest = () => {
      if (window.scrollY + window.innerHeight > document.documentElement.scrollHeight - 8) step(false);
    };

    // The opening is meant to be seen whole. Where its last floor link ends up in this corner, the button waits above it.
    const key = document.querySelector(".floor-key");
    const link = key?.querySelector("li:last-child");
    const place = () => {
      if (!link) return;
      const box = link.getBoundingClientRect();
      const top = box.top + window.scrollY;
      const bottom = node.offsetTop + node.offsetHeight;
      const under = box.right > node.offsetLeft && top < bottom && top + box.height > node.offsetTop;
      node.style.setProperty("--lift", under ? `${top - bottom - 10}px` : "0px");
    };
    // The link also moves when the text above it wraps differently, which is what a late font does.
    const sizes = new ResizeObserver(place);
    for (const part of key?.parentElement?.children ?? []) sizes.observe(part);

    place();
    move();
    window.addEventListener("scroll", move, { passive: true });
    window.addEventListener("resize", place);
    document.addEventListener("scrollend", rest);
    return () => {
      sizes.disconnect();
      window.removeEventListener("scroll", move);
      window.removeEventListener("resize", place);
      document.removeEventListener("scrollend", rest);
      node.removeAttribute("data-aside");
      node.style.removeProperty("--lift");
    };
  }, [path]);

  return (
    <button
      ref={button}
      type="button"
      className="assistant-launcher tip no-print"
      onClick={() => openOverlay("assistant")}
      aria-haspopup="dialog"
      aria-label="Ask Gaurav: open the assistant"
      data-tip="Ask Gaurav"
    >
      <MessageCircleQuestion size={19} strokeWidth={1.75} aria-hidden="true" />
    </button>
  );
}
