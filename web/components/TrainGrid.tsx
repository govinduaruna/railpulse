"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { TrainSummary } from "@/lib/catalog";
import { CATEGORY_COLORS } from "./ui";

const SORTS = {
  number: (a: TrainSummary, b: TrainSummary) => a.number.localeCompare(b.number),
  punctual: (a: TrainSummary, b: TrainSummary) => b.onTimePct - a.onTimePct,
  late: (a: TrainSummary, b: TrainSummary) => b.meanDelay - a.meanDelay,
  longest: (a: TrainSummary, b: TrainSummary) => b.km - a.km,
};

export default function TrainGrid({ trains }: { trains: TrainSummary[] }) {
  const [cat, setCat] = useState<string>("All");
  const [sort, setSort] = useState<keyof typeof SORTS>("number");
  const cats = ["All", ...Object.keys(CATEGORY_COLORS)];
  const shown = useMemo(
    () => trains.filter((t) => cat === "All" || t.category === cat).sort(SORTS[sort]),
    [trains, cat, sort],
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`px-3 py-1.5 rounded-md text-xs border transition ${cat === c ? "border-text bg-text text-bg font-medium" : "border-line text-muted hover:text-text"}`}
          >
            {c}
          </button>
        ))}
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as keyof typeof SORTS)}
          className="ml-auto bg-subtle border border-line rounded-full px-3 py-1.5 text-xs outline-none"
          aria-label="Sort trains"
        >
          <option value="number">Sort: train number</option>
          <option value="punctual">Sort: most punctual</option>
          <option value="late">Sort: most delayed</option>
          <option value="longest">Sort: longest route</option>
        </select>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {shown.map((t) => (
          <Link
            key={t.number}
            href={`/live/${t.number}`}
            className="group panel p-4 hover:border-muted transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-accent">{t.number}</span>
              <span className="text-xs text-muted">
                {t.category}
              </span>
            </div>
            <div className="mt-1 font-medium truncate">{t.name}</div>
            <div className="text-xs text-muted truncate">
              {t.originName} → {t.destinationName}
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-subtle overflow-hidden">
              <div className="h-full rounded-full bg-accent" style={{ width: `${t.onTimePct}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted font-mono">
              <span>{t.onTimePct}% on time</span>
              <span>{Math.round(t.km)} km</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
