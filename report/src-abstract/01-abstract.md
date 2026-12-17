# Abstract

Passengers on long-distance Indian trains plan their journeys around arrival times, yet the published timetable is often a poor guide to when a train will actually arrive. The usual alternatives are the timetable itself or a single "running late" figure that is assumed to hold for every station still ahead. Neither reflects how delay behaves: some trains lose time steadily on particular sections, while others recover time near the destination. This project responds to Smart India Hackathon (SIH) 2026 problem statement 26028, which asks for dynamic train ETA forecasting from historical running data and states a null hypothesis directly: a machine learning (ML) ETA is no better than the scheduled ETA when the two are compared by mean absolute error (MAE).

The study followed a quantitative, causal-comparative and predictive design. A purposive sample of 53 long-distance trains was drawn across five service categories (10 Rajdhani, 7 Shatabdi, 7 Vande Bharat, 4 Duronto and 25 Superfast/Mail/Express) and 12 railway zones. For each train, a polite automated collector downloaded the public one-year running history and timetable from etrain.info, a site whose `robots.txt` file and terms permit this use. Sources that block or forbid automated access were not used. Collection on 17 December 2026 produced 421,367 station observations; after cleaning, 395,531 observations from 16,735 runs between 11 December 2025 and 10 December 2026 remained.

The forecasting model is a gradient-boosted decision tree ensemble trained with absolute-error loss. Each time a train reports its delay at a station, the model forecasts the change in delay to every later station of the same run, using 20 features that describe the current delay, the remaining route, the calendar, and the train's historical and recent behavior. Two quantile models give an 80% ETA window. The model was trained on runs that started before 12 September 2026 and evaluated on a temporal hold-out of the last 90 days (201,163 forecasts from 4,149 runs). It was compared with three benchmarks: the scheduled ETA, the current delay carried forward, and the train's historical average delay. Hypotheses were tested with one-sided Wilcoxon signed-rank tests on run-level MAE, Kruskal-Wallis, Mann-Whitney U and Spearman tests, with cluster-bootstrap confidence intervals and effect sizes.

On the hold-out, the ML ETA had an MAE of 26.08 minutes (95% CI 25.05–27.16), against 56.72 minutes for the scheduled ETA, 35.72 for carry-forward and 41.95 for the historical average. It was within 15 minutes of the actual delay in 59.1% of forecasts, against 39.4% for the timetable, and was more accurate than the timetable in 82% of runs. The primary null hypothesis was therefore rejected (p < .001), with a skill of 54.0% (95% CI 52.2–55.8). The model also beat both dynamic benchmarks and was better than the timetable even at departure (26.2 against 46.8 minutes). Its advantage was largest close to the destination: with less than 100 km to go, its MAE was 5.79 minutes against 30.37 for the timetable. The 80% window covered 75.0% of outcomes, so it was informative but slightly too narrow.

The descriptive analysis showed that 63.6% of runs arrived within 15 minutes of schedule. Punctuality ranged from 86.0% for Vande Bharat trains to 51.2% for the Superfast/Mail/Express group. Fog-season runs (December to February) averaged 85 minutes late against 42 minutes in other months, and mean delay rose with the share of the route traveled (Spearman ρ = 0.485). Day of week was statistically significant but negligible in size (ε² = 0.001). Two trains, the Howrah Mail (12809) and the Gitanjali Express (12859), were late on every run of the year. The most important inputs to the forecast were the delay a train usually gains between two stations, especially over its last seven runs, and its current delay.

The model was deployed in RailPulse, an open web application built with Next.js, in which a TypeScript port of the trees reproduces the Python predictions exactly. The study concludes that public running history, used in a gradient-boosted model, gives materially better train ETAs than the timetable and than simple rules. It recommends that Indian Railways publish historical running data and show forecast ETAs with uncertainty ranges, and that the Bilaspur–Howrah section be reviewed. The main limitations are the unofficial data source, the purposive sample and a single fog season.

*Keywords:* train delay prediction, estimated time of arrival, gradient boosting, Indian Railways, temporal hold-out, Wilcoxon signed-rank test, web application

# Study Hypotheses

The study tests one primary hypothesis, taken from SIH problem statement 26028, and seven secondary hypotheses at α = 0.05 (Table 1). H1 to H1d compare forecasting methods with one MAE value per hold-out run. H2 to H4 use the arrival delay at the destination, and H3 and H4 use the train-relative delay (a run's delay minus the train's median delay at that station). H5 uses the mean delay of each train at each reporting station.

