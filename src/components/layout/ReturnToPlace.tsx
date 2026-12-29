"use client";

import { useEffect } from "react";

/**
 * Makes Back return to where you were. Two things get in the way on a page with
 * smooth scrolling and section links: the browser glides through the whole page
 * to get there, and an address that ends in #work wins over the old position.
 */
export function ReturnToPlace() {
  useEffect(() => {
    const root = document.documentElement;
    let timer = 0;

    const jump = () => {
      root.style.scrollBehavior = "auto";
      window.clearTimeout(timer);
      timer = window.setTimeout(() => root.style.removeProperty("scroll-behavior"), 800);
    };

    // Firefox scrolls to the old position straight after this event, going by the last layout
    // it knows. Asking for the height once the router has drawn the page gives it the new one,
    // and the jump above counts too. The timer puts this behind the router's own listener.
    const layOut = () => void root.offsetHeight;
    const last = window.setTimeout(() => window.addEventListener("popstate", layOut));

    // Once you've scrolled away from a section, the address stops naming it.
    // Passing null lets the router take note; passing the old state would skip it.
    const forgetSection = () => {
      const section = location.hash && document.getElementById(location.hash.slice(1));
      if (!section || Math.abs(section.getBoundingClientRect().top) < innerHeight / 2) return;
      history.replaceState(null, "", location.pathname + location.search);
    };

    window.addEventListener("popstate", jump);
    document.addEventListener("scrollend", forgetSection);
    // For anyone who scrolled before this script was ready.
    document.addEventListener("pointerdown", forgetSection);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(last);
      window.removeEventListener("popstate", jump);
      window.removeEventListener("popstate", layOut);
      document.removeEventListener("scrollend", forgetSection);
      document.removeEventListener("pointerdown", forgetSection);
    };
  }, []);

  return null;
}
