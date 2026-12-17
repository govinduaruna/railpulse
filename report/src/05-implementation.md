# Chapter 5: Implementation and Testing

This chapter explains how the design of Chapter 4 was built. It covers the development environment, the project structure, each Python module, the port of the model to TypeScript, the web application, testing, and deployment.

## 5.1 Development Environment

The system was developed on macOS. The research pipeline uses Python with pandas for data handling (McKinney, 2010), NumPy for arrays (Harris et al., 2020), SciPy for statistical tests (Virtanen et al., 2020) and scikit-learn for modeling (Pedregosa et al., 2011). The web application uses Next.js (Vercel, n.d.) with React and TypeScript, and Apache ECharts for charts (Li et al., 2018). Table 5.1 lists the tools and their versions.

| Area | Tool | Version | Purpose |
|---|---|---|---|
| Research | Python | 3.12 | Pipeline language |
| Research | requests | 2.34.2 | HTTP client for collection |
| Research | pandas | 3.1.2 | Data frames, joins, as-of merge |
| Research | NumPy | 2.5.5 | Numerical arrays |
| Research | SciPy | 1.18.1 | Hypothesis tests |
| Research | scikit-learn | 1.10.0 | Gradient boosting, permutation importance |
| Research | matplotlib | 3.11.2 | Report figures |
| Research | Plotly | 7.2.0 | Interactive HTML dashboard |
| Research | FastAPI | 0.168.1 | Local JSON API |
| Research | pytest | 9.2.0 | Unit tests |
| Web | Node.js | 26.5 | JavaScript runtime and check scripts |
| Web | Next.js | 16.5.3 | Application framework (App Router) |
| Web | React | 19.3.1 | User interface library |
| Web | TypeScript | 5 | Typed JavaScript |
| Web | Tailwind CSS | 4.3.3 | Styling |
| Web | Apache ECharts | 6.1.0 | Interactive charts |
| Platform | macOS | — | Development |
| Platform | Vercel | — | Hosting |

: Table 5.1: Development tools and versions

*Note.* Source: `requirements.txt` and `web/package.json`.

## 5.2 Project Structure

The repository keeps the two halves of the system in separate folders:

```text
train_eta/      config, collect, clean, model, stats, report, pipeline, export, api
tests/          test_train_eta.py (pytest)
run.py          command line: collect | build | all
data/           train_eta.db, raw/<date>/, station_delays_clean.csv
output/         results.md, figures/, tables/, dashboard.html, model.pkl
web/app/        pages and api/ route handlers
web/components/ client components (LiveView, RouteTrack, Replay, insights/)
web/lib/        model-core, live, live-map, schedule, data, catalog
web/data/       exported JSON files
web/scripts/    parity.ts, live-check.ts
```

All study settings (train list, pause between requests, thresholds, hold-out length, number of checkpoints, interval and random seed) are defined once in `train_eta/config.py`.

## 5.3 Data Collection Module

The collector (`collect.py`) requests three pages per train from etrain.info (Tripozo Private Limited, n.d.).

**Slug resolution.** Pages are addressed by a slug such as `Test-Exp-12345`. The collector first requests `/train/x-<number>/history`; the site redirects any name before the number to the canonical slug, which is read from the page. This step is needed because the redirect drops the `?d=` query parameter, so the one-year history must be requested again with the canonical slug as `/train/<slug>/history?d=1y`. The timetable is then requested from `/train/<slug>/schedule`.

**History parsing.** The history page embeds a JavaScript array named `tooltipData`. Its header holds one label per reporting station, and each row has the form `[new Date(2026,10,11),0,12,-4]`. Regular expressions extract the station labels and the rows. JavaScript months are zero-based, so the parser adds one to the month: `Date(2026,10,11)` is 11 November 2026. Non-numeric cells become missing values. The train's category, zone and running days are read from the page text.

**Schedule parsing.** A regular expression reads each timetable row: station code, name, distance and the arrival and departure cells. A time such as "17:20 (Day 2)" is converted to minutes after midnight of day 1, here 1,440 + 1,040 = 2,480. "Source" and "Destination" cells become missing values.

**Storage.** Train rows are written with `INSERT OR REPLACE` on the train number. The schedule of a train is deleted and re-inserted, since the newest timetable is the reference. Delays are written with `INSERT OR REPLACE` on (train, run date, station), so a later collection adds new runs without duplicating old ones. Raw pages are saved gzipped in `data/raw/<date>/`.

**Rate limiting.** The client waits two seconds before every request, sends the User-Agent "TrainETAResearch/1.0 (academic study; non-commercial)", and uses a 45-second timeout. On status 429 or 5xx it backs off for 4, 8, 16 and 32 seconds over four attempts. A train that still fails is logged and skipped. The full collection on 17 December 2026 took about 160 requests.

