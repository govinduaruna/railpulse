"use client";

import type { EChartsOption } from "echarts";
import { useMemo, useState } from "react";
import { useChartTheme, type ChartTheme } from "@/lib/theme";
import EChart from "../EChart";
import { CATEGORY_COLORS } from "../ui";

type Method = { method: string; mae_min: number; mae_ci_low: number; mae_ci_high: number; within_15_min_pct: number; skill_vs_scheduled_pct: number; rmse_min: number; median_ae_min: number; bias_min: number };
type ErrRow = Record<string, string | number>;
type Series = { [k: string]: (number | null)[] };

const SHORT: Record<string, string> = {
  "Scheduled ETA": "Timetable",
  "Current delay carried forward": "Carry-forward",
  "Historical average delay": "Historical avg",
  "ML (gradient boosting)": "ML model",
};
const METHOD_KEYS = [
  ["mae_scheduled", "Scheduled ETA"],
  ["mae_carry", "Current delay carried forward"],
  ["mae_historical", "Historical average delay"],
  ["mae_ml", "ML (gradient boosting)"],
] as const;

/** Benchmarks are grays; only the ML model uses the accent color. */
export function methodColor(t: ChartTheme, method: string): string {
  if (method.startsWith("ML")) return t.accent;
  if (method.startsWith("Current")) return t.carry;
  if (method.startsWith("Historical")) return t.historical;
  return t.scheduled;
}

export function MethodsChart({ methods, height = 280 }: { methods: Method[]; height?: number }) {
  const t = useChartTheme();
  const option = useMemo<EChartsOption>(() => {
    const rows = [...methods].reverse();
    return {
      grid: { left: 10, right: 56, top: 10, bottom: 10, containLabel: true },
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (p: unknown) => {
          const m = rows[(p as { dataIndex: number }[])[0].dataIndex];
          return `<b>${m.method}</b><br/>MAE <b>${m.mae_min.toFixed(1)} min</b> (95% CI ${m.mae_ci_low.toFixed(1)}–${m.mae_ci_high.toFixed(1)})<br/>Within 15 min: ${m.within_15_min_pct}%<br/>Skill vs timetable: ${m.skill_vs_scheduled_pct}%`;
        },
      },
      xAxis: { type: "value", name: "min" },
      yAxis: { type: "category", data: rows.map((m) => SHORT[m.method] ?? m.method), axisTick: { show: false }, splitLine: { show: false } },
      series: [
        {
          type: "bar",
          barWidth: 18,
          data: rows.map((m) => ({ value: m.mae_min, itemStyle: { color: methodColor(t, m.method), borderRadius: [0, 4, 4, 0] } })),
          label: { show: true, position: "right", distance: 34, color: t.text, formatter: (p: { value: unknown }) => `${(p.value as number).toFixed(1)}`, fontWeight: 600 },
        },
        {
          type: "custom",
          renderItem: (_params, api) => {
            const lo = api.coord([api.value(1), api.value(0)]);
            const hi = api.coord([api.value(2), api.value(0)]);
            const style = { stroke: t.text, lineWidth: 1.2 };
            return {
              type: "group",
              children: [
                { type: "line", shape: { x1: lo[0], y1: lo[1], x2: hi[0], y2: hi[1] }, style },
                { type: "line", shape: { x1: lo[0], y1: lo[1] - 5, x2: lo[0], y2: lo[1] + 5 }, style },
                { type: "line", shape: { x1: hi[0], y1: hi[1] - 5, x2: hi[0], y2: hi[1] + 5 }, style },
              ],
            };
          },
          data: rows.map((m, i) => [i, m.mae_ci_low, m.mae_ci_high]),
          encode: { y: 0, x: [1, 2] },
          z: 10,
          tooltip: { show: false },
        },
      ],
    };
  }, [methods, t]);
  return <EChart option={option} height={height} />;
}

