import Link from "next/link";
import CountUp from "@/components/CountUp";
import ForecastPreview from "@/components/ForecastPreview";
import { MethodsChart } from "@/components/insights/Charts";
import TrainSearch from "@/components/TrainSearch";
import { Panel } from "@/components/ui";
import { insights, methodValue, trainSummaries } from "@/lib/catalog";
import { getModel, getTrain } from "@/lib/data";
import { forecast } from "@/lib/model-core";

const ML = "ML (gradient boosting)";
const TIMETABLE = "Scheduled ETA";

const STEPS = [
  {
    k: "1",
    title: "Learn from a year of running",
    text: "16,735 runs of 53 long-distance trains, with the delay at every major station, collected from public running-history pages.",
  },
  {
    k: "2",
    title: "Re-forecast at every station",
    text: "Each time a train reports its delay, a gradient-boosted model predicts how that delay will grow or shrink at every station ahead.",
  },
  {
    k: "3",
    title: "Tested against the timetable",
    text: "On 90 days of unseen runs the ML ETA cuts the timetable's error by more than half. The null hypothesis is rejected (p < 0.001).",
  },
];

export default function Home() {
  const meta = insights.meta;
  const mlMae = methodValue(ML, "mae_min");
  const ttMae = methodValue(TIMETABLE, "mae_min");
  const example = getTrain("12951")!;
  const exampleRows = forecast(getModel(), example, "BRC", 25, "2026-12-17", 10);
  const featured = ["12951", "22435", "12001", "12301", "12627", "15909", "20901", "12259"]
    .map((n) => trainSummaries.find((t) => t.number === n))
    .filter((t) => t !== undefined);

  return (
    <div>
      <section className="grid lg:grid-cols-[1.05fr_1fr] gap-12 items-center pt-14 sm:pt-20">
        <div>
          <div className="text-sm font-medium text-accent">SIH 26028 · Dynamic train ETA forecasting</div>
          <h1 className="mt-3 text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.1]">
            Train arrival times that update as the journey unfolds.
          </h1>
          <p className="mt-5 text-lg text-muted max-w-xl leading-relaxed">
            RailPulse learns how Indian trains gain and lose time and re-forecasts every station ahead whenever a delay is
            reported. On unseen runs it is {Math.round(methodValue(ML, "skill_vs_scheduled_pct"))}% more accurate than the timetable.
          </p>
          <div className="mt-8">
            <TrainSearch trains={trainSummaries} />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/live" className="rounded-lg px-4 py-2.5 bg-accent text-accent-fg font-medium hover:opacity-90">
              Track a train
            </Link>
            <Link href="/insights" className="rounded-lg px-4 py-2.5 border border-line hover:bg-subtle">
              See the results
            </Link>
          </div>
        </div>
        <ForecastPreview train={example.number} name={example.name} station="BRC" stationName="Vadodara Jn" delay={25} rows={exampleRows} />
      </section>

      <section className="mt-16 grid grid-cols-2 lg:grid-cols-4 border border-line rounded-xl overflow-hidden divide-x divide-y lg:divide-y-0 divide-line">
        {[
          { label: "Runs analysed", value: meta.runs },
          { label: "Station observations", value: meta.observations },
          { label: "ML ETA error (minutes)", value: mlMae, decimals: 1, accent: true },
          { label: "Timetable error (minutes)", value: ttMae, decimals: 1 },
        ].map((k) => (
          <div key={k.label} className="p-6 bg-panel">
            <div className={`text-3xl font-semibold tabular-nums ${k.accent ? "text-accent" : ""}`}>
              <CountUp value={k.value} decimals={k.decimals ?? 0} />
            </div>
            <div className="mt-1 text-sm text-muted">{k.label}</div>
          </div>
        ))}
      </section>

      <section className="mt-12 grid lg:grid-cols-3 gap-8">
        {STEPS.map((s) => (
          <div key={s.k}>
            <div className="w-7 h-7 rounded-full border border-line grid place-items-center text-sm text-muted">{s.k}</div>
            <h3 className="mt-3 font-semibold">{s.title}</h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mt-12 grid lg:grid-cols-[1.2fr_1fr] gap-4">
        <Panel kicker="Hold-out test · 4,149 unseen runs" title="ETA error by method (95% confidence intervals)">
          <MethodsChart methods={insights.methods} />
          <p className="text-xs text-muted mt-2">
            Mean absolute error of the predicted arrival time at every later station. Runs from {meta.cutoff} onward were never
            seen in training.
          </p>
        </Panel>
        <Panel kicker="Jump in" title="Popular trains">
          <div className="divide-y divide-line">
            {featured.map((t) => (
              <Link key={t.number} href={`/live/${t.number}`} className="flex items-center gap-3 py-2.5 group">
                <span className="font-mono text-sm text-muted w-14">{t.number}</span>
                <span className="flex-1 min-w-0">
                  <span className="block truncate font-medium group-hover:text-accent">{t.name}</span>
                  <span className="block text-xs text-muted truncate">
                    {t.originName} → {t.destinationName}
                  </span>
                </span>
                <span className="text-xs text-muted tabular-nums">{t.onTimePct}% on time</span>
              </Link>
            ))}
          </div>
          <Link href="/live" className="mt-3 inline-block text-sm text-accent hover:underline">
            All {trainSummaries.length} trains →
          </Link>
        </Panel>
      </section>
    </div>
  );
}