## 5.4 Cleaning Module

The cleaning module (`clean.py`) loads the three tables and applies four steps. Of 421,367 raw observations (16,893 runs), 398,176 had a delay value. Eleven implausible delays below −180 or above 1,440 minutes were removed. The remaining rows were joined to the current timetable on train and station, where the first occurrence of a station is used and its scheduled time is the arrival time (or departure time at the origin). This join dropped 2,634 rows at stations no longer in the timetable, leaving 395,531 rows from 16,735 runs.

Service types are mapped to five category groups by keyword. The derived variables of Section 4.3.2 are then added. The train-relative delay subtracts the train's median delay at that station, so that pooled tests are not driven by trains that are always late. Destination rows give 16,733 runs that reached their destination, used for punctuality analysis.

## 5.5 Forecasting Module

**Pairs and checkpoints.** `checkpoints()` selects up to 12 evenly spaced stations per train with `numpy.linspace` over station positions, which always keeps the first and last. `make_pairs()` first computes momentum on the full station sequence of each run, then keeps checkpoints, numbers them, and self-joins each run to form every pair with *j* after *i*. Distance, time and position features are computed from the two sides of the pair.

**Recent features.** For each train and station, a rolling mean of the last 7 delays (at least 2) is computed by run date. A pandas as-of merge then attaches to each pair the latest rolling mean whose run date is at least two days before the pair's run date:

```python
left["lookup"] = left["run_date"] - pd.Timedelta(days=config.RECENT_GAP_DAYS)
merged = pd.merge_asof(left.sort_values("lookup"), right, on="lookup",
                       by=["train_no", "station"], direction="backward")
```

**Historical features.** Historical means per train and station are computed from the training panel only (runs before the cutoff), so no hold-out outcome leaks into a feature.

**Fitting.** The cutoff is the last run date minus 89 days, which gives 12 September 2026. Pairs before it form the training set (608,867 forecasts from 12,586 runs) and the rest the hold-out set (201,163 forecasts from 4,149 runs). Three `HistGradientBoostingRegressor` models are fitted on the target `delay_j − cur_delay`: one with absolute-error loss and two with quantile loss at 0.1 and 0.9. The median model used all 400 iterations.

**Evaluation.** For each hold-out pair the module computes the scheduled forecast (zero delay), carry-forward (current delay), historical average at *j* (current delay if the station was not seen in training) and the ML forecast, then the error and absolute error of each.

**Permutation importance.** Importance is measured on 20,000 hold-out pairs as the increase in MAE when one feature is shuffled, with five repeats. This approach follows the permutation idea of Breiman (2001).

Finally, `fit_deployment()` refits the three models on all runs, with history features over the full period, and saves them as `output/model.pkl`.

## 5.6 Statistics and Reporting Modules

**Bootstrap.** Forecasts from the same run are correlated, so confidence intervals use a cluster bootstrap over runs (Cameron et al., 2008; Efron & Tibshirani, 1993). The module sums absolute errors and counts per run, draws 2,000 resamples of runs with a fixed seed, and takes the 2.5th and 97.5th percentiles of the resampled MAE and skill.

**Wilcoxon test.** For each comparison the module computes one MAE per run and method, and applies a one-sided Wilcoxon signed-rank test (Wilcoxon, 1945) to the differences, with the alternative that the ML error is smaller. The other tests use Kruskal-Wallis with ε² (Kruskal & Wallis, 1952), one-sided Mann-Whitney with rank-biserial *r* (Mann & Whitney, 1947) and Spearman's ρ (Spearman, 1904).

**Outputs.** `report.py` draws ten matplotlib figures in a serif font and builds `dashboard.html` with Plotly. `pipeline.py` writes eleven CSV tables, a 50,000-row sample of hold-out forecasts, `summary.json`, and `results.md`, a summary with every table generated from the results.

## 5.7 Porting the Model to the Web

The web application had to run the same model without Python. `export.py` reads the internal structure of each fitted regressor and writes every tree as flat arrays: feature index, threshold, left and right child, leaf value, leaf flag, missing-value direction, categorical flag and bitset index. It also writes the baseline prediction, the category lists of scikit-learn's internal ordinal encoder, and the bitsets of known categories.

`model-core.ts` reverses this. Train, category and zone codes are first ordinal-encoded exactly as scikit-learn does; an unseen category becomes missing. Each tree is then walked from the root (condensed excerpt):

```typescript
while (!t.leaf[node]) {
  const v = x[t.feature[node]];
  if (Number.isNaN(v)) node = t.missingLeft[node] ? t.left[node] : t.right[node];
  else if (t.categorical[node]) {
    const cat = v & 0xff;
    if (inBitset(t.leftBitsets, t.bitset[node], cat)) node = t.left[node];
    else if (inBitset(reg.knownBitsets, reg.fIdxMap[t.feature[node]], cat)) node = t.right[node];
    else node = t.missingLeft[node] ? t.left[node] : t.right[node];
  } else node = v <= (t.threshold[node] as number) ? t.left[node] : t.right[node];
}
```

