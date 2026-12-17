"use client";

import type { EChartsOption } from "echarts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { LiveStation, LiveStatus } from "@/lib/live-map";
import type { ForecastRow } from "@/lib/model-core";
import EChart, { axis } from "./EChart";
import RouteTrack from "./RouteTrack";
import { useChartTheme } from "@/lib/theme";
import { Badge, CATEGORY_COLORS, delayColor, formatDelay, Panel } from "./ui";

const REFRESH_SECONDS = 60;

const fmtTime = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso))
    : "—";

type Scenario = { station: string; delay: number; prevDelay: number | null; rows: ForecastRow[] };

export default function LiveView({ number, name, category }: { number: string; name: string; category: string }) {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [scenario, setScenario] = useState<Scenario | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/live/${number}`, { cache: "no-store" });
      if (!res.ok) throw new Error((await res.json()).error ?? res.statusText);
      setStatus(await res.json());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoadedAt(Date.now());
  }, [number]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const poll = setInterval(load, REFRESH_SECONDS * 1000);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearTimeout(first);
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [load]);

  const countdown = loadedAt ? Math.max(0, REFRESH_SECONDS - Math.floor((Math.max(now, loadedAt) - loadedAt) / 1000)) : REFRESH_SECONDS;

  const stations = useMemo<LiveStation[]>(() => {
    if (!status) return [];
    if (!scenario) return status.stations;
    const byCode = new Map(scenario.rows.map((r) => [r.station, r]));
    const at = status.stations.findIndex((s) => s.code === scenario.station);
    return status.stations.map((s, i) => {
      const f = byCode.get(s.code);
      if (i === at) return { ...s, passed: true, actualDelay: scenario.delay, predictedDelay: null, eta: null, etaIso: null };
      if (i < at) return { ...s, passed: true, predictedDelay: null, eta: null, etaIso: null };
      return f
        ? { ...s, passed: false, actualDelay: null, predictedDelay: f.predictedDelay, delayLow: f.delayLow, delayHigh: f.delayHigh, eta: f.eta, etaIso: f.etaIso }
        : s;
    });
  }, [status, scenario]);

  const fraction = useMemo(() => {
    if (!status) return 0;
    if (!scenario) return status.position.fraction;
    const s = status.stations.find((x) => x.code === scenario.station);
    return s ? s.km / status.train.km : status.position.fraction;
  }, [status, scenario]);

  if (error && !status) {
    return <Panel title="Could not load status"><p className="text-bad">{error}</p></Panel>;
  }
  if (!status) return <LiveSkeleton name={name} number={number} />;

  const next = stations.find((s) => !s.passed);
  const last = stations[stations.length - 1];
  const isLive = status.mode === "live" && !scenario;
  const currentDelay = scenario ? scenario.delay : status.delayNow;

  return (
    <div className="space-y-4">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-accent text-lg">{number}</span>
              <Badge color={CATEGORY_COLORS[category]}>{category}</Badge>
              <Badge tone={isLive ? "accent" : "neutral"} color={isLive ? "var(--ok)" : scenario ? "var(--accent)" : "var(--warn)"}>
                {scenario ? "What-if scenario" : isLive ? `Live · ${status.provider}` : "Estimated by model"}
              </Badge>
            </div>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold">{name}</h2>
            <div className="text-sm text-muted mt-1">
              {stations[0]?.name} → {last?.name} · {Math.round(status.train.km)} km · run of {status.runDate} ·{" "}
              <span className="capitalize">{status.phase}</span>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted">
            <Countdown seconds={countdown} total={REFRESH_SECONDS} />
            <div>
              <div>Auto-refresh</div>
              <button onClick={load} className="text-accent hover:underline">Refresh now</button>
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted">{scenario ? "Showing your what-if scenario. Reset to return to the live view." : status.note}</p>
        {status.exceptions.length > 0 && <p className="mt-2 text-xs text-warn">⚠ {status.exceptions.join(" · ")}</p>}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile label={scenario ? `Reported at ${scenario.station}` : isLive ? "Current delay" : "Position"} accent={delayColor(currentDelay)}>
          {currentDelay !== null && currentDelay !== undefined ? formatDelay(currentDelay) : statusLabel(status)}
        </Tile>
        <Tile label="Next station" accent="var(--text)">
          {next ? <>{next.code} <span className="text-sm text-muted">{fmtTime(next.etaIso ?? next.scheduledIso)}</span></> : "Arrived"}
        </Tile>
        <Tile label={`ETA ${last?.code ?? ""}`} accent="var(--accent)">
          {last?.etaIso ? fmtTime(last.etaIso) : last?.actualDelay !== null ? formatDelay(last.actualDelay) : "—"}
        </Tile>
        <Tile label="Destination delay (80% range)" accent={delayColor(last?.predictedDelay ?? last?.actualDelay)}>
          {last?.predictedDelay !== null && last?.predictedDelay !== undefined ? (
            <>
              {formatDelay(last.predictedDelay)} <span className="text-sm text-muted">{last.delayLow} to {last.delayHigh} min</span>
            </>
          ) : (
            formatDelay(last?.actualDelay)
          )}
        </Tile>
      </div>

      <Panel kicker={isLive ? "Live position" : "Estimated position"} title="Journey progress">
        <RouteTrack stations={stations} km={status.train.km} fraction={fraction} moving={status.phase === "running"} />
        <div className="flex flex-wrap gap-4 text-xs text-muted mt-1">
          <Legend color="var(--ok)" label="≤ 15 min" />
          <Legend color="var(--warn)" label="15–60 min" />
          <Legend color="var(--bad)" label="> 1 hour" />
          <span>Filled = passed · hollow = forecast</span>
        </div>
      </Panel>

      <div className="grid lg:grid-cols-[1.5fr_1fr] gap-4">
        <Panel kicker="Delay trajectory" title="Actual vs forecast delay along the route">
          <TrajectoryChart stations={stations} fraction={fraction} km={status.train.km} />
        </Panel>
        <Simulator stations={status.stations} runDate={status.runDate} number={number} scenario={scenario} onScenario={setScenario} />
      </div>

      <Panel kicker="Station by station" title="Timetable, delays and ML ETAs">
        <StationTable stations={stations} />
      </Panel>
    </div>
  );
}

function statusLabel(s: LiveStatus) {
  if (s.phase === "upcoming") return "Not started";
  if (s.phase === "completed") return "Completed";
  return s.position.nextStation ? `→ ${s.position.nextStation}` : "Running";
}

function Tile({ label, accent, children }: { label: string; accent: string; children: React.ReactNode }) {
  return (
    <div className="panel p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-xl font-semibold font-mono tabular-nums" style={{ color: accent }}>
        {children}
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  );
}

function Countdown({ seconds, total }: { seconds: number; total: number }) {
  const r = 16;
  const c = 2 * Math.PI * r;
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-label={`Refreshing in ${seconds} seconds`}>
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="3" style={{ stroke: "var(--line)" }} />
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="3" style={{ stroke: "var(--accent)", transition: "stroke-dashoffset 1s linear" }} strokeDasharray={c} strokeDashoffset={c * (1 - seconds / total)} transform="rotate(-90 20 20)" strokeLinecap="round" />
      <text x="20" y="24" textAnchor="middle" fontSize="11" style={{ fill: "var(--text)", fontFamily: "var(--font-jetbrains)" }}>
        {seconds}
      </text>
    </svg>
  );
}

function TrajectoryChart({ stations, fraction, km }: { stations: LiveStation[]; fraction: number; km: number }) {
  const t = useChartTheme();
  const option = useMemo<EChartsOption>(() => {
    const actual = stations.filter((s) => s.actualDelay !== null).map((s) => [s.km, s.actualDelay, s.code]);
    const future = stations.filter((s) => s.predictedDelay !== null);
    const anchor = actual.length ? [actual[actual.length - 1]] : [];
    const ml = [...anchor, ...future.map((s) => [s.km, s.predictedDelay, s.code])];
    const lo = future.map((s) => [s.km, s.delayLow]);
    const band = future.map((s) => [s.km, (s.delayHigh ?? 0) - (s.delayLow ?? 0)]);
    return {
      legend: { top: 0, data: ["Actual", "ML forecast", "80% range", "Historical average"] },
      tooltip: { trigger: "axis", axisPointer: { type: "line", lineStyle: { color: t.line } } },
      grid: { left: 40, right: 20, top: 64, bottom: 30, containLabel: true },
      xAxis: { type: "value", max: Math.ceil(km), name: "km from origin", nameLocation: "middle", nameGap: 26, ...axis() },
      yAxis: { type: "value", name: "delay (min)", ...axis() },
      series: [
        { name: "band-base", type: "line", stack: "band", data: lo, lineStyle: { opacity: 0 }, symbol: "none", tooltip: { show: false } },
        {
          name: "80% range",
          type: "line",
          stack: "band",
          data: band,
          lineStyle: { opacity: 0 },
          symbol: "none",
          areaStyle: { color: t.accentSoft },
          itemStyle: { color: t.accentSoft },
          tooltip: { show: false },
        },
        {
          name: "Historical average",
          type: "line",
          smooth: true,
          symbol: "none",
          lineStyle: { type: "dotted", color: t.historical, width: 1.5 },
          itemStyle: { color: t.historical },
          data: stations.map((s) => [s.km, s.historicalAvgDelay]),
        },
        {
          name: "Actual",
          type: "line",
          data: actual,
          symbolSize: 9,
          lineStyle: { width: 2.5, color: t.text },
          itemStyle: { color: t.text },
          markLine: {
            symbol: "none",
            silent: true,
            lineStyle: { color: t.muted, type: "dashed" },
            label: { formatter: "now", color: t.muted },
            data: [{ xAxis: Math.round(fraction * km) }],
          },
        },
        {
          name: "ML forecast",
          type: "line",
          data: ml,
          smooth: true,
          symbolSize: 8,
          lineStyle: { width: 2.5, type: "dashed", color: t.accent },
          itemStyle: { color: t.accent },
        },
      ],
    };
  }, [stations, fraction, km, t]);
  return <EChart option={option} height={340} />;
}

function Simulator({ stations, runDate, number, scenario, onScenario }: {
  stations: LiveStation[];
  runDate: string;
  number: string;
  scenario: Scenario | null;
  onScenario: (s: Scenario | null) => void;
}) {
  const choices = stations.slice(0, -1);
  const [station, setStation] = useState(scenario?.station ?? choices[Math.min(1, choices.length - 1)]?.code ?? "");
  const [delay, setDelay] = useState(scenario?.delay ?? 30);
  const [prev, setPrev] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = useCallback(
    (st: string, d: number, p: string) => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(async () => {
        setBusy(true);
        const q = new URLSearchParams({ train: number, station: st, delay: String(d), runDate, ...(p !== "" ? { prevDelay: p } : {}) });
        const res = await fetch(`/api/eta?${q}`);
        setBusy(false);
        if (res.ok) {
          const body = await res.json();
          onScenario({ station: st, delay: d, prevDelay: p === "" ? null : Number(p), rows: body.forecast });
        }
      }, 250);
    },
    [number, runDate, onScenario],
  );

  return (
    <Panel
      kicker="What-if lab"
      title="Report a delay, watch the ETAs move"
      actions={scenario && <button onClick={() => onScenario(null)} className="text-xs text-accent hover:underline">Reset</button>}
    >
      <p className="text-xs text-muted mb-4">
        Seen a delay on the platform or in NTES? Enter it here. The model re-forecasts every station ahead instantly.
      </p>
      <label className="block text-xs text-muted">Station where the delay was observed</label>
      <select
        value={station}
        onChange={(e) => {
          setStation(e.target.value);
          run(e.target.value, delay, prev);
        }}
        className="mt-1 w-full bg-subtle border border-line rounded-xl px-3 py-2 outline-none focus:border-accent"
      >
        {choices.map((s) => (
          <option key={s.code} value={s.code}>
            {s.code} — {s.name} ({s.km} km)
          </option>
        ))}
      </select>
      <div className="mt-4 flex items-end justify-between">
        <label className="text-xs text-muted">Delay at that station</label>
        <span className="font-mono text-2xl" style={{ color: delayColor(delay) }}>{formatDelay(delay)}</span>
      </div>
      <input
        type="range"
        min={-30}
        max={600}
        step={5}
        value={delay}
        onChange={(e) => {
          const d = Number(e.target.value);
          setDelay(d);
          run(station, d, prev);
        }}
        className="w-full mt-2"
        aria-label="Delay in minutes"
      />
      <div className="flex justify-between text-[10px] text-muted font-mono">
        <span>-30m</span>
        <span>2h</span>
        <span>4h</span>
        <span>6h</span>
        <span>10h</span>
      </div>
      <label className="block text-xs text-muted mt-4">Delay at the previous station (optional, adds momentum)</label>
      <input
        type="number"
        value={prev}
        onChange={(e) => {
          setPrev(e.target.value);
          run(station, delay, e.target.value);
        }}
        placeholder="minutes"
        className="mt-1 w-full bg-subtle border border-line rounded-xl px-3 py-2 outline-none focus:border-accent"
      />
      <button
        onClick={() => run(station, delay, prev)}
        className="mt-4 w-full rounded-xl py-2.5 bg-accent hover:opacity-90 text-accent-fg font-medium"
      >
        {busy ? "Forecasting…" : "Forecast"}
      </button>
      {scenario && (
        <div className="mt-4 text-sm">
          Arrival at <b>{scenario.rows.at(-1)?.station}</b>:{" "}
          <span className="font-mono" style={{ color: delayColor(scenario.rows.at(-1)?.predictedDelay) }}>
            {fmtTime(scenario.rows.at(-1)?.etaIso ?? null)} ({formatDelay(scenario.rows.at(-1)?.predictedDelay)})
          </span>
        </div>
      )}
    </Panel>
  );
}

function StationTable({ stations }: { stations: LiveStation[] }) {
  const nextIdx = stations.findIndex((s) => !s.passed);
  return (
    <div className="overflow-x-auto -mx-2">
      <table className="w-full text-sm min-w-[720px]">
        <thead className="text-xs text-muted text-left">
          <tr className="border-b border-line">
            <th className="px-2 py-2">Station</th>
            <th className="px-2 py-2 text-right">km</th>
            <th className="px-2 py-2">Scheduled</th>
            <th className="px-2 py-2">Delay</th>
            <th className="px-2 py-2 w-48">80% range</th>
            <th className="px-2 py-2">ML ETA</th>
            <th className="px-2 py-2 text-right">Hist. on time</th>
          </tr>
        </thead>
        <tbody>
          {stations.map((s, i) => {
            const d = s.actualDelay ?? s.predictedDelay;
            const max = Math.max(60, ...stations.map((x) => x.delayHigh ?? 0));
            return (
              <tr key={s.code} className={`border-b border-line/50 ${i === nextIdx ? "bg-accent/5" : ""}`}>
                <td className="px-2 py-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: s.passed ? delayColor(d) : "transparent", border: `2px solid ${delayColor(d)}` }} />
                    <span className="font-mono text-accent w-12">{s.code}</span>
                    <span className="truncate">{s.name}</span>
                    {i === nextIdx && <Badge tone="accent">next</Badge>}
                  </div>
                </td>
                <td className="px-2 py-2 text-right font-mono text-muted">{Math.round(s.km)}</td>
                <td className="px-2 py-2 font-mono text-muted">{s.scheduled}</td>
                <td className="px-2 py-2 font-mono" style={{ color: delayColor(d) }}>
                  {s.actualDelay !== null ? formatDelay(s.actualDelay) : s.predictedDelay !== null ? `≈ ${formatDelay(s.predictedDelay)}` : "—"}
                </td>
                <td className="px-2 py-2">
                  {s.delayLow !== null && s.delayHigh !== null && s.predictedDelay !== null ? (
                    <div className="relative h-2 rounded-full bg-subtle">
                      <div
                        className="absolute h-2 rounded-full bg-accent/40"
                        style={{ left: `${(Math.max(0, s.delayLow + 30) / (max + 30)) * 100}%`, width: `${((s.delayHigh - s.delayLow) / (max + 30)) * 100}%` }}
                      />
                      <div className="absolute w-1 h-3 -top-0.5 rounded bg-accent" style={{ left: `${((s.predictedDelay + 30) / (max + 30)) * 100}%` }} />
                    </div>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                </td>
                <td className="px-2 py-2 font-mono">{s.etaIso ? fmtTime(s.etaIso) : s.passed ? "passed" : "—"}</td>
                <td className="px-2 py-2 text-right font-mono text-muted">{s.onTimePct}%</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function LiveSkeleton({ name, number }: { name: string; number: string }) {
  return (
    <div className="space-y-4">
      <div className="panel p-6">
        <div className="font-mono text-accent">{number}</div>
        <h2 className="text-2xl font-semibold mt-1">{name}</h2>
        <div className="mt-4 h-2 rounded-full skeleton bg-subtle" />
        <p className="text-xs text-muted mt-3">Acquiring running status and computing ETAs…</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="panel h-20 skeleton" />
        ))}
      </div>
      <div className="panel h-40 skeleton" />
    </div>
  );
}