| ID | Null hypothesis (H0) | Alternative hypothesis (HA) | Test |
|:--|:--|:--|:--|
| H1 (primary) | The ML ETA is no better than the scheduled ETA | The ML ETA has a lower MAE than the scheduled ETA | One-sided Wilcoxon signed-rank, run-level MAE |
| H1b | The ML ETA is no better than the current delay carried forward | The ML ETA has a lower MAE than carry-forward | One-sided Wilcoxon signed-rank, run-level MAE |
| H1c | The ML ETA is no better than the historical average delay | The ML ETA has a lower MAE than the historical average | One-sided Wilcoxon signed-rank, run-level MAE |
| H1d | At departure, the ML ETA is no better than the scheduled ETA | At departure, the ML ETA has a lower MAE | One-sided Wilcoxon signed-rank, origin forecasts only |
| H2 | Arrival delay does not differ between train categories | Arrival delay differs for at least one category | Kruskal-Wallis H |
| H3 | Fog-season (December–February) delays are not higher than in other months | Fog-season delays are higher | One-sided Mann-Whitney U, train-relative delay |
| H4 | Arrival delay does not differ by day of week | Arrival delay differs for at least one day | Kruskal-Wallis H, train-relative delay |
| H5 | No monotonic association between share of route traveled and mean delay | A monotonic association exists | Spearman rank correlation |

: Table 1: Hypotheses of the study

*Note.* H1 is the null hypothesis stated in SIH 2026 problem statement 26028.

# Literature Review

Research on train delays begins with how delay spreads. Goverde (2010) modeled the timetable as a network of arrival and departure events linked by running, dwell, headway and connection constraints, and showed that the propagation of an initial delay can be computed efficiently for a national network. A key implication is that buffer times in the timetable, not the initial delay alone, decide whether a delay grows or is absorbed. Propagation models of this kind, however, need complete knowledge of the timetable and infrastructure, and they are deterministic: they say what will happen if nothing else goes wrong.

Later work moved from propagation to prediction from data. Kecman and Goverde (2015) estimated running and dwell times from track-occupation records with regression, regression trees and random forests, and found that data-driven process times predict events better than fixed timetable values. Corman and Kecman (2018) went further and used Bayesian networks to produce probability distributions of future delays that are updated as new events arrive. Two ideas from this line of research shape the present study: a forecast should be refreshed whenever the train reports a new position, and it is more useful when accompanied by a measure of uncertainty.

Machine learning has been applied to delay prediction on several networks. Yaghini, Khoshraftar, and Seyedabadi (2013) used a neural network for passenger trains in Iran, and Marković, Milinković, Tikhonov, and Schonfeld (2015) related Serbian arrival delays to infrastructure and timetable factors with support vector regression. Oneto et al. (2018) built a network-scale system for Italy that predicts running and dwell times and chains them to forecast the delay at every later station, a design close to the one adopted here. Huang, Wen, Fu, Peng, and Tang (2020) applied deep learning to multi-attribute data, including weather, on a Chinese high-speed line. Deep models capture complex interactions, but they need large datasets and careful tuning, and they are hard to interpret or move into lightweight applications.

The reviews of the field point to three weaknesses. Ghofrani, He, Goverde, and Liu (2018) show that most data-driven railway studies rely on operator data such as train-describer or signaling records, which are not available to outside researchers. Spanninger, Trivella, Büchel, and Corman (2023) observe that studies differ in data, horizons and error measures, so their reported accuracies cannot be compared. In addition, few studies test a model formally against the timetable, even though the timetable is what passengers actually receive. The evidence also comes mainly from European and Chinese networks; the Indian network, with its long journeys, mixed traffic and winter fog, is rarely studied.

The choice of model follows from the nature of the data. Gradient boosting fits trees one at a time to the gradient of a chosen loss (Friedman, 2001). With absolute-error loss it estimates the conditional median, which suits right-skewed delays and directly minimizes the MAE named in the problem statement. Histogram-based implementations made boosting fast on large tabular data (Ke et al., 2017), and the scikit-learn implementation supports absolute-error and quantile losses with native categorical features (Pedregosa et al., 2011). Quantile regression (Koenker & Bassett, 1978) allows the same model family to give prediction intervals, although such intervals are not guaranteed to reach their nominal coverage; conformalized quantile regression corrects this with a calibration set (Romano, Patterson, & Candès, 2019).

