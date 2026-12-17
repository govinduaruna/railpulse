// Theme tokens shared by server and client code. Keep in sync with app/globals.css.

export type Mode = "light" | "dark";

/** Mirrors the CSS variables in app/globals.css so canvas charts can use the same palette. */
export const THEMES = {
  light: {
    text: "#111827",
    muted: "#6b7280",
    line: "#e5e7eb",
    grid: "#f0f1f3",
    surface: "#ffffff",
    accent: "#2563eb",
    accentSoft: "rgba(37,99,235,0.12)",
    ok: "#15803d",
    warn: "#b45309",
    bad: "#b91c1c",
    scheduled: "#9ca3af",
    carry: "#4b5563",
    historical: "#a8a29e",
    heat: ["#f3f4f6", "#d1d5db", "#9ca3af", "#6b7280", "#374151", "#111827"],
  },
  dark: {
    text: "#e6e8eb",
    muted: "#9aa1ab",
    line: "#2a2e35",
    grid: "#1f2329",
    surface: "#15171b",
    accent: "#5b9cff",
    accentSoft: "rgba(91,156,255,0.18)",
    ok: "#4ade80",
    warn: "#fbbf24",
    bad: "#f87171",
    scheduled: "#6b7280",
    carry: "#c4c9d0",
    historical: "#8a8f98",
    heat: ["#1b1e23", "#2f343c", "#4b525d", "#6b7380", "#9aa1ab", "#e6e8eb"],
  },
} as const;

export type ChartTheme = (typeof THEMES)[Mode];

/** Muted, print-friendly categorical palette (identical in both themes). */
export const CATEGORY_PALETTE: Record<string, string> = {
  Rajdhani: "#4e79a7",
  Shatabdi: "#59a14f",
  "Vande Bharat": "#b07aa1",
  Duronto: "#9c755f",
  "Superfast/Mail/Express": "#8c8c8c",
};

/** Runs before first paint (inlined in the root layout) to avoid a flash of the wrong theme. */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem('theme');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})();`;
