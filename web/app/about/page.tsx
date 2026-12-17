import type { Metadata } from "next";
import { Badge, PageHeader, Panel } from "@/components/ui";
import { insights } from "@/lib/catalog";

export const metadata: Metadata = { title: "Method, data and API" };

const SOURCES = [
  ["etrain.info (Tripozo)", "robots.txt allows running-history pages; terms permit personal non-commercial use", "Historical data (1 year, 53 trains)", true],
  ["etrain.info live status", "Protected by a human-verification CAPTCHA", "Not used", false],
  ["NTES (enquiry.indianrail.gov.in)", "Rejects automated requests", "Not used", false],
  ["runningstatus.in", "Cloudflare bot challenge on every request", "Not used", false],
  ["ConfirmTkt, RailYatri", "Terms of use forbid robots, scrapers and automated access", "Not used", false],
  ["RailRadar API", "Official developer REST API with a key (free plan: 500 calls/month)", "Live status, when RAILRADAR_API_KEY is set", true],
] as const;

const FEATURES = [
  ["Current state", "delay at the observation station i; change since the previous reporting station (momentum)"],
  ["Route position", "km travelled, km and scheduled minutes still to go, stops ahead, share of route done, route length"],
  ["Timing", "scheduled hour at target station j, day of week, month"],
  ["Train history", "historical mean delay at i and j (training period only); mean delay at i and j over the last 7 runs that left at least 2 days earlier"],
  ["Identity", "train, category and zone (categorical)"],
];

const API = [
  ["GET /api/trains", "The 53 modelled trains with their reporting stations"],
  ["GET /api/live/{train}", "Live (RailRadar) or model-estimated position, delay and ML ETA at every station ahead"],
  ["GET /api/eta?train=&station=&delay=&runDate=&prevDelay=", "Forecast ETAs and 80% ranges after a delay is observed at a station"],
];

export default function AboutPage() {
  const m = insights.meta;
  return (
    <div className="space-y-4">
      <PageHeader kicker="Method" title="How RailPulse works">
        A prototype for Smart India Hackathon problem statement 26028 (Railways): dynamic train ETA forecasting from historical
        running data, tested against the null hypothesis that an ML ETA is no better than the scheduled ETA.
      </PageHeader>

      <div className="grid lg:grid-cols-2 gap-4">
        <Panel kicker="01 · Data" title="Collection and ethics">
          <div className="space-y-2">
            {SOURCES.map(([name, finding, use, ok]) => (
              <div key={name} className="flex flex-col sm:flex-row gap-2 sm:gap-3 rounded-xl border border-line p-3 bg-subtle">
                <Badge color={ok ? "var(--ok)" : "var(--bad)"}>{ok ? "Used" : "Not used"}</Badge>
                <div className="text-sm wrap-anywhere">
                  <div className="font-medium">{name}</div>
                  <div className="text-xs text-muted">{finding}</div>
                  {ok && <div className="text-xs mt-0.5">{use}</div>}
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted mt-3">
            Collection pauses 2 seconds between requests, identifies itself as an academic study, solves no CAPTCHAs and rotates no
            IPs. Raw pages are archived for audit.
          </p>
        </Panel>

        <Panel kicker="02 · Forecasting" title="One forecast per (station i, later station j)">
          <p className="text-sm text-muted">
            When a train reports its delay at station <i>i</i>, RailPulse predicts its delay — and so its ETA — at every later
            station <i>j</i>. ETA = scheduled time at <i>j</i> + predicted delay. A gradient-boosted tree model
            (scikit-learn HistGradientBoostingRegressor, absolute-error loss) predicts the change in delay from <i>i</i> to{" "}
            <i>j</i>; two quantile models give the 10th–90th percentile window.
          </p>
          <div className="mt-3 space-y-2">
            {FEATURES.map(([k, v]) => (
              <div key={k} className="text-sm">
                <span className="font-medium">{k}: </span>
                <span className="text-muted">{v}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted mt-3">
            The trees are exported from Python to JSON and evaluated in TypeScript on the server, so predictions on this site are
            identical to the research pipeline (verified on 300 random cases).
          </p>
        </Panel>

        <Panel kicker="03 · Validation" title="Temporal hold-out and hypothesis tests">
          <ul className="text-sm text-muted space-y-2 list-disc pl-5">
            <li>
              Training: runs before {m.cutoff} ({m.trainRuns.toLocaleString("en-IN")} runs). Test: the last 90 days ({m.testRuns.toLocaleString("en-IN")} runs, {m.testForecasts.toLocaleString("en-IN")} forecasts) — never seen by the model.
            </li>
            <li>Benchmarks: the timetable (H0), carrying the current delay forward, and the train&apos;s historical average delay.</li>
            <li>
              Forecasts within a run are correlated, so the tests compare run-level mean absolute errors with a one-sided Wilcoxon
              signed-rank test, and confidence intervals come from a cluster bootstrap over runs.
            </li>
            <li>Secondary hypotheses: category (Kruskal-Wallis), fog season (Mann-Whitney U), day of week, delay accumulation (Spearman).</li>
          </ul>
        </Panel>

        <Panel kicker="04 · API" title="Use the model from your own code">
          <div className="space-y-2">
            {API.map(([path, text]) => (
              <div key={path} className="rounded-xl border border-line p-3 bg-subtle">
                <code className="text-xs text-accent break-all">{path}</code>
                <div className="text-xs text-muted mt-1">{text}</div>
              </div>
            ))}
          </div>
          <pre className="mt-3 text-xs bg-subtle border border-line rounded-xl p-3 overflow-x-auto text-muted">
            curl &quot;/api/eta?train=12951&amp;station=BRC&amp;delay=25&quot;
          </pre>
        </Panel>
      </div>

      <Panel kicker="05 · Limitations" title="Read the results with care">
        <ul className="text-sm text-muted grid md:grid-cols-2 gap-x-8 gap-y-2 list-disc pl-5">
          <li>Historical data comes from a third-party aggregator not affiliated with Indian Railways.</li>
          <li>Delays are recorded at major reporting stations only, not at every halt.</li>
          <li>Without a live feed, positions are estimates from the timetable and recent runs, not real GPS.</li>
          <li>Only one full fog season is in the data; peak-fog accuracy is less certain.</li>
          <li>The 80% ETA window covered {m.intervalCoverage}% of outcomes in testing — slightly too narrow.</li>
          <li>53 premier and long-distance trains: results do not generalize to suburban or freight services.</li>
        </ul>
      </Panel>

      <Panel kicker="Project" title="Credits">
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="text-xs text-muted">Student</div>
            Govindu Aruna · BCA, Amity University Online
          </div>
          <div>
            <div className="text-xs text-muted">Project guide</div>
            Pushpak Gadge, Remote Desktop Engineer, HCL Technologies
          </div>
          <div>
            <div className="text-xs text-muted">Data snapshot</div>
            Collected {m.collected}; model trained through {m.lastRun}
          </div>
        </div>
      </Panel>
    </div>
  );
}
