"use client";

import { useEffect, useState } from "react";
import type { TocEntry } from "@/lib/mdx";

/** Table of contents that follows the reader. Styles show it on wide screens only. */
export function ArticleContents({ entries }: { entries: readonly TocEntry[] }) {
  const [active, setActive] = useState(entries[0]?.id);

  useEffect(() => {
    const headings = entries.map(({ id }) => document.getElementById(id)).filter((heading) => heading !== null);
    const wide = matchMedia("(min-width: 64rem)");
    // Just under the place where a link puts a heading.
    const line = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 48;
    let frame = 0;

    function mark() {
      frame = 0;
      const top = (heading: HTMLElement) => heading.getBoundingClientRect().top;
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      // Headings near the end of the page can't reach the line. There it's the one you chose, or else the last.
      const current = atEnd
        ? (headings.find((heading) => heading.matches(":target") && top(heading) > 0) ?? headings.at(-1))
        : (headings.findLast((heading) => top(heading) <= line) ?? headings[0]);
      if (current) setActive(current.id);
    }
    function follow() {
      if (wide.matches) frame ||= requestAnimationFrame(mark);
    }

    follow();
    addEventListener("scroll", follow, { passive: true });
    addEventListener("resize", follow);
    // At the very end of the page a second link has nowhere left to scroll.
    addEventListener("hashchange", follow);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", follow);
      removeEventListener("resize", follow);
      removeEventListener("hashchange", follow);
    };
  }, [entries]);

  return (
    <nav aria-label="On this page" className="contents-rail">
      <p>On this page</p>
      <ol>
        {entries.map((entry) => (
          <li key={entry.id} data-depth={entry.depth}>
            <a href={`#${entry.id}`} aria-current={entry.id === active ? "location" : undefined}>
              {entry.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
