# RailPulse: Complete Project Details

A full reference for everything used to build, test and deploy RailPulse: the data, the model, the statistics, the web application, the design decisions and the tooling.

- **Live site:** https://railpulse-kappa.vercel.app
- **Source code:** https://github.com/govinduaruna/railpulse
- **Title:** Dynamic Train ETA Forecasting Using Machine Learning on Indian Railways Running Data
- **Student:** Govindu Aruna (A9922524001547(el)), BCA, Amity University Online
- **Guide:** Pushpak Gadge, Remote Desktop Engineer, HCL Technologies
- **Problem statement:** SIH 2026 #26028 (Railways): dynamic train ETA forecasting; H0: an ML ETA is no better than the scheduled ETA (MAE comparison); data from public train-status sites.

---

## 1. What the project is

RailPulse predicts when a train will arrive at each station ahead, and keeps updating that prediction as the train reports its delay. It was trained on one year of public running history for 53 long-distance Indian trains and tested on the last 90 days, which the model never saw.

| Result (hold-out, 4,149 runs) | Value |
|---|---|
| ML ETA mean absolute error | 26.1 min (95% CI 25.1–27.2) |
| Scheduled (timetable) ETA error | 56.7 min |
| Improvement over the timetable | 54.0% (95% CI 52.2–55.8%) |
| Carry-forward ("delay stays the same") error | 35.7 min |
| Historical-average error | 41.9 min |
| ML ETAs within 15 minutes | 59.1% (timetable 39.4%) |
| H0 (ML no better than timetable) | Rejected, Wilcoxon p < 0.001 |

---

## 2. Data

| Item | Detail |
|---|---|
| Source | etrain.info public "Running History" and timetable pages (robots.txt allows; terms permit personal non-commercial use) |
| Rejected sources | NTES (blocks automation), runningstatus.in (bot challenge), ixigo (robots.txt), etrain.info live status (CAPTCHA), ConfirmTkt and RailYatri (terms forbid robots) |
| Collection | 17 Dec 2026; ~160 requests; 2-second pause; exponential back-off; academic User-Agent; raw pages archived gzipped in `data/raw/` |
| Sample | 53 trains: 10 Rajdhani, 7 Shatabdi, 7 Vande Bharat, 4 Duronto, 25 Superfast/Mail/Express; 12 zones |
| Period | Runs from 11 Dec 2025 to 10 Dec 2026 |
| Volume | 421,367 raw → 395,531 clean station observations; 16,735 runs |
| Storage | SQLite `data/train_eta.db` (tables `trains`, `schedule`, `delays`) |

---

## 3. Technology stack

### 3.1 Research pipeline (Python 3.12)

| Library | Version | Role |
|---|---|---|
| requests | 2.34.2 | HTTP collection |
| pandas | 3.1.2 | Data preparation |
| NumPy | 2.5.5 | Numerics |
| scikit-learn | 1.10.0 | HistGradientBoostingRegressor, permutation importance |
| SciPy | 1.18.1 | Wilcoxon, Kruskal-Wallis, Mann-Whitney, Spearman |
| matplotlib / Plotly | 3.11.2 / 7.2.0 | Report figures, static dashboard |
| FastAPI / uvicorn | 0.168.1 / 0.58.0 | Local JSON API |
| pytest | 9.2.0 | Unit tests |

### 3.2 Web application

| Technology | Version | Role |
|---|---|---|
| Node.js | 26.5 | Build and scripts |
| Next.js | 16.5.3 | App Router, route handlers, Cache Components, prerendering |
| React | 19.3.1 | UI |
| TypeScript | 5 | Typed code, model port |
| Tailwind CSS | 4.3.3 | Styling |
| Apache ECharts | 6.1.0 | Interactive charts |
| Vercel | Hobby plan | Hosting, serverless functions, remote cache |
| RailRadar API | v1 | Optional live position and delay |

### 3.3 Report tooling

pandoc 3.11, python-docx 1.2.0, pypdf 7.4.1, headless Google Chrome (DevTools protocol) for PDF printing and screenshots, macOS `textutil` for `.doc`.

---

## 4. Forecasting method

