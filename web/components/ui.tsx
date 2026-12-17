import type { ReactNode } from "react";
import { CATEGORY_PALETTE } from "@/lib/theme-tokens";

export const CATEGORY_COLORS = CATEGORY_PALETTE;

/** Semantic delay color as a CSS variable (for HTML and SVG, which resolve CSS variables). */
export function delayColor(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "var(--muted)";
  if (minutes <= 15) return "var(--ok)";
  if (minutes <= 60) return "var(--warn)";
  return "var(--bad)";
}

export function formatDelay(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return "—";
  if (minutes <= 0) return minutes === 0 ? "On time" : `${-minutes}m early`;
  if (minutes < 60) return `+${minutes}m`;
  return `+${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function Panel({ children, className = "", title, kicker, actions }: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  kicker?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={`panel p-4 sm:p-6 ${className}`}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div>
            {kicker && <div className="text-xs font-medium text-muted">{kicker}</div>}
            {title && <h3 className="text-base font-semibold mt-0.5">{title}</h3>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Badge({ children, color, tone = "neutral" }: { children: ReactNode; color?: string; tone?: "neutral" | "accent" }) {
  return (
    <span
      className={`inline-flex shrink-0 self-start items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium border ${
        tone === "accent" ? "border-accent/30 text-accent bg-accent/5" : "border-line text-muted bg-subtle"
      }`}
    >
      {color && <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  );
}

export function PageHeader({ kicker, title, children }: { kicker: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="pt-6 sm:pt-10 pb-5 sm:pb-7">
      <div className="text-sm font-medium text-accent">{kicker}</div>
      <h1 className="mt-1.5 text-[1.65rem] leading-tight sm:text-4xl font-semibold tracking-tight text-balance">{title}</h1>
      {children && <div className="mt-2 text-sm sm:text-base text-muted max-w-3xl leading-relaxed">{children}</div>}
    </div>
  );
}
