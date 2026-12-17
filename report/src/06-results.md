# Chapter 6: Data Analysis and Results

This chapter describes the punctuality of the sampled trains, examines how delay builds up along a route, reports the accuracy of the four forecasting methods on the temporal hold-out, and presents the hypothesis tests. It closes with the drivers of the forecast, the web application as a research output, and a discussion. All delays and errors are in minutes. A run is on time when it reaches its destination no more than 15 minutes late.

## 6.1 Descriptive Profile of the Sample

### 6.1.1 Size of the Dataset

The collection produced 421,367 raw station observations from 16,893 runs of 53 trains. After removing rows without a delay (398,176 remained), 11 implausible delays and 2,634 observations at stations no longer in the timetable, the clean dataset holds 395,531 observations from 16,735 runs that left their origin between 11 December 2025 and 10 December 2026. Of these, 16,733 runs have a delay recorded at the destination and form the basis of the punctuality analysis.

### 6.1.2 Punctuality by Train Category

Across the 16,733 completed runs, 63.6% arrived on time. Table 6.1 shows that punctuality varied sharply by category.

| Category | Runs | Mean delay | Median delay | 90th percentile | Maximum | On time (%) |
|:--|--:|--:|--:|--:|--:|--:|
| Vande Bharat | 2,089 | 9.6 | 0 | 22 | 1,203 | 86.0 |
| Shatabdi | 2,340 | 10.8 | 2 | 28 | 489 | 81.4 |
| Rajdhani | 2,809 | 39.5 | 7 | 125 | 920 | 71.9 |
| Duronto | 520 | 54.8 | 8 | 213 | 802 | 62.5 |
| Superfast/Mail/Express | 8,975 | 77.4 | 14 | 260 | 1,263 | 51.2 |

: Table 6.1: Arrival delay at destination by train category (minutes)

*Note.* Source: author's analysis of etrain.info running-history data (2026).

The short-distance Vande Bharat and Shatabdi services arrived on time in more than four runs out of five. Rajdhani trains reached 71.9%, Duronto trains 62.5% and the Superfast/Mail/Express group only 51.2%. In every category the mean is far above the median, so the delay distribution is strongly right-skewed: most runs are close to time, and a minority of very late runs pulls the mean upward. Figure 6.1 shows these distributions.

