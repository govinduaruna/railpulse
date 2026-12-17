"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { TrainSummary } from "@/lib/catalog";

export default function TrainSearch({ trains }: { trains: TrainSummary[] }) {
  const router = useRouter();
  const list = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const term = query.trim().toLowerCase();
  const results = trains.filter((t) => `${t.number} ${t.name} ${t.stops}`.toLowerCase().includes(term));

  function select(train?: TrainSummary) {
    if (!train) {
      input.current?.focus();
      setOpen(true);
      return;
    }
    setOpen(false);
    router.push(`/live/${train.number}`);
  }

  return (
    <form
      role="search"
      className="relative w-full max-w-xl"
      onSubmit={(event) => { event.preventDefault(); select(term ? results[active] : undefined); }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
    >
      <div className="flex items-center gap-2 sm:gap-3 rounded-xl border border-line bg-panel pl-3 sm:pl-4 p-1.5 shadow-sm focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/10">
        <svg width="20" height="20" viewBox="0 0 24 24" className="text-muted shrink-0" aria-hidden>
          <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m20 20-5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          ref={input}
          value={query}
          type="search"
          role="combobox"
          aria-label="Search trains by number, name or station"
          aria-autocomplete="list"
          aria-expanded={open && results.length > 0}
          aria-controls={list}
          aria-activedescendant={open && results[active] ? `${list}-${active}` : undefined}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Train or station"
          className="flex-1 min-w-0 py-2 placeholder:text-muted focus-visible:!outline-none"
          onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true); }}
          onClick={() => setOpen(true)}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              setOpen(false);
            }
            if (!results.length || !["ArrowDown", "ArrowUp"].includes(event.key)) return;
            event.preventDefault();
            const next = open ? (active + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length : 0;
            setOpen(true);
            setActive(next);
            document.getElementById(`${list}-${next}`)?.scrollIntoView({ block: "nearest" });
          }}
        />
        <button type="submit" className="shrink-0 rounded-lg px-4 sm:px-5 min-h-11 bg-accent text-accent-fg font-semibold text-sm hover:opacity-90">
          Track
        </button>
      </div>
      {open && (
        <div className="absolute z-30 mt-2 w-full panel p-1.5 max-h-[min(20rem,42dvh)] overflow-auto overscroll-contain shadow-lg">
          {!results.length && <p className="text-sm text-muted p-3" role="status">No matching train. Try a different number or station.</p>}
          <ul id={list} role="listbox" aria-label="Matching trains">
            {results.map((t, i) => (
              <li key={t.number} id={`${list}-${i}`} role="option" aria-selected={i === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(t)}
                className={`cursor-pointer px-3 py-2.5 rounded-lg flex items-center gap-3 hover:bg-subtle ${i === active ? "bg-accent/10" : ""}`}>
                <span className="font-mono text-accent text-sm">{t.number}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{t.name}</span>
                  <span className="block text-xs text-muted truncate">{t.originName} → {t.destinationName}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}
