# Dynamic Train ETA Forecasting

A prototype for **SIH 2026 problem statement 26028** (Railways): *Dynamic train ETA forecasting — predict delays from historical running data.*

The system collects one year of running history for a basket of 53 long-distance Indian Railways trains from a public train-status site, cleans it, trains a machine-learning model that updates a train's ETA at every downstream station each time the train reports its delay, and tests whether that ML ETA beats the timetable. Results are published as figures, an interactive dashboard and a JSON API that serves live ETA forecasts.

**Primary hypothesis.** H0: an ML ETA is no better than the scheduled ETA (mean absolute error comparison).

## Contents

- [Quick start](#quick-start)
- [Data source and ethics](#data-source-and-ethics)
- [Research methodology](#research-methodology)
- [Forecasting methodology](#forecasting-methodology)
- [Headline results](#headline-results)
- [Outputs](#outputs)
- [Project structure](#project-structure)
- [Limitations](#limitations)
- [Web application and live status](#web-application-and-live-status)
- [Project report](#project-report)
- [Continuing data collection](#continuing-data-collection)

## Quick start

```sh
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r requirements.txt

.venv/bin/python run.py collect   # fetch schedules + 1-year running history (about 8 minutes)
.venv/bin/python run.py build     # clean, train and evaluate models, test hypotheses, render outputs (about 3 minutes)
.venv/bin/python -m pytest        # unit tests
.venv/bin/uvicorn train_eta.api:app --port 8000   # JSON API
```

Open `output/dashboard.html` in a browser for the static dashboard. `run.py build` also exports the model and data to `web/data/` for the RailPulse web app:

```sh
cd web && npm install
npm run check          # TypeScript model reproduces the Python predictions exactly
npm run dev            # http://localhost:3000
```

The deployed app (https://railpulse-kappa.vercel.app) has a live tracker for all 53 trains, a what-if delay simulator, a replay of hold-out journeys and a research dashboard. See [web/README.md](web/README.md). Data collection needs no API key.

Example forecast: train 12951 (Mumbai Rajdhani) reported 25 minutes late at Vadodara (BRC):

```sh
curl "http://localhost:8000/eta?train=12951&station=BRC&delay=25&run_date=2026-12-17"
```

## Data source and ethics

The problem statement asks for data from public train-status sites. Candidate sources were checked on 17 December 2026:

| Source | Finding | Used |
|---|---|---|
| NTES (enquiry.indianrail.gov.in) | Rejects automated requests ("Request Rejected") | No |
| runningstatus.in | Cloudflare bot challenge on every request | No |
| ixigo | `robots.txt` disallows `/api/` and train search paths; history is served by private APIs | No |
| RailYatri, ConfirmTkt, Where is my Train | Live status only, through apps or private APIs; no per-run history pages | No |
| **etrain.info (Tripozo)** | `robots.txt` allows all paths except `/pnr-status/`; terms permit personal non-commercial use; public *Running History* page per train with the delay at each major station for every run in the last week, month, 3 months, 6 months or year | **Yes** |

For each train the collector makes three requests: one to resolve the train's canonical page address, then the timetable (`/train/<train>/schedule`) and the one-year running history (`/train/<train>/history?d=1y`). It pauses 2 seconds between requests, backs off exponentially on errors, identifies itself as an academic study, and solves no CAPTCHAs, rotates no IPs and logs into no account. A full collection is about 160 requests. Every raw page is archived (gzipped) in `data/raw/<date>/` for audit and reproducibility.

**What one observation is:** the delay in minutes (negative = early) of one run of a train at one reporting station, where the run is identified by the date it left its origin. The timetable adds the station's distance from origin and its scheduled time.

## Research methodology

| Element | Choice |
|---|---|
| Research design | Causal-comparative / predictive: out-of-sample comparison of forecasting methods on observational running data, plus descriptive analysis of punctuality |
| Population | Long-distance (non-suburban) Indian Railways passenger train runs |
| Sampling technique | Non-probability purposive sampling of 53 trains, stratified by category (10 Rajdhani, 7 Shatabdi, 7 Vande Bharat, 4 Duronto, 25 Superfast/Mail/Express) and covering 12 of the 17 railway zones; census of all runs between 11 December 2025 and 10 December 2026 |
| Data collection | Automated collection of public etrain.info timetable and running-history pages |
| Data preparation | Missing-value removal, plausibility filter (delay below -180 or above 1,440 minutes), matching of reporting stations to the current timetable, derived variables (distance travelled, share of route, scheduled time, day of week, month, fog season, on-time flag, train-relative delay) |
| Data analysis | Gradient-boosted tree regression; comparison against three benchmarks on a temporal hold-out; Wilcoxon signed-rank, Kruskal-Wallis, Mann-Whitney U and Spearman tests; cluster bootstrap confidence intervals; permutation feature importance |
| Significance level | alpha = 0.05 |

### Hypotheses

| ID | Null hypothesis (H0) | Test |
|---|---|---|
| **H1** | **The ML ETA is no better than the scheduled ETA (MAE)** | One-sided Wilcoxon signed-rank on run-level MAE |
| H1b | The ML ETA is no better than carrying the current delay forward | Same |
| H1c | The ML ETA is no better than the train's historical average delay | Same |
| H1d | At departure, the ML ETA is no better than the scheduled ETA | Same, forecasts made at origin only |
| H2 | Arrival delay does not differ between train categories | Kruskal-Wallis |
| H3 | Fog-season (December–February) arrival delays are not higher than in other months | One-sided Mann-Whitney U |
| H4 | Arrival delay does not differ by day of week | Kruskal-Wallis |
| H5 | No monotonic association between share of route travelled and mean delay | Spearman |

H3 and H4 use the **train-relative delay** (delay minus the train's median delay at that station), so chronically late trains do not drive the result.

## Forecasting methodology

**Forecasting task.** When a running train reports its delay at station *i*, forecast its delay, and so its ETA, at every later station *j* of the same run. ETA = scheduled time at *j* + forecast delay, so the ETA error in minutes equals the delay error. Each (run, *i*, *j*) triple is one forecast. Forecasts are made and scored at up to 12 evenly spaced reporting stations per train (always including origin and destination), so trains with 100 halts do not dominate the sample.

**Methods compared.**

| Method | Forecast delay at *j* |
|---|---|
| Scheduled ETA (H0 benchmark) | 0 (the timetable) |
| Current delay carried forward | Delay just observed at *i* |
| Historical average delay | The train's mean delay at *j* in the training period |
| ML (gradient boosting) | Delay at *i* + predicted change from *i* to *j* |

**ML model.** `HistGradientBoostingRegressor` (scikit-learn) with absolute-error loss, which targets the median and so minimizes MAE. Features:

- **Current state:** delay at *i*, and the change in delay since the previous reporting station (momentum).
- **Route position:** distance travelled, distance and scheduled minutes still to go, stops ahead, share of route done, route length.
- **Timing:** scheduled hour of arrival at *j*, day of week, month.
- **Train history:** the train's historical mean delay at *i* and *j* (training period only), and its mean delay at *i* and *j* over its last 7 runs that left at least 2 days earlier. The 2-day gap means those runs had finished before the forecast was made.
- **Identifiers (categorical):** train, category and zone.

Two quantile models (10th and 90th percentile) give an 80% ETA window.

**Validation.** Temporal hold-out: models are fitted on runs that started before 12 September 2026 and evaluated on the last 90 days of runs (4,149 runs, 201,163 forecasts). Historical features are computed from the training period only, so no information from the hold-out leaks into the model. Forecasts within a run are correlated, so the hypothesis tests use one value per run (its MAE under each method), and confidence intervals come from a cluster bootstrap over runs (2,000 resamples). The model served by the API is refitted on all runs.

## Headline results

Sample: 395,531 station observations, 16,735 runs, 53 trains, 11 December 2025 to 10 December 2026. Full numbers are in `output/results.md`.

- **H1 rejected — the ML ETA is much better than the timetable.** Hold-out MAE is 26.1 minutes against 56.7 minutes for the scheduled ETA, a 54% reduction (95% CI 52% to 56%). ML is more accurate in 82% of runs (p < 0.001). 59% of ML ETAs are within 15 minutes, against 39% of scheduled ETAs.
- **ML also beats the simple dynamic benchmarks.** Carrying the current delay forward gives 35.7 minutes (ML is 27% better) and the historical average gives 41.9 minutes (ML is 38% better). Both p < 0.001.
- **Forecasts improve as the journey progresses.** With under 100 km to go, ML MAE is 5.8 minutes (81% better than the timetable); with over 1,500 km to go it is 60.9 minutes (32% better). Even before departure (H1d), ML MAE is 26.2 against 46.8 minutes, because recent runs reveal the train's current pattern.
- **What drives the forecast:** the train's recent and historical delay gain between the two stations, and the current delay. Day of week and calendar month add little once these are known.
- **Punctuality differs sharply by category (H2).** Within 15 minutes at destination: Vande Bharat 86%, Shatabdi 81%, Rajdhani 72%, Duronto 63%, Superfast/Mail/Express 51%. Overall, 64% of runs arrive within 15 minutes.
- **Fog season (H3).** December–February arrivals average 85 minutes late against 42 minutes in other months. December 2025 was the worst month (median 96 minutes, 35% on time).
- **Day of week (H4)** is statistically significant but negligible (epsilon-squared = 0.001).
- **Delay accumulates along the route (H5,** rho = 0.49). Premium trains recover time near the destination (timetable slack); Mail/Express trains keep losing time. Howrah Mail (12809) and Gitanjali (12859) were late on every run (median 5.7 and 4 hours), almost all of it lost between Bilaspur and Howrah.
- **ETA window:** the nominal 80% interval covered 75% of hold-out outcomes (median width 49 minutes), so it is slightly too narrow.

## Outputs

| Path | Contents |
|---|---|
| `output/results.md` | Auto-generated results summary with all tables |
| `output/figures/*.png` | Ten report figures (Times New Roman, sized for a 2 MB document) |
| `output/dashboard.html` | Interactive dashboard: method comparison, error by horizon and progress, monthly delay, categories, punctuality, feature importance, tests |
| `output/tables/*.csv` | Method comparison, error breakdowns, hypothesis tests, feature importance, punctuality tables, a 50,000-row sample of hold-out forecasts |
| `output/summary.json` | Study summary served by the API |
| `output/model.pkl` | Deployment model (refitted on all runs) |
| `data/train_eta.db` | SQLite database: `trains`, `schedule`, `delays` |
| `data/station_delays_clean.csv` | Cleaned station-level analysis dataset |
| `data/raw/<date>/` | Raw timetable and history pages (gzipped HTML) |

### API

| Endpoint | Returns |
|---|---|
| `GET /` | Study summary: sample, hold-out period, method comparison, tests |
| `GET /trains` | Trains in the model |
| `GET /trains/{train_no}/stations` | Reporting stations with distance and scheduled time |
| `GET /eta?train=&station=&delay=&run_date=&prev_delay=` | For each later station: scheduled time, forecast delay with 80% interval, ETA, historical average delay |

## Project structure

```
train_eta/
  config.py     train basket, paths, collection, split and model settings
  collect.py    page client, HTML parsers, raw archive, SQLite storage
  clean.py      cleaning and derived variables
  model.py      forecast pairs, features, gradient boosting, baselines, live forecast
  stats.py      hypothesis tests, bootstrap, error breakdowns, punctuality
  report.py     figures and HTML dashboard
  pipeline.py   end-to-end build and results summary
  api.py        FastAPI JSON API
run.py          CLI: collect | build | all
  export.py     JSON export of the model and data for the web app
scripts/collect_weekly.sh   scheduled weekly run
tests/          unit tests (pytest)
web/            RailPulse Next.js app (Vercel)
report/         report sources, build scripts and generated documents
```

## Limitations

1. **Secondary, unofficial source.** etrain.info states that its data is collected from various sources and has no affiliation with Indian Railways. Its accuracy cannot be checked independently.
2. **Delay definition.** The source gives one delay per station without saying whether it is arrival or departure delay. It is treated as arrival delay, and as departure delay at the origin.
3. **Major stations only.** The running history covers reporting stations, not every halt, and analysis uses up to 12 checkpoints per train. 2,634 observations at stations no longer in the current timetable (route changes during the year) were dropped.
4. **Simulated real time.** The hold-out replays recorded delays. A live system would also face reporting latency and missing updates from NTES.
5. **One year, one fog season.** Only one full fog season (December 2025 – February 2026) is in the data, and it falls in the training period. The hold-out (September–December 2026) includes only early December fog, so accuracy in peak fog is less certain.
6. **Purposive sample.** 53 premier and long-distance trains. Suburban, passenger and freight services are excluded, so results cannot be generalized to all of Indian Railways. Non-daily trains contribute fewer runs (for example, 12437 has 52).
7. **Shared shocks.** Fog and network disruptions affect many trains on the same day. The run-level test and run-cluster bootstrap do not capture this day-level correlation, so the p-values are somewhat optimistic. The effect sizes are large enough that the conclusions do not depend on them.
8. **Interval calibration.** The 80% ETA window covers 75% of outcomes. A conformal-prediction calibration step would fix this.

## Web application and live status

RailPulse (`web/`) is a Next.js 16 app deployed on Vercel. The gradient-boosted trees are exported to `web/data/model.json` and evaluated by a TypeScript port (`web/lib/model-core.ts`); `npm run check` confirms that it reproduces the Python predictions to 0.0 minutes on 300 random cases and 5 full forecasts.

Live running status cannot be scraped responsibly: etrain.info's live status is CAPTCHA-protected, NTES rejects automated requests, and the terms of ConfirmTkt and RailYatri forbid robots. The app therefore uses the official RailRadar developer API when `RAILRADAR_API_KEY` is set (cached 5 minutes per train to stay within the free 500 calls a month). Without a key it shows a clearly labeled model estimate of the train's position, and users can report an observed delay to re-forecast every station ahead.

## Project report

`report/` builds the Amity submission documents (APA 6th, Times New Roman 12 pt, double-spaced, running head) as PDF, DOCX and DOC:

```sh
uv pip install --python .venv/bin/python -r report/requirements.txt   # python-docx, pypdf; also needs pandoc and Google Chrome
.venv/bin/python report/build/build.py          # full report, main (condensed) report, extended abstract
node report/build/capture-app.mjs http://localhost:3210   # refresh app screenshots
```

Student and guide details live in `report/build/details.json`. Submission text for the portal is in `report/SUBMISSION_FORM.md`.

## Continuing data collection

etrain.info serves a rolling one-year window. Each collection upserts runs into `data/train_eta.db` keyed by train, run date and station, so repeated collection extends the history beyond one year. `scripts/collect_weekly.sh` runs `collect` and `build`. Schedule it with cron:

```
0 6 * * 1 /path/to/train-ETA/scripts/collect_weekly.sh >> /path/to/train-ETA/data/cron.log 2>&1
```

To add trains, append their numbers to `TRAINS` in `train_eta/config.py`.