![Figure 6.1: Distribution of arrival delay at destination by train category](images/fig5_delay_by_category.jpg){width=85%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

### 6.1.3 Monthly Pattern and Day of Week

As Figure 6.2 shows, December 2025 was the worst month, with a mean arrival delay of 158.2 minutes, a median of 95.5 minutes and only 34.9% of runs on time. January 2026 was also poor (mean 88.2 minutes, 44.1% on time), and February improved to 44.2 minutes and 64.0%. These are the winter months in which fog affects northern India. From March to August the mean stayed between 30.5 and 52.1 minutes, and March was the most punctual month (74.3%). October 2026 showed a second, smaller peak (mean 70.7 minutes, 59.5% on time).

![Figure 6.2: Mean arrival delay at destination by month (dark bars: fog season)](images/fig4_monthly_delay.jpg){width=85%}

*Note.* December 2025 and December 2026 are partial months. Source: author's analysis of etrain.info running-history data (2026).

Day of week made little difference. The on-time share ranged from 60.8% on Wednesday to 65.3% on Monday, the mean delay from 48.5 minutes (Saturday) to 58.2 minutes (Wednesday), and the median was 7 to 9 minutes on every day.

### 6.1.4 Punctuality by Train

Figure 6.3 ranks the 53 trains by on-time share. The Mysuru Vande Bharat (20607) was the most punctual train (97.8%). At the other end, the Howrah Mail via Nagpur (12809) and the Gitanjali Express (12859), which both run 1,968 km from Mumbai to Howrah, were late on every one of their 365 runs, with median arrival delays of 340 and 237 minutes. Their station records show that the delay builds up mainly after Bilaspur, on the section to Kharagpur and Howrah. This lateness is structural rather than the result of occasional bad days, which suggests that the timetable on that section cannot be kept under present traffic.

![Figure 6.3: Share of runs arriving within 15 minutes, by train](images/fig9_punctuality_by_train.jpg){width=85%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

## 6.2 Delay Accumulation along the Route

Figure 6.4 plots mean delay against the share of the route traveled. All categories start with small delays, between about 6 and 22 minutes, and then separate. The Superfast/Mail/Express group gains delay almost steadily and reaches about 90 minutes in the last tenth of the route. Duronto trains rise sharply in the last quarter. Rajdhani trains gain delay more slowly, to about 40 minutes.

![Figure 6.4: Mean delay by share of route traveled and train category](images/fig6_delay_accumulation.jpg){width=85%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

Near the destination, the mean delay of Rajdhani, Shatabdi and Vande Bharat trains falls, and Shatabdi and Vande Bharat trains end at about 10 minutes. This is consistent with recovery time built into the timetable on the final section of premium trains. Mail/Express trains show no such recovery. Carrying the current delay forward therefore tends to overestimate the arrival delay of late-running premium trains, and a model that learns train-specific recovery can improve on it.

## 6.3 Forecast Accuracy

### 6.3.1 Comparison of Methods

The methods were evaluated on 201,163 forecasts from 4,149 runs that left on or after 12 September 2026. The mean absolute error (MAE) is the main criterion, as Hyndman and Koehler (2006) recommend for errors measured in a common unit. Confidence intervals come from a cluster bootstrap over runs (Cameron et al., 2008; Efron & Tibshirani, 1993). Bias is the mean of forecast minus actual delay, so a negative value means that the method expects the train too early. Skill is the reduction in MAE relative to the scheduled ETA. Table 6.2 reports the results.

| Method | MAE (95% CI) | RMSE | Median AE | Bias | Within 15 min (%) | Skill (%) |
|:--|:--|--:|--:|--:|--:|--:|
| Scheduled ETA | 56.72 (53.88–59.64) | 113.87 | 23.00 | −55.90 | 39.4 | 0 |
| Current delay carried forward | 35.72 (34.31–37.14) | 73.36 | 16.00 | −20.69 | 48.5 | 37 |
| Historical average delay | 41.95 (39.75–44.30) | 87.24 | 21.81 | −4.49 | 38.0 | 26 |
| ML (gradient boosting) | 26.08 (25.05–27.16) | 57.21 | 10.97 | −4.11 | 59.1 | 54 |

: Table 6.2: Forecast accuracy of the four methods on the hold-out (minutes)

*Note.* n = 201,163 forecasts from 4,149 runs. Source: author's analysis of etrain.info running-history data (2026).

The machine learning (ML) forecast was the most accurate method on every measure. Its MAE of 26.08 minutes is 54% lower than that of the scheduled ETA, and its confidence interval does not overlap with that of any other method. Half of its errors were below 10.97 minutes, and 59.1% of its forecasts were within 15 minutes, against 39.4% for the timetable. Carry-forward was the strongest benchmark (skill 37%). The historical average was less accurate but almost unbiased. The timetable had a bias of −55.90 minutes: trains reached the forecast stations almost an hour later than scheduled on average. The small negative ML bias (−4.11 minutes) follows from the absolute-error loss, which targets the median of a right-skewed distribution. Figure 6.5 shows the MAE of each method.

![Figure 6.5: Mean absolute error by forecasting method with 95% confidence intervals](images/fig1_mae_by_method.jpg){width=85%}

*Note.* Cluster bootstrap over runs, 2,000 resamples. Source: author's analysis of etrain.info running-history data (2026).

### 6.3.2 Accuracy by Forecast Horizon

Table 6.3 shows that the error of every method grew with the distance still to travel.

| Distance to go | n | Scheduled | Carry-forward | Historical | ML | Skill vs scheduled (%) | Skill vs carry (%) |
|:--|--:|--:|--:|--:|--:|--:|--:|
| < 100 km | 16,893 | 30.37 | 10.33 | 21.85 | 5.79 | 80.94 | 43.95 |
| 100–250 km | 37,947 | 43.27 | 17.87 | 30.88 | 10.47 | 75.80 | 41.42 |
| 250–500 km | 42,849 | 47.03 | 23.66 | 34.87 | 16.24 | 65.47 | 31.36 |
| 500–1,000 km | 52,634 | 61.08 | 38.88 | 45.90 | 29.65 | 51.46 | 23.74 |
| 1,000–1,500 km | 31,692 | 73.33 | 56.37 | 53.97 | 41.92 | 42.83 | 25.63 |
| 1,500+ km | 19,148 | 88.87 | 77.59 | 66.69 | 60.86 | 31.51 | 21.56 |

: Table 6.3: Mean absolute error by distance still to travel (minutes)

With less than 100 km to go, the ML forecast was within 5.79 minutes on average, 80.94% better than the timetable. Beyond 1,500 km its MAE was 60.86 minutes, still 31.51% better. Carry-forward beat the historical average on short horizons, but beyond 1,000 km the historical average was better (66.69 against 77.59 minutes beyond 1,500 km). The current delay is a good guide to the near future and the train's usual pattern a better guide to the distant future. The ML model combines both and leads in every band, as Figure 6.6 shows.

![Figure 6.6: Mean absolute error by distance still to travel](images/fig2_mae_by_horizon.jpg){width=85%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

### 6.3.3 Accuracy by Journey Progress

Table 6.4 groups the forecasts by the share of the route completed when they were made.

| Progress | n | Scheduled | Carry-forward | Historical | ML | Skill vs scheduled (%) | Skill vs carry (%) |
|:--|--:|--:|--:|--:|--:|--:|--:|
| At departure | 37,277 | 46.81 | 40.85 | 33.93 | 26.18 | 44.06 | 35.90 |
| 0–25% | 72,726 | 47.37 | 33.01 | 35.57 | 26.84 | 43.34 | 18.70 |
| 25–50% | 50,329 | 65.98 | 39.72 | 47.97 | 28.94 | 56.15 | 27.15 |
| 50–75% | 27,647 | 69.78 | 34.29 | 49.36 | 23.58 | 66.21 | 31.24 |
| 75–100% | 13,184 | 73.62 | 23.84 | 61.23 | 15.89 | 78.42 | 33.37 |

: Table 6.4: Mean absolute error by share of route completed when the forecast was made (minutes)

Even at departure the ML MAE was 26.18 minutes against 46.81 for the timetable. At that point the only run-specific input is the delay at the origin, so the gain comes from the train's recent and historical behavior. As the journey progressed, the timetable error rose to 73.62 minutes, because the remaining stations are those where delay has built up, while the ML error fell to 15.89 minutes. The skill is therefore highest in the last quarter of the route (78.42%), as Figure 6.7 shows.

![Figure 6.7: Mean absolute error by share of route completed](images/fig3_mae_by_progress.jpg){width=85%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

### 6.3.4 Accuracy by Category and Hold-out Month

Table 6.5 shows that the ML forecast was the most accurate method in every category.

| Category | n | Scheduled | Carry-forward | Historical | ML | Skill vs scheduled (%) | Skill vs carry (%) |
|:--|--:|--:|--:|--:|--:|--:|--:|
| Duronto | 5,134 | 44.77 | 28.68 | 50.02 | 27.44 | 38.70 | 4.31 |
| Rajdhani | 30,809 | 28.95 | 19.27 | 28.42 | 17.65 | 39.04 | 8.43 |
| Shatabdi | 16,133 | 17.58 | 10.46 | 16.04 | 6.12 | 65.21 | 41.51 |
| Superfast/Mail/Express | 139,190 | 71.02 | 44.42 | 49.60 | 31.67 | 55.41 | 28.71 |
| Vande Bharat | 9,897 | 12.10 | 9.34 | 14.45 | 5.49 | 54.60 | 41.20 |

: Table 6.5: Mean absolute error by train category (minutes)

For Shatabdi and Vande Bharat trains the ML error was about 6 minutes, more than 40% below carry-forward. For Rajdhani and Duronto trains the gain over carry-forward was small (8.43% and 4.31%). These trains have few reporting stations, so the model sees little of the run between observations. The Superfast/Mail/Express group supplied 139,190 of the forecasts and had the largest errors, but also a skill of 28.71% over carry-forward.

Table 6.6 checks stability over time.

| Month | n | Scheduled | Carry-forward | Historical | ML | Skill vs scheduled (%) | Skill vs carry (%) |
|:--|--:|--:|--:|--:|--:|--:|--:|
| September 2026 | 42,077 | 50.74 | 33.81 | 38.61 | 21.72 | 57.18 | 35.74 |
| October 2026 | 68,774 | 67.50 | 40.85 | 50.91 | 27.48 | 59.29 | 32.73 |
| November 2026 | 68,019 | 52.69 | 33.36 | 38.21 | 27.89 | 47.07 | 16.41 |
| December 2026 | 22,293 | 47.08 | 30.70 | 32.00 | 24.45 | 48.07 | 20.35 |

: Table 6.6: Mean absolute error by hold-out month (minutes)

*Note.* The hold-out starts on 12 September and ends on 10 December 2026.

The ML MAE stayed between 21.72 and 27.89 minutes, and its skill against the timetable between 47.07% and 59.29%. The gain over carry-forward was smaller in November and December, the months furthest from the training data. The model nevertheless beat every benchmark in every month, so the result does not depend on one favorable period.

### 6.3.5 Prediction Intervals and Individual Forecasts

The two quantile models (Koenker & Bassett, 1978) give an 80% ETA window. On the hold-out it covered 75.0% of outcomes, with a median width of 49.3 minutes. The window is informative but slightly too narrow.

Figure 6.8 plots ML forecasts against actual delays. Most points lie near the diagonal. The largest errors lie far below it: the train lost much time after the forecast was made, which neither its current delay nor its history could reveal. These errors explain why the ML RMSE (57.21 minutes) is more than twice its MAE.

![Figure 6.8: ML forecast against actual delay on the hold-out](images/fig8_forecast_vs_actual.jpg){width=85%}

*Note.* Random sample of hold-out forecasts. Source: author's analysis of etrain.info running-history data (2026).

Figure 6.9 shows the forecast being updated during one run of the Avadh Assam Express (15909), which left Dibrugarh (DBRG) on 5 October 2026. The forecast made at the origin expected more delay in the middle of the route than occurred, and its band was wide. Forecasts made later at New Cooch Behar (NCB) and Siwan (SV) moved closer to the actual delay, with narrower bands. All three expected the train to lose time towards Rohtak (ROK) and Maur (MAUR) and to recover most of it before Lalgarh (LGH), the destination, which is what happened.

![Figure 6.9: Dynamic ETA updates for train 15909, run of 5 October 2026](images/fig10_dynamic_forecast_example.jpg){width=85%}

*Note.* Shaded bands are 80% intervals. Source: author's analysis of etrain.info running-history data (2026).

## 6.4 Hypothesis Testing

Table 6.7 summarizes the tests at α = 0.05. Because forecasts within a run are correlated, H1 to H1d compare one value per hold-out run (its MAE under each method) with the one-sided Wilcoxon signed-rank test (Wilcoxon, 1945). H2 and H4 use the Kruskal-Wallis test (Kruskal & Wallis, 1952), H3 the one-sided Mann-Whitney U test (Mann & Whitney, 1947), and H5 Spearman's rank correlation (Spearman, 1904). H3 and H4 use the train-relative delay (delay minus the train's median delay at that station).

| ID | Hypothesis (H0) | Test | Statistic | p | Effect size | Decision |
|:--|:--|:--|--:|:--|:--|:--|
| H1 | ML ETA no better than scheduled ETA | Wilcoxon signed-rank, one-sided, n = 4,149 runs | W = 7,421,304 | < .001 | MAE 26.1 vs 56.7; skill 54.0% (95% CI 52.2–55.8); ML better in 82% of runs | Reject |
| H1b | ML ETA no better than carry-forward | Wilcoxon signed-rank, one-sided, n = 4,149 | W = 6,975,265 | < .001 | MAE 26.1 vs 35.7; skill 27.0% (25.2–28.6); better in 79% | Reject |
| H1c | ML ETA no better than historical average | Wilcoxon signed-rank, one-sided, n = 4,149 | W = 6,969,889 | < .001 | MAE 26.1 vs 41.9; skill 37.8% (35.2–40.3); better in 73% | Reject |
| H1d | At departure, ML ETA no better than scheduled ETA | Wilcoxon signed-rank, one-sided, n = 4,149 | W = 7,438,291 | < .001 | MAE 26.2 vs 46.8; skill 44.1% (41.9–46.1); better in 82% | Reject |
| H2 | Arrival delay does not differ by category | Kruskal-Wallis, n = 16,733 | H = 1,525.0 | < .001 | ε² = 0.091 | Reject |
| H3 | Fog-season delays not higher than other months | Mann-Whitney U, one-sided, n = 16,733 | U = 31,815,603 | < .001 | r = 0.238; mean 85 vs 42 min | Reject |
| H4 | Arrival delay does not differ by day of week | Kruskal-Wallis, n = 16,733 | H = 23.7 | < .001 | ε² = 0.001 | Reject |
| H5 | No monotonic association between route share traveled and mean delay | Spearman, n = 1,166 train-station means | ρ = 0.485 | < .001 | ρ = 0.485 | Reject |

: Table 6.7: Results of the hypothesis tests

*Note.* MAE in minutes; r is the rank-biserial correlation. Source: author's analysis of etrain.info running-history data (2026).

**H1.** The primary null hypothesis, that the ML ETA is no better than the scheduled ETA, is rejected (W = 7,421,304, p < .001). The effect is large in practice: the average ETA error falls from 56.7 to 26.1 minutes, a reduction of 54.0% (95% CI 52.2% to 55.8%), and the ML ETA was more accurate in 82% of runs. A typical error of about an hour becomes one of under half an hour.

**H1b.** The null hypothesis is rejected (W = 6,975,265, p < .001), with a skill of 27.0% over carry-forward and ML better in 79% of runs. This comparison matters most in practice, because carry-forward is what a passenger does when reading a live status page. The model adds value beyond that rule.

**H1c.** The null hypothesis is rejected (W = 6,969,889, p < .001), with a skill of 37.8%. ML was better in 73% of runs, the lowest share of the three comparisons, because the historical average is competitive on long horizons.

**H1d.** Even for forecasts made at the origin the null hypothesis is rejected (W = 7,438,291, p < .001): 26.2 against 46.8 minutes, a skill of 44.1%. A better ETA is available before the train leaves.

**H2.** The null hypothesis is rejected (H = 1,525.0, p < .001). With ε² = 0.091, category explains about 9% of the rank variation in arrival delay, a moderate effect. Most variation lies between runs and trains within a category.

**H3.** The null hypothesis is rejected (U = 31,815,603, p < .001). Fog-season runs averaged 85 minutes late against 42 minutes in other months. Because the test uses train-relative delay, chronically late trains do not drive the result. The rank-biserial correlation of 0.238 indicates a small-to-moderate effect.

**H4.** The null hypothesis is formally rejected (H = 23.7, p < .001), but the effect is negligible (ε² = 0.001): day of week explains about 0.1% of the variation. With 16,733 runs the test can detect differences far too small to matter. The result is statistically significant but of no practical significance, and Section 6.5 confirms that day of week adds nothing to the forecast.

**H5.** The null hypothesis is rejected (ρ = 0.485, p < .001). Mean delay rises moderately with the share of route traveled. The association is not stronger because premium trains recover time near the destination (Figure 6.4).

## 6.5 What Drives the Forecast

Figure 6.10 reports permutation importance on the hold-out: the increase in MAE when one feature is shuffled (Breiman, 2001).

![Figure 6.10: Permutation feature importance (increase in MAE when shuffled)](images/fig7_feature_importance.jpg){width=85%}

*Note.* Source: author's analysis of etrain.info running-history data (2026).

Three features dominate. The recent gain, the change in delay between stations *i* and *j* averaged over the train's last 7 completed runs, raised the MAE by 6.02 minutes when shuffled. The historical gain, the same quantity over the training period, added 4.78 minutes, and the current delay 4.26 minutes. Together they tell the model where the train stands and how much time it usually gains or loses on the stretch ahead. The recent gain ranks first, so a train's current pattern, such as a temporary speed restriction, matters more than its long-term average. Train identity added 1.01 minutes and the historical delay at *j* 0.64 minutes; every other feature added less than 0.3 minutes.

Calendar features added little once recent behavior was known. Day of week (−0.05) and scheduled hour (−0.07) were near zero, and month (−0.42) slightly worsened accuracy, probably because October and November were absent from the training period. The recent features already capture seasonal conditions such as fog, whatever their cause.

## 6.6 Interactive Application as a Result

The deployed application, RailPulse, turns these results into a usable tool. It is built with Next.js (Vercel, n.d.) and uses Apache ECharts for charts (Li et al., 2018). A TypeScript port of the trained trees reproduces the Python predictions exactly (maximum difference 0.0 minutes over 300 random rows; no mismatched rows in five full forecasts). The live tracker applies the model to the current run of any sampled train, using the RailRadar API for the latest delay when a key is configured (RailRadar, n.d.) and a clearly labeled model estimate otherwise. For the Mumbai Rajdhani (12951) of 17 December 2026 reported 25 minutes late at Vadodara, the deployed model forecasts 14 minutes at New Delhi, which reflects the recovery described in Section 6.2. The replay page steps through hold-out runs as in Figure 6.9, and the insights page presents the punctuality results. Figure 6.11 shows its calendar heatmap: for the Howrah Mail (12809) almost every run falls in the darkest band.

![Figure 6.11: Calendar heatmap of arrival delay on the RailPulse insights page (train 12809)](images/app-calendar.jpg){width=85%}

*Note.* Screenshot of the RailPulse application. Source: author's work (2026).

## 6.7 Discussion

The results agree with the data-driven delay prediction literature. Kecman and Goverde (2015) showed that models fitted to historical running and dwell times improve on timetable-based predictions, and Oneto et al. (2018) reached a similar conclusion with data-driven prediction systems on a large network. This study confirms the finding for long-distance Indian trains using only a public secondary source. Effect sizes cannot be compared directly, because networks, horizons and error measures differ; Spanninger et al. (2023) note in their review that such differences make results hard to compare. For this reason the study reports its results against three explicit benchmarks on a temporal hold-out.

Carry-forward is a strong baseline because delay is persistent: a train late at one station is late at the next, and recovery is limited to timetable slack. The same persistence underlies delay propagation models (Goverde, 2010). Carry-forward fails in two situations. Over long horizons trains keep losing time, so it is too optimistic; near the destination premium trains recover time, so it is too pessimistic. The gradient-boosted model (Friedman, 2001) learns both effects from the gain features, which is why they were its most important inputs.

The timetable bias of −55.90 minutes shows that the scheduled ETA is systematically optimistic for these trains. This bias is why even the almost unbiased historical average reduced the timetable error by 26%. Passenger information that shows only the scheduled time leaves much of this predictable error uncorrected.

The skill of the ML forecast was largest near the destination: 80.94% with less than 100 km to go and 78.42% in the last quarter of the route. This is when passengers and people meeting trains make decisions. Far ahead, errors remain large, which supports the stochastic view of Corman and Kecman (2018), who treat future delays as probability distributions rather than single values.

The main limitation concerns correlated shocks. Fog and network disruptions affect many trains on the same day, but the run-level tests and run-cluster bootstrap treat runs as independent, so the p-values are somewhat optimistic. Diebold and Mariano (1995) discuss how dependence between forecast errors affects tests of predictive accuracy. Here the effects are large: ML was better in 82% of runs and the lower bound of the skill interval was 52.2%, so the conclusions do not depend on the exact p-values. The same shocks explain the under-coverage of the 80% interval and the largest errors in Figure 6.8. A model that follows one train at a time cannot foresee a disruption that has not yet reached it.
