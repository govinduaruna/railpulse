// Run-date and position logic shared by the server routes and the client.
import type { ForecastRow, Train } from "./model-core.ts";

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const DAY_MS = 86400000;

/** Current time in IST expressed as minutes since midnight IST of `date` (YYYY-MM-DD). */
export function minutesSince(date: string, now: Date): number {
  return (now.getTime() - Date.parse(`${date}T00:00:00+05:30`)) / 60000;
}

export function istDate(now: Date, offsetDays = 0): string {
  return new Date(now.getTime() + 5.5 * 3600000 + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

export function runsOn(train: Train, date: string): boolean {
  const days = train.runningDays ?? "Daily";
  if (days.toLowerCase().startsWith("daily")) return true;
  return days.split(/\s+/).includes(DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]);
}

export type RunChoice = { runDate: string; phase: "upcoming" | "running" | "completed" };

/**
 * The run a passenger most likely means right now: one that is on the move,
 * else the next departure, else the most recent completed run.
 */
export function currentRun(train: Train, now: Date, slackMinutes = 240): RunChoice {
  const origin = train.stations[0].sched;
  const end = train.stations[train.stations.length - 1].sched;
  const spanDays = Math.ceil((end + slackMinutes) / 1440) + 1;
  for (let back = 0; back <= spanDays; back++) {
    const date = istDate(now, -back);
    if (!runsOn(train, date)) continue;
    const t = minutesSince(date, now);
    if (t >= origin && t <= end + slackMinutes) return { runDate: date, phase: "running" };
  }
  for (let ahead = 0; ahead <= 7; ahead++) {
    const date = istDate(now, ahead);
    if (runsOn(train, date) && minutesSince(date, now) < origin) return { runDate: date, phase: "upcoming" };
  }
  return { runDate: istDate(now), phase: "completed" };
}

export type Position = {
  kmFromOrigin: number;
  fraction: number;
  lastStation: string;
  nextStation: string | null;
  status: "not-started" | "between" | "arrived";
};

/** Interpolated position at time `t` (minutes since run-date midnight) along predicted arrival times. */
export function estimatePosition(train: Train, originDelay: number, rows: ForecastRow[], t: number): Position {
  const first = train.stations[0];
  const points = [
    { code: first.code, km: first.km, time: first.sched + originDelay },
    ...rows.map((r) => ({ code: r.station, km: r.km, time: r.scheduledMinutes + r.predictedDelay })),
  ];
  if (t < points[0].time) {
    return { kmFromOrigin: 0, fraction: 0, lastStation: first.code, nextStation: points[1]?.code ?? null, status: "not-started" };
  }
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (t <= b.time) {
      const share = b.time > a.time ? (t - a.time) / (b.time - a.time) : 1;
      const km = a.km + share * (b.km - a.km);
      return { kmFromOrigin: km, fraction: km / train.km, lastStation: a.code, nextStation: b.code, status: "between" };
    }
  }
  const last = points[points.length - 1];
  return { kmFromOrigin: last.km, fraction: 1, lastStation: last.code, nextStation: null, status: "arrived" };
}