Sound evaluation needs a suitable measure and a fair test. Hyndman and Koehler (2006) recommend scale-dependent measures such as the MAE when all errors share a unit, and warn that percentage errors are unstable when actual values are near zero, as they are for punctual trains. Diebold and Mariano (1995) established that competing forecasts should be compared as paired losses on the same targets, with attention to dependence between errors. Because forecasts within one run share a common cause, inference should treat the run as the cluster; resampling whole clusters gives more reliable intervals (Cameron, Gelbach, & Miller, 2008; Efron & Tibshirani, 1993). Rank-based tests (Wilcoxon, 1945; Mann & Whitney, 1947; Kruskal & Wallis, 1952; Spearman, 1904) avoid normality assumptions that skewed delays violate, and permutation importance (Breiman, 2001) links each input to the evaluation measure.

Data access frames what is possible in India. The official National Train Enquiry System reports live status for interactive use, not bulk access (Centre for Railway Information Systems, n.d.). Public running-history pages such as those of etrain.info make historical analysis possible (Tripozo Private Limited, n.d.), and collection must respect each site's `robots.txt` rules (Koster, Illyes, Zeller, & Sassman, 2022) and terms of use. The gap this study fills is therefore threefold: an ETA model built only from public Indian data, a formal paired test against the timetable and simple rules on a temporal hold-out, and an open application that makes the forecasts usable.

# Research Methodology

## Research Design

The study is quantitative and conclusive, because it tests hypotheses stated in advance. Its main design is causal-comparative and predictive: four forecasting methods are applied to the same forecasting situations and their errors are compared, and naturally occurring groups (categories, seasons, days of week) are compared without manipulating any variable. A descriptive component summarizes punctuality. The method comparison is organized as a temporal hold-out experiment, so that every method is scored on the same unseen forecasts and the errors form matched pairs.

## Sampling Technique

The population is the set of long-distance, non-suburban passenger train runs on Indian Railways, where a run is one journey identified by train number and departure date. No public list of all runs with delay records exists, and each train requires separate requests, so a probability sample was not feasible. The study therefore used non-probability purposive sampling of 53 trains, stratified by category (10 Rajdhani, 7 Shatabdi, 7 Vande Bharat, 4 Duronto, 25 Superfast/Mail/Express) and covering 12 of the 17 zones, including the fog-affected north Indian routes. Within each train, the study took a census of all runs that started between 11 December 2025 and 10 December 2026. The cost of this design is that results cannot be generalized statistically to all Indian Railways services.

## Data Collection

Candidate sources were screened on 17 December 2026 against three criteria: per-run historical delays, permission in `robots.txt` (Koster et al., 2022), and terms of use. NTES rejects automated requests, runningstatus.in serves a bot challenge, ixigo disallows the relevant paths, ConfirmTkt and RailYatri forbid scrapers, and the etrain.info live-status page uses a CAPTCHA, so none of these was used. The etrain.info running-history and timetable pages met all criteria (Tripozo Private Limited, n.d.).

A Python collector made about 160 requests, with a two-second pause before each, an academic User-Agent and exponential back-off after errors. For each train it read the one-year running history, giving the delay in minutes at every major reporting station for every run, and the timetable, giving stations, distances and scheduled times. Parsed records were stored in SQLite tables (`trains`, `schedule`, `delays`), and every raw page was archived so that the analysis can be repeated offline. No CAPTCHA was solved, no access control was bypassed and no personal data were collected. Live status in the web application comes separately from the official RailRadar developer API (RailRadar, n.d.).

## Data Preparation

The observations were classified into a station-level panel with one row per run per reporting station. Rows without a delay were removed, delays below −180 or above 1,440 minutes were treated as errors, and each observation was matched by station code to the train's current timetable. Train name, category and zone were attached, and categories were grouped into five classes. Table 2 tabulates the effect of each step.

| Step | Rows |
|:--|--:|
| Raw station observations | 421,367 (16,893 runs) |
| After removing missing delays | 398,176 |
| Implausible delays removed (< −180 or > 1,440 min) | 11 |
| After matching stations to the current timetable | 395,531 |
| Clean rows | 395,531 (16,735 runs) |
| Runs reaching destination (punctuality analysis) | 16,733 |

: Table 2: Data preparation steps and row counts

*Note.* Matching to the current timetable dropped 2,634 rows. Source: author's analysis of etrain.info running-history data (2026).

