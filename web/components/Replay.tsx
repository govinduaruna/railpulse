"use client";

import type { EChartsOption } from "echarts";
import { useEffect, useState } from "react";
import type { TrainSummary } from "@/lib/catalog";
import EChart, { axis } from "./EChart";
import { useChartTheme } from "@/lib/theme";
import { delayColor, formatDelay, Panel } from "./ui";

export type ReplayRun = {
  train: string;
  runDate: string;
  actual: { station: string; km: number; delay: number }[];
  forecasts: { from: string; points: { station: string; ml: number; lo: number; hi: number; carry: number }[] }[];
};

const LEVELS = ["Light delay", "Typical", "Heavy delay"];

export default function Replay({ runs, trains }: { runs: ReplayRun[]; trains: TrainSummary[] }) {
  const byTrain = new Map<string, ReplayRun[]>();
  for (const r of runs) byTrain.set(r.train, [...(byTrain.get(r.train) ?? []), r]);
  const t = useChartTheme();
  const [train, setTrain] = useState("12951");
  const [runIdx, setRunIdx] = useState(1);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const trainRuns = byTrain.get(train) ?? [];
  const run = trainRuns[Math.min(runIdx, trainRuns.length - 1)];
  const meta = trains.find((t) => t.number === train);
  const maxStep = Math.max(0, (run?.actual.length ?? 1) - 2);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= maxStep) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 1600 / speed);
    return () => clearInterval(id);
  }, [playing, speed, maxStep]);

  const current = run?.actual[step];
  const fc = run?.forecasts.find((f) => f.from === current?.station);
  const actualMap = new Map(run?.actual.map((a) => [a.station, a]) ?? []);

  const score = (() => {
    if (!fc) return null;
    const errs = fc.points
      .map((p) => ({ p, a: actualMap.get(p.station) }))
      .filter((x) => x.a)
      .map(({ p, a }) => ({ ml: Math.abs(p.ml - a!.delay), carry: Math.abs(p.carry - a!.delay), sched: Math.abs(a!.delay) }));
    const mean = (k: "ml" | "carry" | "sched") => errs.reduce((s, e) => s + e[k], 0) / Math.max(1, errs.length);
    return { ml: mean("ml"), carry: mean("carry"), sched: mean("sched"), n: errs.length };
  })();

  const option: EChartsOption = (() => {
    if (!run || !current) return {};
    const kmOf = (s: string) => actualMap.get(s)?.km ?? 0;
    const past = run.forecasts.filter((f) => run.actual.findIndex((a) => a.station === f.from) < step);
    return {
      legend: { top: 0, data: ["Actual (so far)", "Actual (future)", "ML forecast", "Carry-forward", "Timetable"] },
      tooltip: { trigger: "axis", axisPointer: { type: "cross" } },
      grid: { left: 40, right: 20, top: 72, bottom: 30, containLabel: true },
      xAxis: { type: "value", name: "km", max: Math.ceil(run.actual[run.actual.length - 1].km), ...axis() },
      yAxis: { type: "value", name: "delay (min)", ...axis() },
      series: [
        ...past.map((f) => ({
          name: "earlier forecasts",
          type: "line" as const,
          silent: true,
          symbol: "none",
          lineStyle: { color: t.accent, opacity: 0.18, width: 1.2 },
          data: [[kmOf(f.from), actualMap.get(f.from)?.delay], ...f.points.map((p) => [kmOf(p.station), p.ml])],
          tooltip: { show: false },
        })),
        { name: "band-lo", type: "line", stack: "b", symbol: "none", lineStyle: { opacity: 0 }, data: fc?.points.map((p) => [kmOf(p.station), p.lo]) ?? [], tooltip: { show: false } },
        {
          name: "80% range",
          type: "line",
          stack: "b",
          symbol: "none",
          lineStyle: { opacity: 0 },
          areaStyle: { color: t.accentSoft },
          itemStyle: { color: t.accentSoft },
          data: fc?.points.map((p) => [kmOf(p.station), p.hi - p.lo]) ?? [],
          tooltip: { show: false },
        },
        {
          name: "Actual (future)",
          type: "line",
          symbolSize: 6,
          lineStyle: { color: t.muted, type: "dotted", width: 1.5 },
          itemStyle: { color: t.muted },
          data: run.actual.slice(step).map((a) => [a.km, a.delay]),
        },
        {
          name: "Actual (so far)",
          type: "line",
          symbolSize: 10,
          lineStyle: { color: t.text, width: 2.5 },
          itemStyle: { color: t.text },
          data: run.actual.slice(0, step + 1).map((a) => [a.km, a.delay]),
          markPoint: {
            symbol: "pin",
            symbolSize: 46,
            itemStyle: { color: t.accent },
            label: { formatter: current.station, fontSize: 9, color: "#ffffff", fontWeight: 600 },
            data: [{ name: current.station, coord: [current.km, current.delay] }],
          },
        },
        {
          name: "ML forecast",
          type: "line",
          symbolSize: 8,
          lineStyle: { color: t.accent, width: 2.5, type: "dashed" },
          itemStyle: { color: t.accent },
          data: [[current.km, current.delay], ...(fc?.points.map((p) => [kmOf(p.station), p.ml]) ?? [])],
        },
        {
          name: "Carry-forward",
          type: "line",
          symbol: "none",
          lineStyle: { color: t.carry, width: 1.2, type: "dashed" },
          itemStyle: { color: t.carry },
          data: [[current.km, current.delay], [run.actual[run.actual.length - 1].km, current.delay]],
        },
        {
          name: "Timetable",
          type: "line",
          symbol: "none",
          lineStyle: { color: t.scheduled, width: 1.2 },
          itemStyle: { color: t.scheduled },
          data: [[0, 0], [run.actual[run.actual.length - 1].km, 0]],
        },
      ],
    };
  })();

  if (!run || !current) return null;
  const terminal = run.actual[run.actual.length - 1];

  return (
    <div className="space-y-4">
      <div className="panel p-4 flex flex-wrap items-end gap-4">
        <label className="text-xs text-muted w-full sm:w-auto min-w-0">
          Train
          <select
            value={train}
            onChange={(e) => {
              setTrain(e.target.value);
              setStep(0);
              setPlaying(false);
            }}
            className="block mt-1 w-full min-h-11 bg-subtle border border-line rounded-lg px-3 py-2 text-sm text-text focus:border-accent"
          >
            {[...byTrain.keys()].map((n) => {
              const t = trains.find((x) => x.number === n);
              return (
                <option key={n} value={n}>
                  {n} — {t?.name}
                </option>
              );
            })}
          </select>
        </label>
        <div className="text-xs text-muted w-full sm:w-auto">
          Run
          <div className="mt-1 grid grid-cols-3 gap-1">
            {trainRuns.map((r, i) => (
              <button
                key={r.runDate}
                onClick={() => {
                  setRunIdx(i);
                  setStep(0);
                  setPlaying(false);
                }}
                aria-pressed={i === runIdx}
                className={`sm:px-3 px-1 py-2 rounded-lg min-h-11 border text-xs sm:text-sm ${i === runIdx ? "border-accent text-accent bg-accent/10" : "border-line text-muted hover:text-text"}`}
              >
                {LEVELS[i] ?? `Run ${i + 1}`} <span className="block sm:inline tabular-nums">{r.runDate.slice(5)}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mx-auto lg:mr-0 flex items-center gap-1.5 sm:gap-3">
          <button
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="w-10 h-10 rounded-full border border-line hover:border-accent"
            aria-label="Previous station"
          >
            ◀
          </button>
          <button
            onClick={() => {
              if (step >= maxStep) setStep(0);
              setPlaying((p) => !p);
            }}
            className="w-11 h-11 rounded-full bg-accent text-accent-fg text-base hover:opacity-90"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <button
            onClick={() => setStep((s) => Math.min(maxStep, s + 1))}
            className="w-10 h-10 rounded-full border border-line hover:border-accent"
            aria-label="Next station"
          >
            ▶
          </button>
          <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="bg-subtle border border-line rounded-full px-2 py-1 text-xs" aria-label="Playback speed">
            <option value={0.5}>0.5×</option>
            <option value={1}>1×</option>
            <option value={2}>2×</option>
          </select>
        </div>
      </div>

      <div className="panel p-4">
        <div className="flex flex-wrap justify-between gap-2 text-xs text-muted mb-2">
          <span>
            {meta?.name} · run of {run.runDate} ·{" "}
            <span>{meta?.category}</span>
          </span>
          <span>
            Final arrival delay: <b style={{ color: delayColor(terminal.delay) }}>{formatDelay(terminal.delay)}</b>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={maxStep}
          value={step}
          onChange={(e) => {
            setStep(Number(e.target.value));
            setPlaying(false);
          }}
          className="w-full"
          aria-label="Journey position"
        />
        <div className="flex flex-wrap gap-1 sm:justify-between text-xs font-mono text-muted">
          {run.actual.map((a, i) => (
            <button key={a.station} onClick={() => { setStep(Math.min(i, maxStep)); setPlaying(false); }}
              aria-current={i === step ? "step" : undefined}
              className={`min-h-9 px-1.5 rounded-md hover:bg-subtle ${i === step ? "bg-accent/10 text-accent font-bold" : ""}`}>
              {a.station}
            </button>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.6fr_1fr] gap-4">
        <Panel kicker={`Forecast made at ${current.station} · ${Math.round(current.km)} km`} title="How the ETA forecast evolves">
          <EChart option={option} height={400} />
          <p className="text-xs text-muted">Faint lines show earlier forecasts. The dotted line shows what happened next.</p>
        </Panel>
        <div className="space-y-4">
          <Panel kicker="Scoreboard at this station" title={`Error over the next ${score?.n ?? 0} stations`}>
            {score && (
              <div className="space-y-3">
                {[
                  ["ML model", score.ml, "var(--accent)"],
                  ["Carry-forward", score.carry, t.carry],
                  ["Timetable", score.sched, t.scheduled],
                ].map(([label, v, c]) => {
                  const max = Math.max(score.ml, score.carry, score.sched, 1);
                  return (
                    <div key={label as string}>
                      <div className="flex justify-between text-sm">
                        <span>{label}</span>
                        <span className="font-mono" style={{ color: c as string }}>{(v as number).toFixed(1)} min</span>
                      </div>
                      <div className="h-2 mt-1 rounded-full bg-subtle overflow-hidden">
                        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${((v as number) / max) * 100}%`, background: c as string }} />
                      </div>
                    </div>
                  );
                })}
                <p className="text-xs text-muted">Mean absolute error of each method&apos;s prediction against the delays actually recorded later in this run.</p>
              </div>
            )}
          </Panel>
          <Panel kicker="Now" title={`${current.station}: ${formatDelay(current.delay)}`}>
            <ul className="text-sm space-y-1 max-h-56 overflow-auto">
              {fc?.points.map((p) => {
                const a = actualMap.get(p.station);
                return (
                  <li key={p.station} className="flex justify-between gap-2 font-mono">
                    <span className="text-accent w-12">{p.station}</span>
                    <span style={{ color: delayColor(p.ml) }}>ML {formatDelay(Math.round(p.ml))}</span>
                    <span className="text-muted">actual {formatDelay(a?.delay)}</span>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
