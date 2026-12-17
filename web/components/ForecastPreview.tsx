import Link from "next/link";
import type { ForecastRow } from "@/lib/model-core";
import { formatDelay } from "./ui";

export default function ForecastPreview({ train, name, station, stationName, delay, rows }: {
  train: string;
  name: string;
  station: string;
  stationName: string;
  delay: number;
  rows: ForecastRow[];
}) {
  return (
    <section className="glass relative rounded-2xl sm:rounded-3xl border -mt-7 sm:-mt-12 px-4 sm:px-7 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted">Example forecast · Day 1</p>
          <h2 className="mt-1 text-lg font-semibold tracking-tight sm:text-xl">
            {name} <span className="text-muted text-sm font-mono ml-1">{train}</span>
          </h2>
        </div>
        <div className="text-sm text-muted">
          <span className="font-medium text-warn">{delay} min late</span> at {stationName} ({station})
        </div>
      </div>
      <ol className="forecast-stops mt-5 grid md:grid-cols-4 tabular-nums">
        {rows.map((r, i) => (
          <li key={r.station} style={{ animationDelay: `${100 + i * 65}ms` }}
            className="group relative grid grid-cols-[1fr_auto] gap-x-2 pl-6 pb-4 last:pb-0 md:block md:pl-0 md:pb-0 md:pt-6">
            <span aria-hidden className="absolute top-2 left-1.5 h-full w-px bg-line group-last:hidden md:w-full md:h-px" />
            <span aria-hidden className="absolute top-0.5 left-0 size-3.5 rounded-full border-[3px] border-accent bg-panel" />
            <div className="text-sm font-medium">{r.stationName} <span className="text-muted text-xs">{r.station}</span></div>
            <div className="text-accent text-lg sm:text-xl font-semibold leading-tight md:mt-1">
              {r.eta.slice(0, 5)} <span className="text-xs font-medium">{formatDelay(r.predictedDelay)}</span>
            </div>
            <p className="col-span-2 text-xs text-muted mt-1">Scheduled {r.scheduled.slice(0, 5)} · Range {r.delayLow} to {r.delayHigh} min</p>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between mt-4 pt-3 gap-2 border-t border-line text-xs text-muted">
        <span>Day 2 · Times in IST · 80% predicted delay range</span>
        <Link href={`/live/${train}`} className="py-1 text-sm font-medium text-accent hover:underline">Track {train} →</Link>
      </div>
    </section>
  );
}
