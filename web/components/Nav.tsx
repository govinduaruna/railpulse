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
    <header className="sticky top-0 z-40 bg-bg/85 backdrop-blur border-b border-line">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden>
            <rect x="1" y="1" width="30" height="30" rx="7" style={{ fill: "var(--accent)" }} />
            <path d="M7 19 L12 19 L14.5 11 L18 23 L20.5 15 L25 15" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          RailPulse
        </Link>
        <div className="flex gap-1 overflow-x-auto text-sm">
          {LINKS.map((l) => {
            const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`px-3 py-1.5 rounded-md whitespace-nowrap transition-colors ${active ? "bg-subtle text-text font-medium" : "text-muted hover:text-text"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </div>
        <button
          onClick={() => setMode(mode === "dark" ? "light" : "dark")}
          className="ml-auto w-9 h-9 grid place-items-center rounded-md border border-line text-muted hover:text-text hover:bg-subtle"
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