A categorical split stores the set of categories that go left as a bitset of 32-bit words. Category *c* goes left if bit *c* mod 32 of word ⌊*c*/32⌋ is set. Known categories that are not in the set go right, and unknown ones follow the missing-value direction. The prediction is the baseline plus the sum of leaf values.

**Bug found during porting.** The first parity check failed. Some split nodes have an infinite threshold. Python's JSON writer cannot store infinity, so these values became `null`, and in JavaScript the comparison `v <= null` treats `null` as 0. Rows were sent down the wrong branch. The fix clips thresholds before export:

```python
"threshold": [float(np.clip(v, -1e300, 1e300)) for v in n["num_threshold"]],
```

A second difference came from inputs. Some per-station inputs in `trains.json`, such as the historical and recent mean delays, were first exported in rounded form, which changed some forecasts by 1 to 5 minutes. Exporting them at full precision removed the difference. Final delays are rounded half-to-even, as in Python. The parity script now reports a maximum difference of 0.0 minutes on 300 random feature rows and 0 mismatched rows across five full forecasts.

## 5.8 Web Application

**Route handlers.** The three API routes of Table 4.3 live in `web/app/api/`. `lib/data.ts` reads `model.json` and `trains.json` from disk once per server instance. The live route calls `connection()` so that it runs at request time, and passes the train to `getLiveStatus()`, which uses the cached RailRadar fetch (RailRadar, n.d.). A condensed excerpt follows:

```typescript
async function fetchRailRadar(train: string): Promise<ProviderResult> {
  "use cache: remote";
  cacheLife({ stale: 60, revalidate: 300, expire: 900 });
  const res = await fetch(`${RAILRADAR}/trains/${encodeURIComponent(train)}/live`, {
    headers: { Authorization: `Bearer ${process.env.RAILRADAR_API_KEY}` },
    signal: AbortSignal.timeout(8000),
  });
  // ...error handling and response parsing
}
```

The response is then mapped onto the reporting stations by `lib/live-map.ts`, or replaced by the estimated mode built from `lib/schedule.ts`.

**Cache Components and pages.** `cacheComponents` is enabled in `next.config.ts`. Static pages import the small JSON files directly and are prerendered, and `generateStaticParams()` prerenders one tracker page per train. The interactive parts are client components.

**LiveView.** Figure 5.1 shows the tracker for train 12951. `LiveView` loads `/api/live/<train>` and polls it every 60 seconds; a countdown ring shows the time to the next refresh. A badge shows LIVE, ESTIMATED or SCENARIO. Tiles give the current delay, next station, destination ETA and its 80% range.

![Figure 5.1: Live tracker for train 12951](images/app-live.jpg){width=85%}

*Note.* Source: RailPulse web application, screenshot by the author (2026).

**RouteTrack and TrajectoryChart.** `RouteTrack` is an SVG strip scaled by distance. Stations are circles colored by delay, filled when passed and hollow when forecast, and an accent-colored marker shows the train's position. `TrajectoryChart` plots actual delays, the ML forecast as a dashed line from the last actual point, the historical average, and the 80% band, drawn as a stacked area of the lower bound and the band width.

**What-if simulator.** Figure 5.2 shows the simulator. The user picks a station, sets a delay with a slider (−30 to 600 minutes) and may add the previous delay. Each change is debounced for 250 ms and then sent to `/api/eta`. The answer replaces the forecasts in the chart, track and table until the user resets it.

![Figure 5.2: What-if simulator](images/app-whatif.jpg){width=85%}

*Note.* Source: RailPulse web application, screenshot by the author (2026).

**Replay player.** Figure 5.3 shows the replay page. For each train, three hold-out runs (light, typical and heavy delay) can be played, paused, stepped or scrubbed. At each step the chart shows the actual delays so far and ahead, the ML forecast and band made at that station, the carry-forward and timetable forecasts, and faded earlier forecasts. A scoreboard compares the mean absolute errors.

![Figure 5.3: Replay of a hold-out journey](images/app-replay.jpg){width=85%}

*Note.* Source: RailPulse web application, screenshot by the author (2026).

**Insights charts.** Figure 5.4 shows the research dashboard. It uses ECharts through a small `EChart` wrapper: the method chart with confidence whiskers, error curves by horizon and progress, a zoomable monthly chart, delay distributions, accumulation curves, a calendar heatmap of every run, a sortable leaderboard, feature importance and a cleaning funnel.

![Figure 5.4: Research insights dashboard](images/app-insights.jpg){width=85%}

