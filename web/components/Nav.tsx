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
  const current = LINKS.findIndex(({ href }) => path === href || path.startsWith(`${href}/`));
  return (
    <header className="glass-bar sticky top-0 z-40 border-b border-line">
      <nav aria-label="Main" className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center sm:gap-4 max-sm:pb-2">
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
        <div className="nav-rail order-last w-full sm:order-none sm:flex-1 sm:max-w-md sm:mx-auto">
          <div className="relative flex">
            {current !== -1 && (
              <span aria-hidden className="nav-lens" style={{ width: `${100 / LINKS.length}%`, transform: `translateX(${100 * current}%)` }} />
            )}
            {LINKS.map((l, i) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={current === i ? "page" : undefined}
                className={`relative grid flex-1 min-w-0 place-items-center h-11 sm:h-9 rounded-full text-xs min-[360px]:text-[13px] sm:text-sm font-medium ${current === i ? "text-accent" : "text-muted hover:text-text"}`}
              >
                {l.label}
              </Link>
            ))}
          </div>
        </div>
        <button
          onClick={() => setMode(mode === "dark" ? "light" : "dark")}
          className="theme-switch ml-auto sm:ml-0 size-10 grid place-items-center rounded-full border border-line text-muted hover:text-text hover:bg-subtle"
          aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} theme`}
          title={`Switch to ${mode === "dark" ? "light" : "dark"} theme`}
        >
          {mode === "dark" ? (
            <svg key="sun" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
            </svg>
          ) : (
            <svg key="moon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          )}
        </button>
      </nav>
    </header>
  );
}