export function Tabs({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <div className="inline-flex max-w-full rounded-lg border border-line p-0.5 mb-3 bg-subtle">
      {options.map(([v, label]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`px-2 sm:px-3 min-h-10 text-xs rounded-md transition ${value === v ? "bg-panel text-text font-medium shadow-sm" : "text-muted hover:text-text"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function ErrorCurves({ byHorizon, byProgress }: { byHorizon: ErrRow[]; byProgress: ErrRow[] }) {
  const t = useChartTheme();
  const [view, setView] = useState<"horizon" | "progress">("horizon");
  const option = useMemo<EChartsOption>(() => {
    const rows = view === "horizon" ? byHorizon : byProgress;
    const key = view === "horizon" ? "horizon" : "progress";
    return {
      legend: { top: 0 },
      grid: { left: 48, right: 20, top: 48, bottom: 44, containLabel: true },
      tooltip: { trigger: "axis", valueFormatter: (v) => `${Number(v).toFixed(1)} min` },
      xAxis: { type: "category", data: rows.map((r) => String(r[key])), name: view === "horizon" ? "distance still to travel" : "route completed at forecast time", nameLocation: "middle", nameGap: 32 },
      yAxis: { type: "value", name: "MAE (min)" },
      series: METHOD_KEYS.map(([k, name]) => {
        const ml = name.startsWith("ML");
        const color = methodColor(t, name);
        return {
          name: SHORT[name],
          type: "line" as const,
          symbolSize: ml ? 7 : 5,
          lineStyle: { width: ml ? 2.5 : 1.5, color, type: name.startsWith("Historical") ? ("dashed" as const) : ("solid" as const) },
          itemStyle: { color },
          data: rows.map((r) => Number(r[k])),
        };
      }),
    };
  }, [view, byHorizon, byProgress, t]);
  return (
    <div>
      <Tabs value={view} onChange={(v) => setView(v as "horizon" | "progress")} options={[["horizon", "By distance ahead"], ["progress", "By journey progress"]]} />
      <EChart option={option} height={320} />
    </div>
  );
}

export function MonthlyChart({ monthByCategory, delayByMonth }: {
  monthByCategory: { months: string[]; series: Series };
  delayByMonth: { run_month: string; mean_delay: number; on_time_pct: number; runs: number }[];
}) {
  const t = useChartTheme();
  const option = useMemo<EChartsOption>(() => {
    const months = monthByCategory.months;
    const fog = months.filter((m) => [12, 1, 2].includes(Number(m.slice(5))));
    const areas: [{ xAxis: string; name?: string }, { xAxis: string }][] = [];
    for (let i = 0; i < fog.length; i++) {
      const start = fog[i];
      let end = start;
      while (i + 1 < fog.length && months.indexOf(fog[i + 1]) === months.indexOf(end) + 1) end = fog[++i];
      areas.push([{ xAxis: start, name: "Fog season" }, { xAxis: end }]);
    }
    return {
      legend: { top: 0, type: "scroll" },
      tooltip: { trigger: "axis" },
      dataZoom: [{ type: "inside" }, { type: "slider", height: 16, bottom: 4, borderColor: t.line, backgroundColor: "transparent", fillerColor: t.accentSoft, textStyle: { color: t.muted } }],
      grid: { left: 48, right: 56, top: 56, bottom: 56, containLabel: true },
      xAxis: { type: "category", data: months },
      yAxis: [
        { type: "value", name: "mean delay (min)" },
        { type: "value", name: "on time %", max: 100, splitLine: { show: false } },
      ],
      series: [
        {
          name: "On time (all trains)",
          type: "bar",
          yAxisIndex: 1,
          barWidth: "50%",
          itemStyle: { color: t.grid, borderRadius: 3 },
          data: delayByMonth.map((m) => m.on_time_pct),
          markArea: { silent: true, itemStyle: { color: t.accentSoft, opacity: 0.35 }, label: { color: t.muted, position: "insideTop", fontSize: 11 }, data: areas },
        },
        ...Object.entries(monthByCategory.series).map(([cat, values]) => ({
          name: cat,
          type: "line" as const,
          symbolSize: 4,
          connectNulls: true,
          lineStyle: { width: 1.8, color: CATEGORY_COLORS[cat] },
          itemStyle: { color: CATEGORY_COLORS[cat] },
          data: values,
        })),
      ],
    };
  }, [monthByCategory, delayByMonth, t]);
  return <EChart option={option} height={360} />;
}

export function DistributionChart({ delayBuckets }: { delayBuckets: { buckets: string[]; series: Series } }) {
  const t = useChartTheme();
  const option = useMemo<EChartsOption>(() => {
    const cats = Object.keys(delayBuckets.series);
    const totals = cats.map((c) => delayBuckets.series[c].reduce<number>((a, b) => a + (b ?? 0), 0));
    // Early and on-time buckets in the accent, delays in a neutral-to-dark ramp.
    const palette = [t.accentSoft, t.accent, t.heat[1], t.heat[2], t.heat[3], t.heat[4], t.heat[5]];
    return {
      legend: { top: 0 },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v) => `${Number(v).toFixed(1)}%` },
      grid: { left: 10, right: 20, top: 40, bottom: 10, containLabel: true },
      xAxis: { type: "value", max: 100, axisLabel: { formatter: "{value}%" } },
      yAxis: { type: "category", data: cats, axisTick: { show: false }, splitLine: { show: false } },
      series: delayBuckets.buckets.map((b, k) => ({
        name: b,
        type: "bar" as const,
        stack: "all",
        barWidth: 18,
        itemStyle: { color: palette[k] },
        emphasis: { focus: "series" as const },
        data: cats.map((c, i) => Math.round((1000 * (delayBuckets.series[c][k] ?? 0)) / totals[i]) / 10),
      })),
    };
  }, [delayBuckets, t]);
  return <EChart option={option} height={300} />;
}

export function AccumulationChart({ accumulation }: { accumulation: { bands: number[]; series: Series } }) {
  const option = useMemo<EChartsOption>(() => ({
    legend: { top: 0, type: "scroll" },
    grid: { left: 48, right: 20, top: 48, bottom: 44, containLabel: true },
    tooltip: { trigger: "axis", valueFormatter: (v) => `${Number(v).toFixed(0)} min` },
    xAxis: { type: "category", data: accumulation.bands.map((b) => `${b}%`), name: "share of route travelled", nameLocation: "middle", nameGap: 30 },
    yAxis: { type: "value", name: "mean delay (min)" },
    series: Object.entries(accumulation.series).map(([cat, values]) => ({
      name: cat,
      type: "line" as const,
      showSymbol: false,
      lineStyle: { width: 2, color: CATEGORY_COLORS[cat] },
      itemStyle: { color: CATEGORY_COLORS[cat] },
      data: values,
    })),
  }), [accumulation]);
  return <EChart option={option} height={320} />;
}

const FEATURE_LABELS: Record<string, string> = {
  recent_gain: "Recent delay gain i→j",
  hist_gain: "Historical delay gain i→j",
  cur_delay: "Current delay",
  train_code: "Train identity",
  hist_delay_j: "Historical delay at j",
  sched_min_ahead: "Scheduled minutes ahead",
  recent_delay_j: "Recent delay at j",
  hist_delay_i: "Historical delay at i",
  frac_done: "Share of route done",
  km_done: "Km travelled",
  recent_delay_i: "Recent delay at i",
  prev_gain: "Momentum (last segment)",
  km_ahead: "Km ahead",
  stops_ahead: "Stops ahead",
  sched_hour_j: "Hour at j",
  month: "Month",
  dow_num: "Day of week",
  km_total: "Route length",
  category_code: "Category",
  zone_code: "Zone",
};

export function ImportanceChart({ importance }: { importance: { feature: string; mae_increase: number; std: number }[] }) {
  const t = useChartTheme();
  const option = useMemo<EChartsOption>(() => {
    const rows = importance.slice(0, 12).reverse();
    return {
      grid: { left: 10, right: 44, top: 10, bottom: 30, containLabel: true },
      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (v) => `+${Number(v).toFixed(2)} min MAE` },
      xAxis: { type: "value", name: "MAE increase when shuffled (min)", nameLocation: "middle", nameGap: 26 },
      yAxis: { type: "category", data: rows.map((r) => FEATURE_LABELS[r.feature] ?? r.feature), axisTick: { show: false }, splitLine: { show: false } },
      series: [{
        type: "bar",
        barWidth: 12,
        data: rows.map((r, i) => ({ value: Math.max(0, r.mae_increase), itemStyle: { color: i >= rows.length - 3 ? t.accent : t.scheduled, borderRadius: [0, 3, 3, 0] } })),
        label: { show: true, position: "right", color: t.muted, formatter: (p: { value: unknown }) => (p.value as number).toFixed(2) },
      }],
    };
  }, [importance, t]);
  return <EChart option={option} height={380} />;
}
