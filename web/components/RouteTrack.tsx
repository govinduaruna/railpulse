"use client";

import { useState } from "react";
import type { LiveStation } from "@/lib/live-map";
import { delayColor, formatDelay } from "./ui";

/** Route strip scaled by distance, with the train's (live or estimated) position. */
export default function RouteTrack({ stations, km, fraction, moving }: {
  stations: LiveStation[];
  km: number;
  fraction: number;
  moving: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 1000;
  const pad = 30;
  const x = (k: number) => pad + (k / km) * (W - 2 * pad);
  const progress = Math.min(1, Math.max(0, fraction));
  const trainX = pad + progress * (W - 2 * pad);
  const labelEvery = Math.max(1, Math.ceil(stations.length / 14));
  const h = hover === null ? null : stations[hover];
  const delayOf = (s: LiveStation) => s.actualDelay ?? s.predictedDelay;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} 110`} className="w-full h-auto select-none" role="img" aria-label="Route progress">
        <line x1={pad} x2={W - pad} y1={44} y2={44} strokeWidth="2" strokeLinecap="round" style={{ stroke: "var(--line)" }} />
        <line className="route-progress" x1={pad} x2={W - pad} y1={44} y2={44} pathLength="1" strokeDasharray="1"
          strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--accent)", strokeDashoffset: 1 - progress }} />
        {stations.map((s, i) => {
          const d = delayOf(s);
          return (
            <g key={s.code} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} className="cursor-pointer">
              <circle cx={x(s.km)} cy={44} r={14} style={{ fill: "transparent" }} />
              <circle
                cx={x(s.km)}
                cy={44}
                r={hover === i ? 6.5 : 5}
                strokeWidth="2"
                style={{ fill: s.passed ? delayColor(d) : "var(--surface)", stroke: s.passed ? delayColor(d) : "var(--muted)" }}
              />
              {(i % labelEvery === 0 || i === stations.length - 1 || hover === i) && (
                <text x={x(s.km)} y={i % 2 ? 86 : 74} textAnchor="middle" fontSize="12" style={{ fill: hover === i ? "var(--text)" : "var(--muted)", fontFamily: "var(--font-jetbrains)" }}>
                  {s.code}
                </text>
              )}
            </g>
          );
        })}
        <g className="route-marker" style={{ transform: `translate(${trainX}px, 44px)` }}>
          <circle r="8" strokeWidth="3" style={{ fill: "var(--accent)", stroke: "var(--surface)" }} />
          {moving && (
            <text y="-16" textAnchor="middle" fontSize="11" fontWeight="600" style={{ fill: "var(--accent)" }}>
              train
            </text>
          )}
        </g>
      </svg>
      {h && (
        <div
          className="absolute top-0 -translate-x-1/2 -translate-y-full panel px-3 py-2 text-xs pointer-events-none whitespace-nowrap z-10 shadow-lg"
          style={{ left: `${(x(h.km) / W) * 100}%` }}
        >
          <div className="font-medium">
            {h.name} <span className="font-mono text-muted">{h.code}</span>
          </div>
          <div className="text-muted">
            {h.km} km · scheduled {h.scheduled}
          </div>
          {h.actualDelay !== null && <div>Actual: {formatDelay(h.actualDelay)}</div>}
          {h.predictedDelay !== null && (
            <div>
              Forecast: {formatDelay(h.predictedDelay)} ({h.delayLow} to {h.delayHigh} min)
            </div>
          )}
          <div className="text-muted">Historically on time {h.onTimePct}%</div>
        </div>
      )}
    </div>
  );
}
