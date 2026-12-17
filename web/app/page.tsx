import Link from "next/link";
import ForecastPreview from "@/components/ForecastPreview";
import { MethodsChart } from "@/components/insights/Charts";
import TrainSearch from "@/components/TrainSearch";
import { Panel } from "@/components/ui";
import { insights, methodValue, trainSummaries } from "@/lib/catalog";
import { getModel, getTrain } from "@/lib/data";
import { forecast } from "@/lib/model-core";

const ML = "ML (gradient boosting)";
const TIMETABLE = "Scheduled ETA";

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
      <section className="hero -mx-4 sm:-mx-6 px-4 sm:px-6 xl:mt-6 xl:rounded-3xl xl:px-12">
        <div className="pt-8 min-[701px]:pt-14 min-[701px]:pb-24 min-[701px]:w-[53%] lg:w-1/2">
          <div className="text-xs font-semibold tracking-[.12em] uppercase text-muted">Indian Railways · {meta.trains} trains</div>
          <h1 className="mt-3 text-[clamp(2.25rem,4.6vw,4.25rem)] font-bold tracking-[-.05em] leading-[1.04]">
            When will your<br/><span className="text-accent">train arrive?</span>
          </h1>
          <p className="mt-4 text-muted max-w-md leading-relaxed text-[15px] lg:text-lg">
            Check your train’s progress and see predicted arrival times for every stop ahead.
          </p>
          <div className="mt-5 sm:mt-7">
            <TrainSearch trains={trainSummaries} />
          </div>
          <Link href="/live" className="inline-block mt-3 py-1 text-sm text-accent font-medium hover:underline">
            Browse all {meta.trains} trains →
          </Link>
        </div>
      </section>
      <ForecastPreview train={example.number} name={example.name} station="BRC" stationName="Vadodara Jn" delay={25} rows={exampleRows} />
      <section className="mt-6 grid items-start lg:grid-cols-2 gap-6">
        <Panel kicker={`${meta.testRuns.toLocaleString("en-IN")} test runs`} title="How accurate are the forecasts?">
          <p className="text-sm text-muted leading-relaxed">
            The model reduced average error by <strong className="text-accent">{methodValue(ML, "skill_vs_scheduled_pct")}%</strong>,
            from {ttMae.toFixed(1)} minutes for the timetable to {mlMae.toFixed(1)} minutes.
          </p>
          <MethodsChart methods={insights.methods} />
          <p className="text-xs text-muted mb-4">
            Mean absolute error in minutes with 95% confidence intervals. Tested on runs starting {meta.cutoff}.
          </p>
          <Link href="/insights" className="text-sm text-accent font-medium hover:underline">Explore results →</Link>
        </Panel>
        <Panel kicker="Train directory" title="Popular trains">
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
