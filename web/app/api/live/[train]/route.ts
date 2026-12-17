import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { getModel, getTrain } from "@/lib/data";
import { getLiveStatus } from "@/lib/live";

/** GET /api/live/12951 — live (RailRadar) or model-estimated running status with ML ETAs. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/live/[train]">) {
  await connection();
  const { train: number } = await ctx.params;
  const train = getTrain(number);
  if (!train) return Response.json({ error: `Unknown train ${number}` }, { status: 404 });
  const status = await getLiveStatus(getModel(), train, new Date());
  return Response.json(status, { headers: { "Cache-Control": "no-store" } });
}
