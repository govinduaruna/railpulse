import { getTrains } from "@/lib/data";

export async function GET() {
  return Response.json(
    getTrains().map(({ stations, ...t }) => ({
      ...t,
      origin: stations[0].code,
      destination: stations[stations.length - 1].code,
      stations: stations.map((s) => ({ code: s.code, name: s.name, km: s.km })),
    })),
  );
}
