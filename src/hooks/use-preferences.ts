"use client";

import { useSyncExternalStore } from "react";
import {
  MOTION_KEY,
  PREFERENCE_EVENT,
  THEME_KEY,
  type Motion,
  type Theme,
} from "@/lib/preferences";
import { site } from "@/lib/site";

const root = () => document.documentElement;

function readStored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked. The choice still applies to this visit.
  }
}

function announce() {
  window.dispatchEvent(new Event(PREFERENCE_EVENT));
}

function applyTheme(theme: Theme) {
  root().dataset.theme = theme;
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = site.themeColor[theme];
  });
  announce();
}

function subscribe(onChange: () => void) {
  const scheme = matchMedia("(prefers-color-scheme: light)");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  // Follow the system until the visitor makes a choice of their own.
  const onScheme = () => {
    const theme = scheme.matches ? "light" : "dark";
    if (!readStored(THEME_KEY) && theme !== getTheme()) applyTheme(theme);
  };
  const onMotion = () => {
    const next = motion.matches ? "reduce" : "full";
    if (!readStored(MOTION_KEY) && next !== getMotion()) {
      root().dataset.motion = next;
      announce();
    }
  };

  window.addEventListener(PREFERENCE_EVENT, onChange);
  scheme.addEventListener("change", onScheme);
  motion.addEventListener("change", onMotion);
  // The system may have changed between first paint and now.
  onScheme();
  onMotion();
  return () => {
    window.removeEventListener(PREFERENCE_EVENT, onChange);
    scheme.removeEventListener("change", onScheme);
    motion.removeEventListener("change", onMotion);
  };
}

export function getTheme(): Theme {
  return root().dataset.theme === "light" ? "light" : "dark";
}

export function getMotion(): Motion {
  return root().dataset.motion === "full" ? "full" : "reduce";
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, getTheme, () => "dark" as const);
}

/** "reduce" on the server and during hydration, so nothing moves too early. */
export function useMotionPreference(): Motion {
  return useSyncExternalStore(subscribe, getMotion, () => "reduce" as const);
}

export function setTheme(theme: Theme) {
  store(THEME_KEY, theme);

  if (getMotion() !== "full" || !document.startViewTransition) {
    applyTheme(theme);
    return;
  }

  root().dataset.themeSwitching = "";
  const transition = document.startViewTransition(() => {
    root().dataset.themeLanding = "";
    applyTheme(theme);
  });
  void transition.finished.finally(() => {
    delete root().dataset.themeSwitching;
    delete root().dataset.themeLanding;
  });
}

export function toggleTheme() {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function setMotion(motion: Motion) {
  store(MOTION_KEY, motion);
  root().dataset.motion = motion;
  announce();
}

export function toggleMotion() {
  setMotion(getMotion() === "full" ? "reduce" : "full");
}
