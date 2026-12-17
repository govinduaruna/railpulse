# Chapter 3: Research Methodology

This chapter describes how the study was designed and carried out: the research design, population and sample, data collection and preparation, forecasting and validation design, statistical techniques, validity and reliability, and the tools used.

## 3.1 Research Design

The main design is **causal-comparative and predictive**. Four forecasting methods (the scheduled ETA, the current delay carried forward, the historical average delay, and the machine-learning model) are applied to the same forecasting situations and their errors are compared. The study also compares naturally occurring groups, such as train categories, seasons and days of the week. No variable is manipulated; the data are observational records of how trains actually ran. A second, **descriptive** design summarizes the punctuality of the sampled trains.

The research is **conclusive**, because it tests hypotheses stated in advance, including the null hypothesis of SIH problem statement 26028, and **quantitative**, because all variables are measured in minutes, kilometers, counts or categories.

The comparison of methods is organized as a **temporal hold-out experiment**. The model is fitted on the earlier part of the year and then forecasts the runs of the last 90 days, which it has never seen. All four methods are scored on exactly the same hold-out forecasts, so their errors form matched pairs.

## 3.2 Population and Sampling

### 3.2.1 Population

The target population is the set of **long-distance, non-suburban passenger train runs on Indian Railways**. A run is one journey of a train from origin to destination, identified by the train number and the date it left the origin. Suburban, ordinary passenger and freight trains are excluded.

### 3.2.2 Sampling Technique and Sample

The study uses **non-probability purposive sampling** of 53 trains, stratified by service category and covering 12 of the 17 railway zones. One direction of each service was included. Table 3.1 shows the number of trains in each category.

| Category | Trains | Examples |
|---|---:|---|
| Rajdhani | 10 | 12951 Mumbai Rajdhani; 12301 Kolkata Rajdhani; 12423 Dibrugarh Town–New Delhi Rajdhani |
| Shatabdi | 7 | 12001 New Delhi Shatabdi; 12011 Kalka Shatabdi; 12017 Dehradun Shatabdi |
| Vande Bharat | 7 | 22435, 20901 and 20607 Vande Bharat Express |
| Duronto | 4 | 12263 Hazrat Nizamuddin Duronto; 12259 Duronto Express |
| Superfast/Mail/Express | 25 | 12809 Howrah Mail; 12859 Gitanjali Express; 12627 Karnataka Express; 15909 Avadh Assam Express |
| **Total** | **53** | |

: Table 3.1: Sampled trains by category

*Note.* Categories as reported on etrain.info; trains labeled "T18" are grouped as Vande Bharat. Source: author's analysis of etrain.info running-history data (2026).

Within each train, the study takes a **census of all runs** that started between 11 December 2025 and 10 December 2026, the one-year window available on the collection date. Daily trains therefore contribute about 365 runs each, and non-daily trains fewer; train 12437, for example, contributed 52.

### 3.2.3 Reasons for Purposive Sampling

A probability sample was not feasible: there is no public list of all long-distance runs with their delay records, and each train requires separate requests to the source, so the number of trains had to be modest. Purposive sampling ensured that all premium categories were included alongside the more numerous Superfast, Mail and Express trains, and that the sample covered all major regions, including the north Indian routes affected by winter fog. The cost is that results cannot be generalized statistically to all Indian Railways trains (Section 3.8).

## 3.3 Data Collection

### 3.3.1 Choice of Data Source

The research instrument is an **automated collector of public web pages**, written in Python. On 17 December 2026, candidate sources were checked against three criteria: whether the site provides per-run historical delays, whether its `robots.txt` file allows automated access to the needed pages (Koster et al., 2022), and whether its terms of use permit such use. Table 3.2 records the findings.

| Source | Finding | Used |
|---|---|---|
| NTES (enquiry.indianrail.gov.in) | Rejects automated requests ("Request Rejected") | No |
| runningstatus.in | Cloudflare bot challenge on every request | No |
| ixigo | `robots.txt` disallows `/api/` and train search paths; history is served by private APIs | No |
| RailYatri, ConfirmTkt, Where is my Train | Live status only, through apps or private APIs; no per-run history pages; ConfirmTkt and RailYatri terms forbid robots and scrapers | No |
| etrain.info live status | Protected by a CAPTCHA | No |
| etrain.info (Tripozo) running history and timetable | `robots.txt` allows all paths except `/pnr-status/`; terms permit personal non-commercial use; public Running History page per train with the delay at each major station for every run in the last week, month, 3 months, 6 months or year | Yes (historical data) |
| RailRadar developer API | Official developer API for live running status; free plan of 500 requests per month; requires an API key | Yes (live status in the web application only) |

: Table 3.2: Candidate data sources and decision