*Note.* Source: RailPulse web application, screenshot by the author (2026).

## 5.9 Testing

### 5.9.1 Strategy

Testing worked at four levels. Unit tests in pytest check parsers, pair building and leakage rules on a small synthetic panel with known answers. Two Node.js scripts check the TypeScript code against the Python model and a RailRadar-shaped fixture. The build and lint steps check types and code rules. Finally, every page was checked manually in a browser.

### 5.9.2 Test Cases

Table 5.2 lists the test cases.

| ID | Test case | Expected | Result |
|---|---|---|---|
| TC-01 | Parse "17:20 (Day 2)" and "Source (Day 1)" | 2,480 minutes; missing | Passed |
| TC-02 | Parse a history page | Metadata, slug, stations; `Date(2026,10,11)` read as 11 November | Passed |
| TC-03 | Parse a schedule page | Three stops with correct km and times | Passed |
| TC-04 | Build pairs for 4 stations | 6 pairs per run, all km ahead > 0 | Passed |
| TC-05 | Checkpoints with k = 3 | Origin and destination kept; momentum from previous reporting station | Passed |
| TC-06 | Historical features with test-period shock | Means equal training-period means | Passed |
| TC-07 | Recent features with shock on target day and day before | Mean of runs ≥ 2 days earlier | Passed |
| TC-08 | Wilcoxon direction | Reject when ML better; fail to reject when worse | Passed |
| TC-09 | Forecast function | One row per later station, ordered interval, valid ETA; error for unknown train | Passed |
| TC-10 | TypeScript parity, 300 rows | Maximum difference ≤ 10⁻⁶ min | Passed (0.0) |
| TC-11 | TypeScript parity, 5 forecasts | 0 mismatched rows | Passed |
| TC-12 | Live mapping fixture (12951 at BRC, 25 min late) | Observation BRC 25/10; four stations passed; forecasts for the rest; next RTM | Passed |
| TC-13 | Completed-run mapping | Phase completed, no observation, status arrived | Passed |
| TC-14 | Estimated mode, before departure | Upcoming, not started | Passed |
| TC-15 | Estimated mode, during run | Running, between stations | Passed |
| TC-16 | Estimated mode, after arrival | Running phase within slack, status arrived | Passed |
| TC-17 | API validation | 400 for invalid delay or date; 404 for unknown train or station | Passed |
| TC-18 | `next build` | Build succeeds, 64 routes | Passed |
| TC-19 | ESLint | No errors or warnings | Passed |
| TC-20 | Browser: home | Search, figures and chart render | Passed |
| TC-21 | Browser: train list | Filter, sort and links work | Passed |
| TC-22 | Browser: tracker | Badge, track, chart, table, refresh and what-if work | Passed |
| TC-23 | Browser: replay | Playback and scoreboard update | Passed |
| TC-24 | Browser: insights and about | All charts and the calendar render | Passed |

: Table 5.2: Test cases and results

*Note.* TC-01 to TC-09 are pytest unit tests; TC-10 to TC-16 run in `npm run check`. Source: author's testing (2026).

### 5.9.3 Problems Encountered and Solutions

Table 5.3 summarizes the main problems met during development.

| Problem | Solution |
|---|---|
| etrain.info redirect dropped the `?d=` parameter, returning a short history | Resolve the canonical slug first, then request `?d=1y` with it |
| Route changes created stations not in the current timetable | Inner join to the timetable; 2,634 rows dropped and reported |
| Trains with many stations dominated the pairs | Up to 12 evenly spaced checkpoints per train |
| Infinite tree thresholds became `null` in JSON and were compared as 0 | Clip thresholds to ±10³⁰⁰ before export |
| Live-status sources forbid or block automation | Official RailRadar API with a key, plus a labeled estimated mode |
| React Compiler lint rules rejected `setState` inside effects | Countdown computed from timestamps; first load scheduled by a timer |
| Vande Bharat trains labeled "T18" on the source site | Category keyword map treats "t18" as Vande Bharat |

: Table 5.3: Problems encountered and solutions

*Note.* Source: problems recorded by the author during development (2026).

## 5.10 Deployment

The application is deployed on Vercel (Vercel, n.d.) with `web/` as the project root. The only secret is the environment variable `RAILRADAR_API_KEY`; without it the site still works in estimated mode. Because the API routes read `model.json` and `trains.json` with the file system at run time, `next.config.ts` lists them under `outputFileTracingIncludes` so they are bundled with the serverless functions. The production build produces 64 routes, mostly prerendered pages, with three dynamic API routes.

Data is refreshed weekly by running `python run.py all`, which collects new runs, rebuilds the study, refits the model and exports the JSON files into `web/data/`, followed by a redeployment. Because collection upserts runs, each refresh extends the history beyond the site's one-year window. The live application is available at {{SITE_URL}}.
