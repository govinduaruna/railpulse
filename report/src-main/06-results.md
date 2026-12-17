# Chapter 6: Data Analysis and Results

## 6.1 Descriptive Profile

Of the 16,733 completed runs, 63.6% arrived on time. Punctuality differed sharply by category: Vande Bharat 86.0%, Shatabdi 81.4%, Rajdhani 71.9%, Duronto 62.5% and Superfast/Mail/Express 51.2%. December 2025 was the worst month, with a mean arrival delay of 158.2 minutes and only 34.9% of runs on time, consistent with winter fog in the north. The Howrah Mail (12809) and Gitanjali Express (12859) were late on every run, with median delays of 340 and 237 minutes, gained mainly between Bilaspur and Kharagpur/Howrah. Delay generally builds along the route, but premium trains recover time near the destination.

## 6.2 Forecast Accuracy

The methods were scored on 201,163 hold-out forecasts from 4,149 runs. Table 6.1 reports the results, with 95% cluster-bootstrap intervals (Cameron et al., 2008; Efron & Tibshirani, 1993).

| Method | MAE (95% CI) | RMSE | Within 15 min (%) | Skill (%) |
|:--|:--|--:|--:|--:|
| Scheduled ETA | 56.72 (53.88–59.64) | 113.87 | 39.4 | 0 |
| Current delay carried forward | 35.72 (34.31–37.14) | 73.36 | 48.5 | 37 |
| Historical average delay | 41.95 (39.75–44.30) | 87.24 | 38.0 | 26 |
| ML (gradient boosting) | 26.08 (25.05–27.16) | 57.21 | 59.1 | 54 |

: Table 6.1: Forecast accuracy of the four methods on the hold-out (minutes)

*Note.* Skill is the MAE reduction relative to the scheduled ETA. Source: author's analysis of etrain.info running-history data (2026).

The ML forecast was best on every measure, and its interval does not overlap with any other method, as Figure 6.1 shows. It was within 15 minutes in 59.1% of cases against 39.4% for the timetable. The timetable had a bias of −55.90 minutes, so trains arrived almost an hour later than scheduled on average.

![Figure 6.1: Mean absolute error by forecasting method with 95% confidence intervals](images/fig1_mae_by_method.jpg){width=80%}

*Note.* Cluster bootstrap over runs, 2,000 resamples. Source: author's analysis of etrain.info running-history data (2026).

Error grew with the distance still to travel for every method (Figure 6.2). With less than 100 km to go the ML MAE was 5.79 minutes against 30.37 for the timetable; beyond 1,500 km it was 60.86 against 88.87. At departure the ML MAE was 26.18 against 46.81, and in the last quarter of the route 15.89 against 73.62. The 80% window covered 75.0% of outcomes with a median width of 49.3 minutes, so it is slightly too narrow.

![Figure 6.2: Mean absolute error by distance still to travel](images/fig2_mae_by_horizon.jpg){width=80%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

## 6.3 Hypothesis Testing

Table 6.2 summarizes the tests at α = 0.05.

| ID | Statistic | p | Effect size | Decision |
|:--|:--|:--|:--|:--|
| H1 | W = 7,421,304 | < .001 | MAE 26.1 vs 56.7; skill 54.0% (52.2–55.8); better in 82% of runs | Reject |
| H1b | W = 6,975,265 | < .001 | MAE 26.1 vs 35.7; skill 27.0% (25.2–28.6) | Reject |
| H1c | W = 6,969,889 | < .001 | MAE 26.1 vs 41.9; skill 37.8% (35.2–40.3) | Reject |
| H1d | W = 7,438,291 | < .001 | MAE 26.2 vs 46.8; skill 44.1% (41.9–46.1) | Reject |
| H2 | H = 1,525.0 | < .001 | ε² = 0.091 | Reject |
| H3 | U = 31,815,603 | < .001 | r = 0.238; mean 85 vs 42 min | Reject |
| H4 | H = 23.7 | < .001 | ε² = 0.001 | Reject |
| H5 | ρ = 0.485 | < .001 | ρ = 0.485 | Reject |

: Table 6.2: Results of the hypothesis tests

*Note.* H1 to H1d: n = 4,149 runs; H2 to H4: n = 16,733 runs; H5: n = 1,166 train-station means. Source: author's analysis of etrain.info running-history data (2026).

The primary null hypothesis is rejected: the ML ETA cuts the average error from 56.7 to 26.1 minutes. It also beats carry-forward, the historical average and, before departure, the timetable. Category has a moderate effect (ε² = 0.091) and fog season a small-to-moderate one. Day of week is significant only because the sample is large; its effect is negligible. Delay rises moderately with route share.

## 6.4 Discussion

Permutation importance (Breiman, 2001) shows that three features dominate: the recent gain in delay between *i* and *j* (6.02 minutes increase in MAE when shuffled), the historical gain (4.78) and the current delay (4.26); month and day of week add almost nothing. Carry-forward is a strong baseline because delay persists (Goverde, 2010), but it is too optimistic on long horizons and too pessimistic where premium trains recover time. The model learns both effects. These results agree with Kecman and Goverde (2015) and Oneto et al. (2018). Shared daily shocks such as fog make the p-values somewhat optimistic, but with ML better in 82% of runs the conclusions do not depend on them.
