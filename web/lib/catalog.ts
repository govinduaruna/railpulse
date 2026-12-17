// Static study data bundled into pages (small files only; model.json is read on the server).
import insightsJson from "@/data/insights.json";
import trainsJson from "@/data/trains.json";
import type { Train } from "./model-core";

export const trains: Train[] = trainsJson;
export const insights = insightsJson;

export type TrainSummary = {
  number: string;
  name: string;
  category: string;
  zone: string;
  km: number;
  origin: string;
  destination: string;
  originName: string;
  destinationName: string;
  stops: string;
  onTimePct: number;
  meanDelay: number;
  medianDelay: number;
  runs: number;
  runningDays: string | null;
};

export const trainSummaries: TrainSummary[] = trains
  .map((t) => ({
    number: t.number,
    name: t.name,
    category: t.category,
    zone: t.zone,
    km: t.km,
    origin: t.stations[0].code,
    destination: t.stations[t.stations.length - 1].code,
    originName: t.stations[0].name,
    destinationName: t.stations[t.stations.length - 1].name,
    stops: t.stations.map((s) => `${s.code} ${s.name}`).join(" "),
    onTimePct: t.onTimePct,
    meanDelay: t.meanDelay,
    medianDelay: t.medianDelay,
    runs: t.runs,
    runningDays: t.runningDays,
  }))
  .sort((a, b) => a.number.localeCompare(b.number));

export const methodValue = (name: string, key: "mae_min" | "skill_vs_scheduled_pct") =>
  (insights.methods.find((m) => m.method === name)?.[key] as number) ?? 0;
