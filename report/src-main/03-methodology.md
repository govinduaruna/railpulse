# Chapter 3: Research Methodology

## 3.1 Research Design and Sample

The study follows a causal-comparative, predictive and quantitative design. Four forecasting methods are applied to the same situations and their errors are compared, and naturally occurring groups such as categories and seasons are contrasted; no variable is manipulated. The population is long-distance, non-suburban passenger runs on Indian Railways. A purposive sample of 53 trains covers every premium category and all major regions, including the fog-affected north, and every run in the one-year window is included. The purposive sample does not support statistical generalization to all trains.

## 3.2 Data Collection and Preparation

On 17 December 2026 candidate sources were checked for per-run history, `robots.txt` permission and terms of use. NTES rejected automated requests, runningstatus.in showed a Cloudflare bot challenge, ixigo's `robots.txt` disallowed its API paths, etrain.info live status used a CAPTCHA, and the terms of ConfirmTkt and RailYatri forbid scrapers. Only the etrain.info running-history and timetable pages met every criterion (Tripozo Private Limited, n.d.). A Python collector made about 160 requests with a two-second pause and an academic User-Agent, archived the raw pages gzipped and stored the parsed records in SQLite.

Of 421,367 raw observations (16,893 runs), 398,176 had a delay value. Eleven implausible delays (below −180 or above 1,440 minutes) were removed, and 2,634 rows at stations no longer in the timetable were dropped, leaving 395,531 clean rows from 16,735 runs. The 16,733 runs that reached their destination were used for punctuality and for H2 to H4; a run is on time if it arrives no more than 15 minutes late.

## 3.3 Forecasting and Validation Design

When a train reports its delay at station *i*, the model forecasts its delay at every later station *j*; the ETA is the scheduled time at *j* plus that delay. Up to 12 evenly spaced checkpoints per train, always including origin and destination, gave 810,030 forecast pairs. The target is the change in delay from *i* to *j*. The 20 features describe the train, category and zone; the current delay and momentum; route position; timing (hour, day of week, month); and the train's historical mean delay at *i* and *j* in the training period and its recent mean over the last 7 runs that started at least 2 days earlier.

The model is the scikit-learn 1.10 `HistGradientBoostingRegressor` (Pedregosa et al., 2011) with absolute-error loss, learning rate 0.08, at most 400 iterations, 63 leaf nodes, at least 50 samples per leaf and L2 = 1.0; early stopping on a 10% validation split used all 400 iterations. Quantile models at 0.1 and 0.9 give an 80% ETA window. The benchmarks are the scheduled ETA (zero delay, the H0 benchmark), the current delay carried forward, and the historical average delay at *j*.

Runs before 12 September 2026 (12,586 runs, 608,867 forecasts) form the training set and the last 90 days (4,149 runs, 201,163 forecasts) the hold-out. A random split was rejected because it would let the model learn from future events, and historical and recent features use only information available at forecast time.

## 3.4 Statistical Techniques

Forecasts within a run are not independent, so each hold-out run is reduced to one MAE per method, and H1 to H1d use the one-sided Wilcoxon signed-rank test (Wilcoxon, 1945). H2 and H4 use the Kruskal-Wallis test (Kruskal & Wallis, 1952), H3 the one-sided Mann-Whitney U test (Mann & Whitney, 1947), and H5 Spearman's rank correlation (Spearman, 1904). H3 and H4 use train-relative delay, the delay minus the train's median delay at that station. Effect sizes are the skill score (relative MAE reduction), epsilon-squared, the rank-biserial correlation and rho. Intervals come from a cluster bootstrap of 2,000 resamples of runs (Cameron et al., 2008), with a fixed random seed of 42.
