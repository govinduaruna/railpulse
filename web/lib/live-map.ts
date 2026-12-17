// Maps live provider data (or the model's estimate) onto the reporting stations used by the model.
// Pure module: no Next.js imports, so scripts/live-check.ts can run it directly in Node.
import { clock, forecast, istIso, type ForecastRow, type ModelFile, type Train } from "./model-core.ts";
import { currentRun, estimatePosition, minutesSince, type Position } from "./schedule.ts";

export type RRStop = {
  sequence: number;
  stationCode: string;
  stationName?: string;
  isHalt?: boolean;
  status?: string;
  distance?: number;
  delayArrival?: number;
  delayDeparture?: number;
  actualArrival?: string;
  actualDeparture?: string;
};

export type RRLive = {
  trainNumber: string;
  startDate: string;
  lastUpdatedAt?: string;
  status?: string;
  isLive?: boolean;
  trackingMode?: string;
  delayMinutes?: number | null;
  currentLocation?: {
    stationCode?: string;
    stationName?: string;
    sequence?: number;
    status?: string;
    distanceFromOriginKm?: number;
    speedKmh?: number;
    delayMinutes?: number;
  };
  route?: RRStop[];
  exceptions?: { type?: string; description?: string; message?: string }[];
};

export type LiveStation = {
  code: string;
  name: string;
  km: number;
  scheduled: string;
  scheduledMinutes: number;
  scheduledIso: string;
  passed: boolean;
  actualDelay: number | null;
  predictedDelay: number | null;
  delayLow: number | null;
  delayHigh: number | null;
  eta: string | null;
  etaIso: string | null;
  historicalAvgDelay: number;
  onTimePct: number;
};

export type LiveStatus = {
  train: { number: string; name: string; category: string; km: number };
  mode: "live" | "estimated";
  provider: string | null;
  note: string;
  runDate: string;
  phase: "upcoming" | "running" | "completed";
  fetchedAt: string;
  lastUpdated: string | null;
  delayNow: number | null;
  speedKmh: number | null;
  position: Position;
  observed: { station: string; delay: number; prevDelay: number | null } | null;
  stations: LiveStation[];
  exceptions: string[];
};

const stopDelay = (s?: RRStop) => (s ? (s.delayArrival ?? s.delayDeparture ?? null) : null);

function merge(train: Train, runDate: string, rows: ForecastRow[], passed: (code: string, i: number) => boolean,
  actual: (code: string) => number | null): LiveStation[] {
  const byCode = new Map(rows.map((r) => [r.station, r]));
  return train.stations.map((s, i) => {
    const f = byCode.get(s.code);
    return {
      code: s.code,
      name: s.name,
      km: s.km,
      scheduled: clock(s.sched),
      scheduledMinutes: s.sched,
      scheduledIso: istIso(runDate, s.sched),
      passed: passed(s.code, i),
      actualDelay: actual(s.code),
      predictedDelay: f?.predictedDelay ?? null,
      delayLow: f?.delayLow ?? null,
      delayHigh: f?.delayHigh ?? null,
      eta: f?.eta ?? null,
      etaIso: f?.etaIso ?? null,
      historicalAvgDelay: Math.round(s.hist * 10) / 10,
      onTimePct: s.onTimePct,
    };
  });
}

/** Model-only estimate: forecast from an on-time departure and interpolate the current position. */
export function estimatedStatus(model: ModelFile, train: Train, now: Date, note: string): LiveStatus {
  const { runDate, phase } = currentRun(train, now);
  const rows = forecast(model, train, train.stations[0].code, 0, runDate, null);
  const t = minutesSince(runDate, now);
  const position = estimatePosition(train, 0, rows, t);
  const arrival = new Map(rows.map((r) => [r.station, r.scheduledMinutes + r.predictedDelay]));
  return {
    train: { number: train.number, name: train.name, category: train.category, km: train.km },
    mode: "estimated",
    provider: null,
    note,
    runDate,
    phase,
    fetchedAt: now.toISOString(),
    lastUpdated: null,
    delayNow: null,
    speedKmh: null,
    position,
    observed: null,
    stations: merge(train, runDate, rows, (code, i) => (i === 0 ? t >= train.stations[0].sched : (arrival.get(code) ?? Infinity) <= t), () => null),
    exceptions: [],
  };
}

/** Map a RailRadar live response onto the model's reporting stations and forecast the rest of the run. */
export function liveFromRailRadar(model: ModelFile, train: Train, rr: RRLive, now: Date): LiveStatus {
  const route = rr.route ?? [];
  const seqOf = new Map(route.map((s) => [s.stationCode, s]));
  const current = rr.currentLocation;
  const currentSeq =
    current?.sequence ?? Math.max(-1, ...route.filter((s) => s.status === "departed" || s.status === "at-station").map((s) => s.sequence));
  const reached = (code: string) => {
    const stop = seqOf.get(code);
    return stop !== undefined && currentSeq >= 0 && stop.sequence <= currentSeq;
  };
  const passedIdx = train.stations.map((s, i) => (reached(s.code) ? i : -1)).filter((i) => i >= 0);
  const delayNow = rr.delayMinutes ?? current?.delayMinutes ?? null;
  const completed = rr.status === "completed" || reached(train.stations[train.stations.length - 1].code);

  let observed: LiveStatus["observed"] = null;
  let rows: ForecastRow[] = [];
  if (!completed) {
    const i = passedIdx.length ? passedIdx[passedIdx.length - 1] : 0;
    const station = train.stations[i].code;
    const delay = Math.round(delayNow ?? stopDelay(seqOf.get(station)) ?? 0);
    const prevDelay = passedIdx.length > 1 ? stopDelay(seqOf.get(train.stations[passedIdx[passedIdx.length - 2]].code)) : null;
    observed = { station, delay, prevDelay };
    rows = forecast(model, train, station, delay, rr.startDate, prevDelay);
  }

  const km = current?.distanceFromOriginKm ?? (passedIdx.length ? train.stations[passedIdx[passedIdx.length - 1]].km : 0);
  const next = train.stations.find((s) => !reached(s.code));
  const position: Position = {
    kmFromOrigin: Math.min(km, train.km),
    fraction: Math.min(1, km / train.km),
    lastStation: passedIdx.length ? train.stations[passedIdx[passedIdx.length - 1]].code : train.stations[0].code,
    nextStation: completed ? null : (next?.code ?? null),
    status: completed ? "arrived" : passedIdx.length ? "between" : "not-started",
  };
  return {
    train: { number: train.number, name: train.name, category: train.category, km: train.km },
    mode: "live",
    provider: "RailRadar",
    note: rr.trackingMode ? `Live position from RailRadar (${rr.trackingMode}).` : "Live position from RailRadar.",
    runDate: rr.startDate,
    phase: completed ? "completed" : passedIdx.length ? "running" : "upcoming",
    fetchedAt: now.toISOString(),
    lastUpdated: rr.lastUpdatedAt ?? null,
    delayNow,
    speedKmh: current?.speedKmh ?? null,
    position,
    observed,
    stations: merge(train, rr.startDate, rows, (code) => reached(code), (code) => (reached(code) ? stopDelay(seqOf.get(code)) : null)),
    exceptions: (rr.exceptions ?? []).map((e) => e.description ?? e.message ?? e.type ?? "Exception reported"),
  };
}

