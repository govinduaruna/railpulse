import type { NextRequest } from "next/server";
import { getModel, getTrain } from "@/lib/data";
import { forecast } from "@/lib/model-core";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

const bad = (status: number, error: string) => Response.json({ error }, { status });

/** GET /api/eta?train=12951&station=BRC&delay=25&runDate=2026-12-17&prevDelay=10 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const trainNo = q.get("train") ?? "";
  const station = (q.get("station") ?? "").toUpperCase();
  const delay = Number(q.get("delay"));
  const runDate = q.get("runDate") ?? new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
  const prevRaw = q.get("prevDelay");
  const prevDelay = prevRaw === null || prevRaw === "" ? null : Number(prevRaw);

  const train = getTrain(trainNo);
  if (!train) return bad(404, `Unknown train ${trainNo}`);
  if (!Number.isFinite(delay) || delay < -180 || delay > 1440) return bad(400, "delay must be a number of minutes between -180 and 1440");
  if (prevDelay !== null && !Number.isFinite(prevDelay)) return bad(400, "prevDelay must be a number");
  if (!DATE.test(runDate)) return bad(400, "runDate must be YYYY-MM-DD");
  if (!train.stations.some((s) => s.code === station)) return bad(404, `${station} is not a reporting station of train ${trainNo}`);

  const model = getModel();
  return Response.json({
    train: train.number,
    name: train.name,
    observedAt: station,
    observedDelay: delay,
    runDate,
    modelTrainedThrough: model.trainedThrough,
    interval: `${model.interval[0] * 100}th-${model.interval[1] * 100}th percentile`,
    forecast: forecast(model, train, station, delay, runDate, prevDelay),
  });
}