- **Forecast unit:** when a train reports its delay at station *i*, predict its delay at every later station *j* of the same run. ETA = scheduled time + predicted delay.
- **Checkpoints:** up to 12 evenly spaced reporting stations per train (origin and destination always), giving 810,030 (i, j) pairs.
- **Target:** change in delay from *i* to *j*; forecast = current delay + predicted change.
- **Features (20):** train, category, zone; current delay; momentum; km done, km ahead, scheduled minutes ahead, stops ahead, share of route done, route length; scheduled hour at *j*, day of week, month; historical mean delay at *i* and *j* and their difference (training period only); recent mean delay at *i* and *j* over the last 7 runs that left at least 2 days earlier, and their difference.
- **Models:** HistGradientBoostingRegressor with absolute-error loss (median) plus quantile models at 0.1 and 0.9 (80% window); learning rate 0.08, up to 400 iterations, 63 leaves, min 50 samples per leaf, L2 1.0.
- **Validation:** temporal hold-out; train on runs before 12 Sep 2026 (12,586 runs), test on the last 90 days (4,149 runs, 201,163 forecasts).
- **Benchmarks:** timetable (H0), carry-forward, historical average.
- **Tests:** run-level one-sided Wilcoxon signed-rank (H1–H1d); Kruskal-Wallis (H2, H4); Mann-Whitney U (H3); Spearman (H5); 2,000-sample cluster bootstrap over runs for CIs.

---

## 5. Architecture

```
etrain.info ──► collect.py ──► SQLite ──► clean.py ──► model.py / stats.py ──► report.py (figures, results.md)
                                                         │
                                                         └─► export.py ──► web/data/*.json
                                                                              │
RailRadar API (optional) ──► /api/live/[train] ◄── TypeScript model (lib/model-core.ts) ──► /api/eta
                                    │                                                       │
                                    └──────────────► Next.js pages on Vercel ◄──────────────┘
```

### 5.1 Python modules (`train_eta/`)

| Module | Responsibility |
|---|---|
| `config.py` | Train basket, paths, split, model settings |
| `collect.py` | Slug resolution, history and timetable download, HTML parsing, raw archive, SQLite upsert |
| `clean.py` | Missing/implausible filters, timetable matching, derived variables |
| `model.py` | Forecast pairs, checkpoints, features, training, baselines, evaluation, forecast function |
| `stats.py` | Bootstrap, hypothesis tests, error breakdowns, punctuality tables |
| `report.py` | Ten report figures and the static HTML dashboard |
| `pipeline.py` | End-to-end build, `results.md`, deployment model, export |
| `export.py` | Tree arrays, encoders, trains, history, replays, insights and parity JSON for the web |
| `api.py` | Local FastAPI service |

### 5.2 Web modules (`web/`)

| File | Responsibility |
|---|---|
| `lib/model-core.ts` | Tree traversal (numeric and categorical bitset splits), feature building, forecast |
| `lib/live-map.ts` | Map RailRadar data or the model estimate onto reporting stations |
| `lib/live.ts` | RailRadar fetch in a `'use cache: remote'` function (5-minute revalidation) |
| `lib/schedule.ts` | Current-run detection from running days and IST time; position interpolation |
| `app/api/*` | `/api/trains`, `/api/eta`, `/api/live/[train]` |
| `components/LiveView.tsx` | Live tracker, 60-second polling, what-if simulator, station table |
| `components/RouteTrack.tsx` | Animated SVG route with the train marker |
| `components/Replay.tsx` | Hold-out journey player with scoreboard |
| `components/insights/*` | ECharts charts, calendar heatmap, leaderboard, funnel |
| `scripts/parity.ts`, `scripts/live-check.ts` | Model parity and live-mapping checks (`npm run check`) |

---

## 6. Design system

Minimal and professional, with light and dark themes (toggle in the navigation bar, remembered in `localStorage`, defaulting to the system setting). Flat panels with thin neutral borders; a single blue accent (`#2563eb` light, `#5b9cff` dark) for the ML forecast and primary actions; benchmarks in grays; muted semantic colors for delays (green ≤ 15 min, amber 15–60 min, red > 1 hour); Inter for text and JetBrains Mono for numbers. Chart colors come from `lib/theme-tokens.ts`, which mirrors the CSS variables so canvas charts follow the theme.

---

## 7. Verification

| Check | Result |
|---|---|
| pytest (9 tests: parsers, pairs, checkpoints, no leakage, test direction, forecast) | Passed |
| TypeScript vs Python parity (300 rows, 5 forecasts) | 0.0 min difference, 0 mismatches |
| Live mapping fixture and estimated-mode phases | Passed |
| API validation (400 bad delay, 404 unknown train/station) | Passed |
| `next build` (64 routes) and ESLint | Passed, no warnings |
| Browser checks of every page | Passed |

---

## 8. Running and deploying

```sh
# Research pipeline
uv venv --python 3.12 .venv && uv pip install --python .venv/bin/python -r requirements.txt
.venv/bin/python run.py collect && .venv/bin/python run.py build && .venv/bin/python -m pytest

# Web app
cd web && npm install && npm run check && npm run build && npm start

# Deploy (from web/)
vercel --prod
vercel env add RAILRADAR_API_KEY production   # optional live feed
```

---

## 9. Limitations

Third-party, unofficial data; delays at major stations only; simulated real time in the evaluation; one fog season, in the training period; purposive sample of premier trains; shared daily shocks make p-values somewhat optimistic; the 80% window covers 75%; live positions need a RailRadar key.