*Note.* Sources checked on 17 December 2026. Source: author's review of each site's pages, `robots.txt` file and terms of use.

The etrain.info running-history pages were the only source that is public, permits automated access to the relevant paths, and provides a full year of per-run, per-station delays (Tripozo Private Limited, n.d.). The RailRadar API is not used for the research data; it supplies live status to the web application when an API key is configured (RailRadar, n.d.).

### 3.3.2 Unit of Observation

One observation is **the delay in minutes of one run of a train at one reporting station**; a negative value means the train was early. The timetable adds each station's sequence on the route, its distance from the origin, and its scheduled arrival and departure times. Scheduled times are converted into minutes after midnight of the first day, so "17:20 (Day 2)" becomes 2,480 minutes.

### 3.3.3 Collection Procedure

For each train, the collector makes three requests: one to resolve the train's canonical page address, one for the one-year running history (`/train/<train>/history?d=1y`), and one for the timetable (`/train/<train>/schedule`). Regular-expression parsers extract the delay table (one row per run, one column per reporting station), the list of stops, and the train's name, category, zone and running days. A full collection is about 160 requests and takes about eight minutes; it was run on 17 December 2026.

The parsed records are stored in an SQLite database with three tables: `trains`, `schedule` and `delays`. The `delays` table is keyed by train, run date and station, so repeated collections add new runs without duplication and can extend the history beyond the source's rolling one-year window. The collector pauses two seconds before every request and, after a "too many requests" or server error response, waits an exponentially increasing period before retrying. Every raw page is archived, gzipped, in `data/raw/<date>/`, so every number can be traced back to its page and the parsing can be repeated offline.

### 3.3.4 Ethical Considerations

Only pages allowed by `robots.txt` were requested, and the use is academic and non-commercial, as the terms permit. The collector identifies itself in its User-Agent string as an academic, non-commercial study. It solves no CAPTCHAs, rotates no IP addresses, logs into no account and bypasses no access control. Sources that block or forbid automated access were not used. The data describe trains, not people; no personal information was collected.

## 3.4 Data Preparation

### 3.4.1 Classification and Tabulation

The raw records were cleaned and organized into a station-level panel with one row per run per reporting station. Figure 3.1 shows where this step sits in the research pipeline.

![Figure 3.1: Research pipeline of the study](images/fig-pipeline.jpg){width=85%}

*Note.* Source: author's design.

The cleaning steps, in order, were:

1. **Missing values:** rows without a delay value were removed.
2. **Plausibility filter:** delays below −180 minutes or above 1,440 minutes were treated as data errors and removed.
3. **Timetable matching:** each observation was matched by station code to the train's current timetable; observations at stations no longer in the timetable, because of route changes during the year, were dropped.
4. **Train metadata:** name, category and zone were attached, and categories were grouped into Rajdhani, Shatabdi, Vande Bharat, Duronto and Superfast/Mail/Express.

Table 3.3 shows the row counts after each step.

| Step | Rows |
|---|---:|
| Raw station observations | 421,367 (16,893 runs) |
| After removing missing delays | 398,176 |
| Implausible delays removed (< −180 or > 1,440 min) | 11 |
| After matching stations to the current timetable | 395,531 |
| Clean rows | 395,531 (16,735 runs) |
| Runs reaching destination (punctuality analysis) | 16,733 |

: Table 3.3: Data preparation steps and row counts

*Note.* Matching to the current timetable dropped 2,634 rows. Source: author's analysis of etrain.info running-history data (2026).

### 3.4.2 Derived Variables

The variables derived for the analysis are defined in Table 3.4.

| Variable | Definition |
|---|---|
| Scheduled time | Scheduled arrival at the station (departure at the origin), in minutes after midnight of day 1 |
| Distance traveled | Distance of the station from the origin (km) |
| Route length | Distance of the destination from the origin (km) |
| Share of route | Distance traveled divided by route length, between 0 and 1 |
| Origin / terminal flag | Whether the station is the first or the last on the route |
| Day of week; month | Day of week and calendar month in which the run started |
| Fog season | Whether the run started in December, January or February |
| On-time flag | Delay of 15 minutes or less, the threshold Indian Railways treats as "right time" |
| Train-relative delay | Delay minus the train's median delay at that station over the year |
| Category group | One of the five category groups |

: Table 3.4: Derived variables

*Note.* Source: author's analysis of etrain.info running-history data (2026).

The train-relative delay removes each train's persistent lateness at each station, so that a few chronically late trains do not drive the tests of season (H3) and day of week (H4). The arrival delay at the destination of the 16,733 runs that reached it is used for the punctuality analysis and for H2 to H4.

## 3.5 Forecasting Design

### 3.5.1 Forecast Pairs and Checkpoints