Derived variables included scheduled time in minutes from day 1, distance traveled, share of route completed, fog season (December to February), an on-time flag (delay of 15 minutes or less) and the train-relative delay. For forecasting, a train reporting at station *i* is forecast at every later station *j* of the same run, using up to 12 evenly spaced checkpoints per train (origin and destination always included). This produced 810,030 forecast pairs. The target is the change in delay from *i* to *j*, and the ETA is the scheduled time at *j* plus the forecast delay.

The 20 features cover identifiers (train, category, zone), current state (delay at *i* and momentum since the previous station), route position (distance done and ahead, scheduled minutes ahead, stops ahead, share done, route length), timing (scheduled hour at *j*, day of week, month), training-period mean delays at *i* and *j*, and recent mean delays over the last 7 runs that started at least 2 days earlier.

## Data Analysis

The model is scikit-learn's `HistGradientBoostingRegressor` (Pedregosa et al., 2011) with absolute-error loss, a learning rate of 0.08, at most 400 iterations, 63 leaf nodes, at least 50 samples per leaf and L2 regularization of 1.0. Quantile models at 0.1 and 0.9 give the 80% window (Koenker & Bassett, 1978). Training used runs that started before 12 September 2026 (12,586 runs, 608,867 forecasts); the hold-out held the last 90 days (4,149 runs, 201,163 forecasts). Historical features used training runs only, recent features used only runs started at least two days earlier, and current features used only delays observed up to *i*. The benchmarks were the scheduled ETA (delay of zero), the current delay carried forward, and the train's historical average delay at *j*.

Accuracy was measured by MAE, with RMSE, the share within 15 minutes and skill (1 − MAE~ML~/MAE~benchmark~) as secondary measures. Confidence intervals came from a cluster bootstrap of 2,000 resamples of whole runs (Cameron et al., 2008). Because forecasts within a run are dependent, H1 to H1d reduce each hold-out run to one MAE per method and apply the one-sided Wilcoxon signed-rank test (Wilcoxon, 1945). H2 and H4 use Kruskal-Wallis tests with ε², H3 a one-sided Mann-Whitney U test with the rank-biserial correlation, and H5 Spearman's ρ. All tests used SciPy (Virtanen et al., 2020) at α = 0.05. Permutation importance measured the increase in hold-out MAE when each feature was shuffled.

# Results

## Data Interpretation

Of the 16,733 completed runs, 63.6% arrived within 15 minutes of schedule. Vande Bharat (86.0%) and Shatabdi (81.4%) services were the most punctual, followed by Rajdhani (71.9%), Duronto (62.5%) and Superfast/Mail/Express (51.2%) trains. December 2025 was the worst month, with a mean arrival delay of 158 minutes and 34.9% of runs on time. The Howrah Mail (12809) and Gitanjali Express (12859) were late on every run, with median delays of 340 and 237 minutes, gained mainly between Bilaspur and Kharagpur/Howrah.

Table 3 compares the four methods on the hold-out.

| Method | MAE (95% CI) | RMSE | Within 15 min (%) | Skill (%) |
|:--|:--|--:|--:|--:|
| Scheduled ETA | 56.72 (53.88–59.64) | 113.87 | 39.4 | 0 |
| Current delay carried forward | 35.72 (34.31–37.14) | 73.36 | 48.5 | 37 |
| Historical average delay | 41.95 (39.75–44.30) | 87.24 | 38.0 | 26 |
| ML (gradient boosting) | 26.08 (25.05–27.16) | 57.21 | 59.1 | 54 |

: Table 3: Forecast accuracy of the four methods on the hold-out (minutes)

*Note.* n = 201,163 forecasts from 4,149 runs; skill relative to the scheduled ETA. Source: author's analysis of etrain.info running-history data (2026).

The ML forecast was the most accurate on every measure, and its confidence interval did not overlap any other. The timetable was biased by −55.90 minutes, meaning trains reached the forecast stations almost an hour later than scheduled on average. Carry-forward was the strongest benchmark over short horizons, while the historical average was better beyond 1,000 km; the ML model combined both sources of information and led in every distance band. With less than 100 km to go its MAE was 5.79 minutes (timetable 30.37); beyond 1,500 km it was 60.86 (timetable 88.87). By journey progress, the ML error was 26.18 minutes at departure and fell to 15.89 in the last quarter of the route, where the timetable error rose to 73.62. The 80% window covered 75.0% of outcomes with a median width of 49.3 minutes.

Table 4 records the hypothesis decisions.

