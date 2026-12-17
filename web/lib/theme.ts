"use client";

import { useSyncExternalStore } from "react";

import { THEMES, type ChartTheme, type Mode } from "./theme-tokens";

export type { ChartTheme, Mode };

function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const getMode = (): Mode => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

export function useMode(): Mode {
  return useSyncExternalStore(subscribe, getMode, () => "light");
}

export function useChartTheme(): ChartTheme {
  return THEMES[useMode()];
}

export function setMode(mode: Mode) {
  document.documentElement.dataset.theme = mode;
  try {
    localStorage.setItem("theme", mode);
  } catch {
    // Storage can be unavailable (private mode); the choice then lasts for this page only.
  }
}
