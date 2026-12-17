import type { ForecastRow } from "@/lib/model-core";
import { formatDelay } from "./ui";

/** A real model forecast shown on the home page: what RailPulse returns after a delay is reported. */
export default function ForecastPreview({ train, name, station, stationName, delay, rows }: {
  train: string;
  name: string;
  station: string;
  stationName: string;
  delay: number;
  rows: ForecastRow[];
}) {
  return (
    <div className="panel overflow-hidden">
      <div className="px-5 py-4 border-b border-line flex items-center justify-between">
        <div>
          <div className="text-xs text-muted">Example forecast</div>
          <div className="font-semibold">
            <span className="font-mono text-muted mr-2">{train}</span>
            {name}
          </div>
        </div>
        <span className="text-xs rounded-md border border-line bg-subtle px-2 py-1 text-muted">
          {formatDelay(delay)} at {station}
        </span>
      </div>
      <div className="px-5 py-3 text-xs text-muted">
        Reported {delay} minutes late at {stationName}. Forecast for the stations ahead:
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs text-muted border-y border-line bg-subtle">
            <th className="text-left font-medium px-5 py-2">Station</th>
            <th className="text-left font-medium px-2 py-2">Scheduled</th>
            <th className="text-right font-medium px-2 py-2">Delay</th>
            <th className="text-right font-medium px-5 py-2">80% range</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.station} className="border-b border-line last:border-0">
              <td className="px-5 py-2.5">
                <span className="font-mono text-muted mr-2">{r.station}</span>
                {r.stationName}
              </td>
              <td className="px-2 py-2.5 font-mono text-muted">{r.scheduled.replace(" (Day ", " · D").replace(")", "")}</td>
              <td className="px-2 py-2.5 text-right font-mono font-medium text-accent">{formatDelay(r.predictedDelay)}</td>
              <td className="px-5 py-2.5 text-right font-mono text-muted">
                {r.delayLow}–{r.delayHigh} min
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
