import type { Metadata } from "next";
import CountUp from "@/components/CountUp";
import { AccumulationChart, DistributionChart, ErrorCurves, ImportanceChart, MethodsChart, MonthlyChart } from "@/components/insights/Charts";
import { CalendarExplorer, Leaderboard, PipelineFunnel } from "@/components/insights/Explorer";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { insights, trainSummaries } from "@/lib/catalog";
import history from "@/data/history.json";

export const metadata: Metadata = { title: "Research insights" };

const fmtP = (p: number) => (p < 0.001 ? "< 0.001" : p.toFixed(3));

export default function InsightsPage() {
  const m = insights.meta;
  const ml = insights.methods.find((x) => x.method.startsWith("ML"))!;
  return (
    <div className="space-y-4">
      <PageHeader kicker="Research dashboard" title={<>Is an ML ETA better than the timetable? <span className="text-accent">Yes.</span></>}>
        {m.trains} trains, {m.runs.toLocaleString("en-IN")} runs between {m.firstRun} and {m.lastRun}. Models were trained on runs before{" "}
        {m.cutoff} and tested on the {m.testRuns.toLocaleString("en-IN")} runs after it ({m.testForecasts.toLocaleString("en-IN")} forecasts).
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { v: ml.skill_vs_scheduled_pct, s: "%", d: 0, l: "Error reduction vs timetable", c: "var(--accent)" },
          { v: ml.within_15_min_pct, s: "%", d: 1, l: "ML ETAs within 15 minutes", c: "var(--text)" },
          { v: m.onTimePct, s: "%", d: 1, l: "Runs arriving on time (≤ 15 min)", c: "var(--text)" },
          { v: m.intervalCoverage, s: "%", d: 1, l: "Coverage of the 80% ETA window", c: "var(--text)" },
        ].map((k) => (
          <div key={k.l} className="panel p-5">
            <div className="text-3xl font-semibold tabular-nums" style={{ color: k.c }}>
              <CountUp value={k.v} decimals={k.d} suffix={k.s} />
            </div>
            <div className="text-sm text-muted mt-1">{k.l}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <Panel kicker="H1 · primary hypothesis" title="Mean absolute ETA error (hold-out)">
          <MethodsChart methods={insights.methods} />
        </Panel>
        <Panel kicker="Dynamic forecasting" title="Error shrinks as the train approaches">
          <ErrorCurves byHorizon={insights.byHorizon} byProgress={insights.byProgress} />
        </Panel>
      </div>

      <Panel kicker="Hypothesis tests · α = 0.05" title="Decisions">
        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
          {insights.tests.map((t) => (
            <div key={t.id as string} className="rounded-xl border border-line p-4 bg-subtle ">
              <div className="flex items-center justify-between">
                <span className="font-mono font-medium">{t.id as string}</span>
                <Badge color={(t.decision as string).startsWith("Reject") ? "var(--ok)" : "var(--warn)"}>{t.decision as string}</Badge>
              </div>
              <p className="mt-2 text-sm">{(t.hypothesis as string).replace("H0: ", "")}</p>
              <div className="mt-2 text-xs text-muted">{t.test as string}</div>
              <div className="mt-2 text-xs font-mono">
                p {fmtP(t.p_value as number)} · n {(t.n as number).toLocaleString("en-IN")}
              </div>
              <div className="mt-1 text-xs text-muted">{t.effect_size as string}</div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel kicker="H3 · seasonality" title="Monthly arrival delay by category (drag or scroll to zoom)">
        <MonthlyChart monthByCategory={insights.monthByCategory} delayByMonth={insights.delayByMonth} />
      </Panel>

      <div className="grid lg:grid-cols-2 gap-4">
        <Panel kicker="H2 · category" title="How late do trains arrive?">
          <DistributionChart delayBuckets={insights.delayBuckets} />
        </Panel>
        <Panel kicker="H5 · accumulation" title="Delay builds up along the route">
          <AccumulationChart accumulation={insights.accumulation} />
        </Panel>
      </div>

      <Panel kicker="Explore" title="Every run of every train, day by day">
        <CalendarExplorer history={history as unknown as Record<string, [string, number][]>} trains={trainSummaries} />
      </Panel>

      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4">
        <Panel kicker="Punctuality leaderboard" title="Click a column to sort, a train to track it">
          <Leaderboard trains={trainSummaries} />
        </Panel>
        <div className="space-y-4">
          <Panel kicker="Explainability" title="What drives the forecast">
            <ImportanceChart importance={insights.importance} />
          </Panel>
          <Panel kicker="Data preparation" title="From raw pages to clean observations">
            <PipelineFunnel log={insights.cleanLog} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