| ID | Statistic | p | Effect size | Decision |
|:--|--:|:--|:--|:--|
| H1 | W = 7,421,304 | < .001 | Skill 54.0% (52.2–55.8); ML better in 82% of runs | Reject H0 |
| H1b | W = 6,975,265 | < .001 | Skill 27.0% (25.2–28.6); better in 79% | Reject H0 |
| H1c | W = 6,969,889 | < .001 | Skill 37.8% (35.2–40.3); better in 73% | Reject H0 |
| H1d | W = 7,438,291 | < .001 | MAE 26.2 vs 46.8; skill 44.1% | Reject H0 |
| H2 | H = 1,525.0 | < .001 | ε² = 0.091 | Reject H0 |
| H3 | U = 31,815,603 | < .001 | r = 0.238; mean 85 vs 42 min | Reject H0 |
| H4 | H = 23.7 | < .001 | ε² = 0.001 (negligible) | Reject H0 |
| H5 | ρ = 0.485 | < .001 | ρ = 0.485 (n = 1,166) | Reject H0 |

: Table 4: Results of the hypothesis tests

*Note.* H1 to H1d: n = 4,149 hold-out runs; H2 to H4: n = 16,733 runs. Source: author's analysis of etrain.info running-history data (2026).

All null hypotheses were rejected. The primary result is large in practical terms: a typical ETA error of about an hour becomes one of under half an hour. Category explains about 9% of the rank variation in arrival delay, fog season has a small-to-moderate effect, and delay rises moderately along the route; the association is not stronger because premium trains recover time near the destination. Day of week is significant only because the sample is large. Permutation importance confirmed that the recent gain (6.02 minutes), historical gain (4.78) and current delay (4.26) drive the forecast, while calendar features add almost nothing. The p-values may be somewhat optimistic, because shocks such as fog affect many trains on the same day, but the effect sizes are large enough that the conclusions do not rest on them.

## Recommendations

Passengers and travel applications should not rely on the timetable, or the timetable plus the current delay, for long-distance trains; applications should show a forecast ETA with a range and state whether a position is reported or estimated. Indian Railways and the Centre for Railway Information Systems should publish historical running data as open data and show an ML ETA with an uncertainty range in NTES. The Bilaspur–Howrah section should be reviewed, because two daily trains on it missed their timetable on every run. Researchers should evaluate delay models on a temporal hold-out against explicit benchmarks, including carry-forward, and report effect sizes alongside p-values. Future versions should calibrate the interval with conformalized quantile regression (Romano et al., 2019), add weather data and collect further fog seasons.

# Implications for Theory and Practice

For theory, the study extends evidence on data-driven delay prediction, drawn mainly from European networks (Kecman & Goverde, 2015; Oneto et al., 2018), to a large and congested network with long journeys and strong seasonal effects. It shows that the gains hold even when the only data are public, secondary records at major stations. The feature importance results support modeling the change in delay rather than the delay itself: the time a train usually gains or loses between two stations, especially over its most recent runs, carries more information than calendar variables. Recent behavior also explains why a forecast is useful before departure, when no in-run information exists. The contrast between carry-forward and the historical average across horizons is consistent with propagation theory (Goverde, 2010): delay persists in the short term, while timetable slack and recurring losses dominate over longer distances. Finally, the H4 result illustrates that large observational samples make trivial effects significant, so effect sizes must guide interpretation, and the run-level design shows one practical way to respect the dependence that Diebold and Mariano (1995) emphasize. The under-coverage of the 80% window (75.0%) also confirms that quantile models need calibration on new data, as Romano et al. (2019) argue.

For practice, the study shows that a useful ETA service can be built from public data and open-source tools at little cost. The tree ensemble is small enough to run inside a web application, and the exact agreement between the TypeScript and Python predictions shows that a model can move between languages without loss of accuracy. RailPulse demonstrates how such a service can remain honest when live data are unavailable, by labeling estimated positions clearly. Operators could apply the same approach to flag trains whose timetables are consistently missed, to give station staff earlier notice of late arrivals, and to plan platforms and connections. The temporal hold-out and run-level tests also give practitioners a template for validating any ETA service before it is released to passengers. The timetable bias of almost an hour also implies that passenger information showing only scheduled times leaves much predictable error uncorrected. The main cautions for practice are the dependence on an unofficial source, the purposive sample of premium and long-distance trains, and an interval that is slightly too narrow, all of which an official data partnership and further collection would address.
