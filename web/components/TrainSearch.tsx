"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { TrainSummary } from "@/lib/catalog";
import { CATEGORY_COLORS } from "./ui";

/** Type-ahead search over the 53 modelled trains; Enter opens the live tracker. */
export default function TrainSearch({ trains, autoFocus = false }: { trains: TrainSummary[]; autoFocus?: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return trains.slice(0, 8);
    return trains
      .filter((t) => `${t.number} ${t.name} ${t.originName} ${t.destinationName} ${t.origin} ${t.destination}`.toLowerCase().includes(s))
      .slice(0, 8);
  }, [q, trains]);

  const go = (t?: TrainSummary) => t && router.push(`/live/${t.number}`);

  return (
    <div className="relative w-full max-w-xl">
      <div className="panel flex items-center gap-3 px-4 py-3 rounded-lg focus-within:border-accent">
        <svg width="18" height="18" viewBox="0 0 24 24" className="text-accent shrink-0" aria-hidden>
          <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          autoFocus={autoFocus}
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, results.length - 1));
            if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
            if (e.key === "Enter") go(results[active]);
          }}
          placeholder="Train number, name or station — e.g. 12951, Rajdhani, NDLS"
          aria-label="Search trains"
          className="bg-transparent outline-none w-full placeholder:text-muted/70"
        />
        <kbd className="hidden sm:inline text-[10px] font-mono text-muted border border-line rounded px-1.5 py-0.5">ENTER</kbd>
      </div>
      {open && results.length > 0 && (
        <ul className="absolute z-30 mt-2 w-full panel p-2 max-h-96 overflow-auto" role="listbox">
          {results.map((t, i) => (
            <li key={t.number}>
              <button
                onMouseDown={() => go(t)}
                onMouseEnter={() => setActive(i)}
                className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-3 ${i === active ? "bg-accent/10" : ""}`}
              >
                <span className="font-mono text-accent text-sm w-14">{t.number}</span>
                <span className="flex-1 min-w-0">
                  <span className="block truncate">{t.name}</span>
                  <span className="block text-xs text-muted truncate">
                    {t.originName} → {t.destinationName}
                  </span>
                </span>
                <span className="w-2 h-2 rounded-full" style={{ background: CATEGORY_COLORS[t.category] }} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