When a running train reports its delay at station *i*, the system forecasts its delay at every later station *j* of the same run. The ETA at *j* is the scheduled time at *j* plus the forecast delay, so the ETA error equals the delay error. Each combination of run, *i* and *j* is one forecast pair. To prevent trains with many reporting stations (up to 97) from dominating the results, forecasts are made and scored at up to **12 evenly spaced checkpoints** per train, always including the origin and destination. This produced **810,030 forecast pairs**.

### 3.5.2 Target and Features

The model predicts the **change in delay from *i* to *j***; the forecast delay is the current delay plus this change. This lets the model keep the current delay when nothing else is known and learn where trains usually gain or lose time. The 20 features are grouped in Table 3.5.

| Group | Features |
|---|---|
| Identifiers (categorical) | Train; category group; zone |
| Current state | Delay at *i*; change in delay since the previous reporting station (momentum) |
| Route position | Distance traveled to *i*; distance from *i* to *j*; scheduled minutes from *i* to *j*; checkpoints from *i* to *j*; share of route done; route length |
| Timing | Scheduled hour of arrival at *j*; day of week; month |
| Train history | Train's mean delay at *i* and at *j* in the training period, and their difference |
| Recent performance | Train's mean delay at *i* and at *j* over its last 7 runs that started at least 2 days earlier, and their difference |

: Table 3.5: Features of the forecasting model

*Note.* Momentum uses the previous reporting station before thinning to checkpoints. Source: author's design.

The recent-performance features capture short-term changes, such as a new maintenance block, that a yearly average would miss. The two-day gap ensures that those runs had finished before the forecast, so the features would be available in real time.

### 3.5.3 Model and Hyperparameters

The model is the `HistGradientBoostingRegressor` of scikit-learn 1.10 (Pedregosa et al., 2011), a histogram-based implementation of gradient-boosted trees (Friedman, 2001; Ke et al., 2017). It uses the **absolute-error loss**, which estimates the conditional median and so directly minimizes the MAE. The settings are a learning rate of 0.08, at most 400 iterations, at most 63 leaf nodes per tree, at least 50 samples per leaf, and L2 regularization of 1.0, with the three identifiers treated as categorical. Early stopping monitors a 10% validation split; the final model used all 400 iterations.

### 3.5.4 Quantile Intervals

Two further models with the same settings use the **quantile loss** at the 10th and 90th percentiles (Koenker & Bassett, 1978) to give an **80% ETA window**. If a limit falls on the wrong side of the median forecast, it is set equal to the median. The share of hold-out outcomes inside the window measures its calibration.

### 3.5.5 Benchmarks

The ML forecast is compared with three benchmark forecasts of the delay at *j*:

- **Scheduled ETA:** a delay of zero (the timetable), the benchmark of the primary null hypothesis.
- **Current delay carried forward:** the delay observed at *i*, applied unchanged to *j*.
- **Historical average delay:** the train's mean delay at *j* in the training period, or the current delay if the station was not observed in training.

## 3.6 Validation Design

### 3.6.1 Temporal Hold-Out

The last 90 days of runs form the **hold-out set** and all earlier runs the **training set**, with a split date of 12 September 2026:

- **Training:** runs that started before 12 September 2026; 12,586 runs and 608,867 forecast pairs.
- **Hold-out:** runs that started from 12 September to 10 December 2026; 4,149 runs and 201,163 forecast pairs.

### 3.6.2 Why Not a Random Split

A random split would place pairs from the same run, and runs from the same day, in both sets. The model would learn from events that in real use lie in the future, and its accuracy would be overstated. Delays also shift with seasons, maintenance and timetable revisions. A temporal split tests the model as it would be used: trained on the past and applied to later runs.

### 3.6.3 Leakage Controls

Three controls keep hold-out information out of the model. First, historical features and the historical-average benchmark use training-period runs only. Second, recent-performance features use only runs that started at least two days before the run being forecast. Third, current-state features use only delays observed up to station *i*. Two unit tests check the first two controls. A separate deployment model, refitted on all runs for the web application, is not used for any reported accuracy figure.

## 3.7 Statistical Techniques for Hypothesis Testing

### 3.7.1 Tests and Units of Analysis

Table 3.6 lists the test and unit of analysis for each hypothesis. All tests use alpha = 0.05 and were computed with SciPy (Virtanen et al., 2020). Nonparametric tests were chosen because delays and forecast errors are strongly skewed, so normality assumptions do not hold.

