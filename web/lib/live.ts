// Live running status: RailRadar's official API when RAILRADAR_API_KEY is set,
// otherwise a model-based estimate from the timetable and predicted delays.
import { cacheLife } from "next/cache";
import type { ModelFile, Train } from "./model-core";
import { estimatedStatus, liveFromRailRadar, type LiveStatus, type RRLive } from "./live-map";

type ProviderResult = { ok: true; data: RRLive } | { ok: false; status: number; code: string; message: string };

const RAILRADAR = "https://api.railradar.in/v1";

/**
 * Shared remote cache: one upstream call per train every 5 minutes at most, across
 * all visitors and serverless instances (the free plan allows 500 calls a month).
 */
async function fetchRailRadar(train: string): Promise<ProviderResult> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 300, expire: 900 });
  try {
    const res = await fetch(`${RAILRADAR}/trains/${encodeURIComponent(train)}/live`, {
      headers: { Authorization: `Bearer ${process.env.RAILRADAR_API_KEY}`, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body?.success) {
      return {
        ok: false,
        status: res.status,
        code: body?.error?.code ?? "UPSTREAM_ERROR",
        message: body?.error?.message ?? `RailRadar returned ${res.status}`,
      };
    }
    return { ok: true, data: body.data as RRLive };
  } catch (err) {
    return { ok: false, status: 504, code: "UPSTREAM_UNAVAILABLE", message: (err as Error).message };
  }
}

export async function getLiveStatus(model: ModelFile, train: Train, now: Date): Promise<LiveStatus> {
  if (!process.env.RAILRADAR_API_KEY) {
    return estimatedStatus(model, train, now,
      "No live feed configured. Position and delays are estimated by the model from the timetable and the train's recent runs.");
  }
  const result = await fetchRailRadar(train.number);
  if (!result.ok) {
    return estimatedStatus(model, train, now,
      `Live feed unavailable (${result.code}: ${result.message}). Showing the model's estimate instead.`);
  }
  return liveFromRailRadar(model, train, result.data, now);
}
