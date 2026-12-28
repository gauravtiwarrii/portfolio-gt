import { type RefObject, useEffect } from "react";

/**
 * Marks an element while less than the given share of it is in view. The styles
 * in motion.css rest its motion then.
 */
export function useRestOffscreen(ref: RefObject<Element | null>, share = 0) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        node.toggleAttribute("data-resting", !entry.isIntersecting || entry.intersectionRatio < share);
      },
      { threshold: share },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, share]);
}
