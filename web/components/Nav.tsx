"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { setMode, useMode } from "@/lib/theme";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/live", label: "Live" },
  { href: "/replay", label: "Replay" },
  { href: "/insights", label: "Insights" },
  { href: "/about", label: "Method" },
];

export default function Nav() {
  const path = usePathname();
  const mode = useMode();
  return (
    <header className="sticky top-0 z-40 bg-panel border-b border-line">
      <nav aria-label="Main" className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center sm:gap-5">
        <Link href="/" className="flex h-14 sm:h-17 items-center gap-2 text-xl font-bold tracking-tight">
          <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden>
            <rect width="32" height="32" rx="9" fill="currentColor" className="text-accent" />
            <g fill="none" stroke="var(--accent-fg)" strokeWidth="1.8" strokeLinecap="round">
              <rect x="8" y="5.5" width="16" height="17" rx="4" />
              <path d="M8 15h16M13 9h6M12 22l-3 4m11-4 3 4m-12-1h10M12 19h.1M20 19h.1" />
            </g>
          </svg>
          <span>Rail<span className="text-accent">Pulse</span></span>
        </Link>
        <div className="order-last flex w-full justify-between text-[13px] sm:order-none sm:w-auto sm:mx-auto sm:gap-5 lg:gap-9 sm:text-sm">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={`grid place-items-center min-h-11 sm:h-17 px-0.5 font-medium border-b-2 transition-colors ${active ? "border-accent text-accent" : "border-transparent text-muted hover:text-text"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <button
          onClick={() => setMode(mode === "dark" ? "light" : "dark")}
          className="ml-auto sm:ml-0 size-10 grid place-items-center rounded-full border border-line text-muted hover:text-text hover:bg-subtle"
          aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} theme`}
          title={`Switch to ${mode === "dark" ? "light" : "dark"} theme`}
        >
          {mode === "dark" ? (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          )}
        </button>
      </nav>
    </header>
  );
}
