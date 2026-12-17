"use client";

import type { EChartsOption } from "echarts";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { TrainSummary } from "@/lib/catalog";
import { useChartTheme } from "@/lib/theme";
import EChart from "../EChart";
import { delayColor, formatDelay } from "../ui";

export function CalendarExplorer({ history, trains }: { history: Record<string, [string, number][]>; trains: TrainSummary[] }) {
  const [train, setTrain] = useState("12809");
  const runs = useMemo(() => history[train] ?? [], [history, train]);
  const meta = trains.find((t) => t.number === train);
  const th = useChartTheme();
  const option = useMemo<EChartsOption>(() => ({
    tooltip: {
      formatter: (p: unknown) => {
        const v = (p as { value: [string, number] }).value;
        return `${v[0]}<br/>Arrival delay <b>${formatDelay(v[1])}</b>`;
      },
    },
    visualMap: {
      min: -15,
      max: 240,
      calculable: true,
      orient: "horizontal",
      left: "center",
      bottom: 0,
      itemHeight: 220,
      textStyle: { color: th.muted },
      inRange: { color: [th.accent, th.heat[0], th.heat[1], th.heat[2], th.heat[4], th.heat[5]] },
    },
    calendar: {
      top: 30,
      left: 40,
      right: 10,
      cellSize: ["auto", 14],
      range: runs.length ? [runs[0][0], runs[runs.length - 1][0]] : ["2026-01-01", "2026-12-31"],
      itemStyle: { color: th.surface, borderColor: th.surface, borderWidth: 2 },
      splitLine: { lineStyle: { color: th.line } },
      dayLabel: { color: th.muted, firstDay: 1, nameMap: "en" },
      monthLabel: { color: th.muted },
      yearLabel: { show: false },
    },
    series: [{ type: "heatmap", coordinateSystem: "calendar", data: runs }],
  }), [runs, th]);

  const late = runs.filter((r) => r[1] > 15).length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-2">
        <select
          value={train}
          onChange={(e) => setTrain(e.target.value)}
          className="bg-subtle border border-line rounded-xl px-3 py-2 text-sm outline-none focus:border-accent"
          aria-label="Train for calendar"
        >
          {trains.map((t) => (
            <option key={t.number} value={t.number}>
              {t.number} — {t.name}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted">
          {runs.length} runs · late on {late} ({Math.round((100 * late) / Math.max(1, runs.length))}%) · median{" "}
          <b style={{ color: delayColor(meta?.medianDelay) }}>{formatDelay(Math.round(meta?.medianDelay ?? 0))}</b>
        </span>
        <Link href={`/live/${train}`} className="ml-auto text-xs text-accent hover:underline">
          Track {train} live →
        </Link>
      </div>
      <div className="overflow-x-auto" role="region" aria-label="Daily delay calendar" tabIndex={0}>
        <EChart option={option} height={230} className="min-w-[620px]" />
      </div>
    </div>
  );
}

type Col = "number" | "onTimePct" | "meanDelay" | "medianDelay" | "km" | "runs";

export function Leaderboard({ trains }: { trains: TrainSummary[] }) {
  const [sort, setSort] = useState<{ col: Col; dir: 1 | -1 }>({ col: "onTimePct", dir: -1 });
  const [q, setQ] = useState("");
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return trains
      .filter((t) => !s || `${t.number} ${t.name} ${t.category} ${t.zone}`.toLowerCase().includes(s))
      .sort((a, b) => {
        const va = a[sort.col];
        const vb = b[sort.col];
        return (typeof va === "string" ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
      });
  }, [trains, sort, q]);
  const head = (col: Col, label: string, right = true) => (
    <th aria-sort={sort.col === col ? (sort.dir === 1 ? "ascending" : "descending") : undefined}
      className={`px-2 select-none hover:text-accent ${right ? "text-right" : "text-left"}`}>
      <button className="min-h-11" onClick={() => setSort((s) => ({ col, dir: s.col === col && s.dir === -1 ? 1 : -1 }))}>
        {label} {sort.col === col ? (sort.dir === 1 ? "▲" : "▼") : ""}
      </button>
    </th>
  );
  return (
    <div>
      <input
        aria-label="Filter by train, category or zone"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Filter by train, category or zone…"
        className="w-full sm:w-80 mb-3 bg-subtle border border-line rounded-xl px-3 py-2 text-sm outline-none focus:border-accent"
      />
      {rows.length === 0 && <p role="status" className="text-sm text-muted py-2">No trains match your filter.</p>}
      <div className="overflow-auto max-h-[520px] -mx-2">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="text-xs text-muted sticky top-0 bg-bg/90 backdrop-blur">
            <tr className="border-b border-line">
              {head("number", "Train", false)}
              <th className="px-2 py-2 text-left">Category</th>
              {head("km", "km")}
              {head("runs", "Runs")}
              {head("medianDelay", "Median")}
              {head("meanDelay", "Mean")}
              {head("onTimePct", "On time (≤15 min)")}
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.number} className="border-b border-line/40 hover:bg-subtle">
                <td className="px-2 py-1.5">
                  <Link href={`/live/${t.number}`} className="hover:text-accent">
                    <span className="font-mono text-accent mr-2">{t.number}</span>
                    {t.name}
                  </Link>
                </td>
                <td className="px-2 py-1.5 text-xs text-muted">{t.category}</td>
                <td className="px-2 py-1.5 text-right font-mono text-muted">{Math.round(t.km)}</td>
                <td className="px-2 py-1.5 text-right font-mono text-muted">{t.runs}</td>
                <td className="px-2 py-1.5 text-right font-mono whitespace-nowrap" style={{ color: delayColor(t.medianDelay) }}>{formatDelay(Math.round(t.medianDelay))}</td>
                <td className="px-2 py-1.5 text-right font-mono whitespace-nowrap" style={{ color: delayColor(t.meanDelay) }}>{formatDelay(Math.round(t.meanDelay))}</td>
                <td className="px-2 py-1.5">
                  <div className="flex items-center gap-2 justify-end">
                    <div className="w-24 h-1.5 rounded-full bg-subtle overflow-hidden">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${t.onTimePct}%` }} />
                    </div>
                    <span className="font-mono w-12 text-right">{t.onTimePct}%</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PipelineFunnel({ log }: { log: Record<string, number> }) {
  const th = useChartTheme();
  const option = useMemo<EChartsOption>(() => ({
    tooltip: { trigger: "item", formatter: "{b}: {c} rows" },
    series: [
      {
        type: "funnel",
        left: "5%",
        width: "90%",
        top: 10,
        bottom: 10,
        minSize: "55%",
        sort: "none",
        gap: 4,
        label: { position: "inside", color: "#ffffff", fontWeight: 500, formatter: (p) => `${p.name}  ${Number(p.value).toLocaleString("en-IN")}` },
        itemStyle: { borderWidth: 0 },
        data: [
          { name: "Raw station observations", value: log.raw_rows, itemStyle: { color: th.heat[3] } },
          { name: "Delay present", value: log.after_missing, itemStyle: { color: th.heat[3] } },
          { name: "Plausible delay", value: log.after_missing - log.implausible_removed, itemStyle: { color: th.heat[3] } },
          { name: "Matched to timetable (clean)", value: log.clean_rows, itemStyle: { color: th.accent } },
        ],
      },
    ],
  }), [log, th]);
  return <EChart option={option} height={230} />;
}