| Hypothesis | Test | Unit of analysis |
|---|---|---|
| H1: ML vs scheduled ETA | One-sided Wilcoxon signed-rank (Wilcoxon, 1945) | Hold-out run: MAE of its forecasts under each method (4,149 runs) |
| H1b: ML vs carried-forward delay | One-sided Wilcoxon signed-rank | Hold-out run (4,149 runs) |
| H1c: ML vs historical average | One-sided Wilcoxon signed-rank | Hold-out run (4,149 runs) |
| H1d: ML vs scheduled at departure | One-sided Wilcoxon signed-rank | Hold-out run, forecasts made at the origin only (4,149 runs) |
| H2: Category | Kruskal-Wallis H (Kruskal & Wallis, 1952) | Run: arrival delay at destination (16,733 runs) |
| H3: Fog season | One-sided Mann-Whitney U (Mann & Whitney, 1947) | Run: train-relative arrival delay at destination (16,733 runs) |
| H4: Day of week | Kruskal-Wallis H | Run: train-relative arrival delay at destination (16,733 runs) |
| H5: Delay accumulation | Spearman rank correlation (Spearman, 1904) | Train-station pair: share of route vs mean delay (1,166 pairs) |

: Table 3.6: Statistical tests and units of analysis

*Note.* Source: author's design.

### 3.7.2 Run-Level Aggregation

Forecasts from the same run are not independent: a late start affects every forecast for that run. Treating the 201,163 hold-out pairs as independent would give misleadingly small p-values. Following the principle of paired comparison (Diebold & Mariano, 1995), each hold-out run is reduced to one MAE per method, and the Wilcoxon test is applied to the paired run-level differences, with the alternative that the benchmark's MAE exceeds the ML MAE.

### 3.7.3 Cluster Bootstrap

Confidence intervals for each method's MAE and for the skill score come from a **cluster bootstrap** that resamples whole hold-out runs with replacement (Efron & Tibshirani, 1993; Cameron et al., 2008). In each of **2,000 resamples**, the MAE is recomputed from all forecasts in the drawn runs, and the 2.5th and 97.5th percentiles give the 95% interval.

### 3.7.4 Effect Sizes

Each test also reports an effect size, because a p-value shows whether an effect is likely to be real, not whether it is large:

- **Skill score** (H1 to H1d): $\text{skill} = 1 - \text{MAE}_{\text{ML}} / \text{MAE}_{\text{benchmark}}$, with the share of runs in which ML was more accurate.
- **Epsilon-squared** (H2, H4): $\varepsilon^2 = (H - k + 1) / (n - k)$, where $k$ is the number of groups and $n$ the number of observations.
- **Rank-biserial correlation** (H3): $r = 2U / (n_1 n_2) - 1$, ranging from −1 to 1, with the mean arrival delay of each season in minutes.
- **Spearman's rho** (H5), which itself measures the strength of association.

To see what drives the forecast, **permutation importance** (Breiman, 2001) is computed on 20,000 hold-out pairs: each feature is shuffled five times, and its importance is the mean increase in MAE in minutes.

## 3.8 Validity and Reliability

### 3.8.1 Internal Validity

All methods are scored on the same forecast pairs, the temporal split and leakage controls restrict the model to information available at forecast time, and the tests and intervals respect the dependence of forecasts within a run. Some threats remain. The source does not say whether a station's delay is the arrival or departure delay; the study treats it as arrival delay, and as departure delay at the origin. The source is unofficial, so its accuracy cannot be verified independently. Fog and network disruptions affect many trains on the same day; the run-level tests do not capture this day-level dependence, so the p-values may be somewhat optimistic.

### 3.8.2 External Validity

The purposive sample of 53 long-distance trains does not support statistical generalization to all Indian Railways services, especially not to suburban, ordinary passenger or freight trains. The data contain one full fog season (December 2025 to February 2026), which falls in the training period; the hold-out includes only the start of the next one, so accuracy in peak fog is less certain.

### 3.8.3 Reliability and Reproducibility

All random processes (the validation split, bootstrap and permutation importance) use a **fixed random seed of 42**, and all settings are kept in one configuration file. **Raw pages are archived** by collection date, so the analysis can be repeated without recollecting data, and one command regenerates every table and figure. **Nine unit tests** check the page parsers, forecast-pair construction, checkpoint selection, the absence of leakage in historical and recent features, the direction of the Wilcoxon test, and the forecast function.

## 3.9 Tools Used

The analysis used **Python 3.12** with pandas for data handling (McKinney, 2010), NumPy for numerical computation (Harris et al., 2020), SciPy for statistical tests (Virtanen et al., 2020), scikit-learn for the models and permutation importance (Pedregosa et al., 2011), and matplotlib for figures, together with requests for collection, SQLite for storage and pytest for testing.

The RailPulse web application was built with **Next.js 16** and **TypeScript** (Vercel, n.d.), React 19, Tailwind CSS 4, and Apache ECharts 6 for interactive charts (Li et al., 2018). The trained trees are exported from Python as JSON and evaluated by a TypeScript port of the model, so no Python server is needed. The application is deployed on Vercel at {{SITE_URL}}; the source code is at {{REPO_URL}}.
