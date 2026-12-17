# Results summary (auto-generated)

Collection date: 17 Dec 2026. Source: etrain.info running history.
Sample: 53 trains; runs from 11 Dec 2025 to 10 Dec 2026.
Unit of observation: delay (minutes) of one run at one reporting station.

## Data pipeline

| Step | Rows |
|---|---|
| Raw station observations | 421367 (16893 runs) |
| After removing missing delays | 398176 |
| Implausible delays removed (< -180 or > 1440 min) | 11 |
| After matching stations to the current timetable | 395531 |
| Clean rows | 395531 (16735 runs) |
| Runs reaching destination (punctuality analysis) | 16733 |

## Forecasting set-up

- Temporal hold-out: models are fitted on runs before 12 Sep 2026 (12586 runs,
  608,867 forecasts) and evaluated on later runs (4149 runs, 201,163 forecasts).
- A forecast is made at each reporting station for every later station of the same run.
- Gradient boosting: 400 iterations (maximum 400; early stopping on a 10% validation split).

## Key indicators

- **Runs analysed:** 16,735
- **Station observations:** 395,531
- **Hold-out forecasts:** 201,163
- **ML MAE (min):** 26.1
- **Scheduled MAE (min):** 56.7
- **Skill vs schedule:** 54%
- **Arrivals on time:** 64%

## ETA accuracy by method (hold-out)

| method                        |   mae_min |   mae_ci_low |   mae_ci_high |   rmse_min |   median_ae_min |   bias_min |   within_15_min_pct |   skill_vs_scheduled_pct |
|:------------------------------|----------:|-------------:|--------------:|-----------:|----------------:|-----------:|--------------------:|-------------------------:|
| Scheduled ETA                 |     56.72 |        53.88 |         59.64 |     113.87 |           23    |     -55.9  |                39.4 |                        0 |
| Current delay carried forward |     35.72 |        34.31 |         37.14 |      73.36 |           16    |     -20.69 |                48.5 |                       37 |
| Historical average delay      |     41.95 |        39.75 |         44.3  |      87.24 |           21.81 |      -4.49 |                38   |                       26 |
| ML (gradient boosting)        |     26.08 |        25.05 |         27.16 |      57.21 |           10.97 |      -4.11 |                59.1 |                       54 |

ML 80% prediction interval: empirical coverage
75.0%, median width 49.3 min.

### By distance still to travel

| horizon   |     n |   mae_scheduled |   mae_carry |   mae_historical |   mae_ml |   skill_vs_scheduled_pct |   skill_vs_carry_pct |
|:----------|------:|----------------:|------------:|-----------------:|---------:|-------------------------:|---------------------:|
| <100 km   | 16893 |           30.37 |       10.33 |            21.85 |     5.79 |                    80.94 |                43.95 |
| 100-250   | 37947 |           43.27 |       17.87 |            30.88 |    10.47 |                    75.8  |                41.42 |
| 250-500   | 42849 |           47.03 |       23.66 |            34.87 |    16.24 |                    65.47 |                31.36 |
| 500-1000  | 52634 |           61.08 |       38.88 |            45.9  |    29.65 |                    51.46 |                23.74 |
| 1000-1500 | 31692 |           73.33 |       56.37 |            53.97 |    41.92 |                    42.83 |                25.63 |
| 1500+ km  | 19148 |           88.87 |       77.59 |            66.69 |    60.86 |                    31.51 |                21.56 |

### By share of route completed when the forecast is made

| progress     |     n |   mae_scheduled |   mae_carry |   mae_historical |   mae_ml |   skill_vs_scheduled_pct |   skill_vs_carry_pct |
|:-------------|------:|----------------:|------------:|-----------------:|---------:|-------------------------:|---------------------:|
| At departure | 37277 |           46.81 |       40.85 |            33.93 |    26.18 |                    44.06 |                35.9  |
| 0-25%        | 72726 |           47.37 |       33.01 |            35.57 |    26.84 |                    43.34 |                18.7  |
| 25-50%       | 50329 |           65.98 |       39.72 |            47.97 |    28.94 |                    56.15 |                27.15 |
| 50-75%       | 27647 |           69.78 |       34.29 |            49.36 |    23.58 |                    66.21 |                31.24 |
| 75-100%      | 13184 |           73.62 |       23.84 |            61.23 |    15.89 |                    78.42 |                33.37 |

### By train category

| category_group         |      n |   mae_scheduled |   mae_carry |   mae_historical |   mae_ml |   skill_vs_scheduled_pct |   skill_vs_carry_pct |
|:-----------------------|-------:|----------------:|------------:|-----------------:|---------:|-------------------------:|---------------------:|
| Duronto                |   5134 |           44.77 |       28.68 |            50.02 |    27.44 |                    38.7  |                 4.31 |
| Rajdhani               |  30809 |           28.95 |       19.27 |            28.42 |    17.65 |                    39.04 |                 8.43 |
| Shatabdi               |  16133 |           17.58 |       10.46 |            16.04 |     6.12 |                    65.21 |                41.51 |
| Superfast/Mail/Express | 139190 |           71.02 |       44.42 |            49.6  |    31.67 |                    55.41 |                28.71 |
| Vande Bharat           |   9897 |           12.1  |        9.34 |            14.45 |     5.49 |                    54.6  |                41.2  |

### By hold-out month

| test_month   |     n |   mae_scheduled |   mae_carry |   mae_historical |   mae_ml |   skill_vs_scheduled_pct |   skill_vs_carry_pct |
|:-------------|------:|----------------:|------------:|-----------------:|---------:|-------------------------:|---------------------:|
| 2026-09      | 42077 |           50.74 |       33.81 |            38.61 |    21.72 |                    57.18 |                35.74 |
| 2026-10      | 68774 |           67.5  |       40.85 |            50.91 |    27.48 |                    59.29 |                32.73 |
| 2026-11      | 68019 |           52.69 |       33.36 |            38.21 |    27.89 |                    47.07 |                16.41 |
| 2026-12      | 22293 |           47.08 |       30.7  |            32    |    24.45 |                    48.07 |                20.35 |

## Hypothesis tests (alpha = 0.05)

| ID | Hypothesis | Test | Statistic | p-value | Effect size | n | Decision |
|---|---|---|---|---|---|---|---|
| H1 | H0: the ML ETA is no better than the scheduled ETA | Wilcoxon signed-rank (one-sided, run level) | 7421304.0 | < 0.001 | MAE 26.1 vs 56.7 min; skill = 54.0% (95% CI 52.2 to 55.8); ML better in 82% of runs | 4149 | Reject H0 |
| H1b | H0: the ML ETA is no better than carrying the current delay forward | Wilcoxon signed-rank (one-sided, run level) | 6975265.0 | < 0.001 | MAE 26.1 vs 35.7 min; skill = 27.0% (95% CI 25.2 to 28.6); ML better in 79% of runs | 4149 | Reject H0 |
| H1c | H0: the ML ETA is no better than the historical average delay | Wilcoxon signed-rank (one-sided, run level) | 6969889.0 | < 0.001 | MAE 26.1 vs 41.9 min; skill = 37.8% (95% CI 35.2 to 40.3); ML better in 73% of runs | 4149 | Reject H0 |
| H1d | H0: at departure, the ML ETA is no better than the scheduled ETA | Wilcoxon signed-rank (one-sided, run level) | 7438291.0 | < 0.001 | MAE 26.2 vs 46.8 min; skill = 44.1% (95% CI 41.9 to 46.1); ML better in 82% of runs | 4149 | Reject H0 |
| H2 | H0: arrival delay does not differ between train categories | Kruskal-Wallis H | 1525.045 | < 0.001 | epsilon^2 = 0.091 | 16733 | Reject H0 |
| H3 | H0: fog-season (Dec-Feb) arrival delays are not higher than in other months | Mann-Whitney U (one-sided) | 31815603.0 | < 0.001 | rank-biserial r = 0.238; mean arrival delay 85 vs 42 min | 16733 | Reject H0 |
| H4 | H0: arrival delay does not differ by day of week | Kruskal-Wallis H | 23.694 | < 0.001 | epsilon^2 = 0.001 | 16733 | Reject H0 |
| H5 | H0: no monotonic association between share of route travelled and mean delay | Spearman rank correlation | 0.485 | < 0.001 | rho = 0.485 | 1166 | Reject H0 |

## Feature importance (permutation, hold-out)

| feature         |   mae_increase |   std |
|:----------------|---------------:|------:|
| recent_gain     |           6.02 |  0.09 |
| hist_gain       |           4.78 |  0.17 |
| cur_delay       |           4.26 |  0.06 |
| train_code      |           1.01 |  0.1  |
| hist_delay_j    |           0.64 |  0.03 |
| sched_min_ahead |           0.27 |  0.02 |
| recent_delay_j  |           0.21 |  0.03 |
| hist_delay_i    |           0.16 |  0.01 |
| frac_done       |           0.15 |  0.02 |
| km_done         |           0.13 |  0.01 |
| recent_delay_i  |           0.06 |  0.01 |
| prev_gain       |           0.04 |  0    |

## Arrival punctuality at destination

### By train category

| category_group         |   runs |   mean_delay |   median_delay |   p90_delay |   max_delay |   on_time_pct |
|:-----------------------|-------:|-------------:|---------------:|------------:|------------:|--------------:|
| Duronto                |    520 |         54.8 |              8 |         213 |         802 |          62.5 |
| Rajdhani               |   2809 |         39.5 |              7 |         125 |         920 |          71.9 |
| Shatabdi               |   2340 |         10.8 |              2 |          28 |         489 |          81.4 |
| Superfast/Mail/Express |   8975 |         77.4 |             14 |         260 |        1263 |          51.2 |
| Vande Bharat           |   2089 |          9.6 |              0 |          22 |        1203 |          86   |

### By month

| run_month   |   runs |   mean_delay |   median_delay |   p90_delay |   max_delay |   on_time_pct |
|:------------|-------:|-------------:|---------------:|------------:|------------:|--------------:|
| 2025-12     |    944 |        158.2 |           95.5 |         422 |        1203 |          34.9 |
| 2026-01     |   1398 |         88.2 |           26   |         281 |         708 |          44.1 |
| 2026-02     |   1260 |         44.2 |            7   |         164 |         647 |          64   |
| 2026-03     |   1407 |         31.1 |            3   |          81 |         662 |          74.3 |
| 2026-04     |   1385 |         30.5 |            4   |         105 |         708 |          73   |
| 2026-05     |   1438 |         36   |            5   |         114 |        1098 |          68.8 |
| 2026-06     |   1388 |         39.1 |            7   |         144 |         691 |          66.6 |
| 2026-07     |   1422 |         52.1 |            8   |         172 |        1240 |          66.2 |
| 2026-08     |   1436 |         33.9 |            5   |         136 |         714 |          71.4 |
| 2026-09     |   1383 |         43.9 |            8   |         162 |         664 |          65.7 |
| 2026-10     |   1429 |         70.7 |           11   |         243 |        1263 |          59.5 |
| 2026-11     |   1390 |         42.2 |            9   |         143 |         941 |          64   |
| 2026-12     |    453 |         34.3 |            8   |         106 |         665 |          67.1 |

### By day of week

| dow   |   runs |   mean_delay |   median_delay |   p90_delay |   max_delay |   on_time_pct |
|:------|-------:|-------------:|---------------:|------------:|------------:|--------------:|
| Mon   |   2530 |         53.6 |              7 |         200 |         941 |          65.3 |
| Tue   |   2270 |         52.1 |              8 |         192 |        1240 |          64.4 |
| Wed   |   2274 |         58.2 |              9 |         216 |        1263 |          60.8 |
| Thu   |   2362 |         50.8 |              7 |         190 |        1091 |          63.8 |
| Fri   |   2626 |         52.5 |              9 |         186 |        1098 |          62.5 |
| Sat   |   2360 |         48.5 |              7 |         179 |        1203 |          64.1 |
| Sun   |   2311 |         52.3 |              7 |         200 |        1177 |          64.2 |

### By train

|   train_no | name                | category               | zone   |   km |   stations |   runs |   mean_delay |   median_delay |   p90_delay |   max_delay |   on_time_pct |
|-----------:|:--------------------|:-----------------------|:-------|-----:|-----------:|-------:|-------------:|---------------:|------------:|------------:|--------------:|
|      12809 | HOWRAH MAIL         | Superfast/Mail/Express | SER    | 1968 |         45 |    365 |        350.8 |          340   |         503 |         892 |           0   |
|      12859 | GITANJALI EXP       | Superfast/Mail/Express | SER    | 1968 |         28 |    365 |        251.6 |          237   |         365 |        1177 |           0   |
|      12627 | KARNATAKA EXP       | Superfast/Mail/Express | SWR    | 2395 |         35 |    365 |        126.3 |           77   |         293 |        1098 |          26.3 |
|      15909 | AVADH ASSAM EXP     | Superfast/Mail/Express | NFR    | 3115 |         97 |    352 |        106.5 |           60.5 |         246 |         708 |          21.9 |
|      12137 | PUNJAB MAIL         | Superfast/Mail/Express | CR     | 1936 |         54 |    365 |         89.4 |           31   |         299 |         964 |          34.8 |
|      12839 | HWH MAS EXP         | Superfast/Mail/Express | SER    | 1662 |         35 |    364 |         89.3 |           55   |         230 |        1263 |          32.7 |
|      12423 | DBRT NDLS RAJDHANI  | Rajdhani               | NR     | 2435 |         25 |    365 |         81.4 |           13   |         276 |         822 |          54.2 |
|      12555 | GORAKDAM EXPRES     | Superfast/Mail/Express | NER    | 1123 |         21 |    365 |         78.3 |           23   |         226 |         609 |          47.9 |
|      12649 | SAMPARK KRANTI      | Superfast/Mail/Express | SWR    | 2753 |         20 |    260 |         78   |           27   |         254 |         647 |          43.1 |
|      12621 | TAMIL NADU EXP      | Superfast/Mail/Express | SR     | 2188 |         13 |    365 |         77.4 |           16   |         245 |         941 |          48.5 |
|      12801 | PURUSHOTTAM EXP     | Superfast/Mail/Express | ECOR   | 1843 |         33 |    365 |         68.5 |           17   |         205 |         590 |          49   |
|      12615 | GRAND TRUNK EXP     | Superfast/Mail/Express | SR     | 2182 |         39 |    365 |         65.5 |           15   |         188 |         738 |          50.4 |
|      12273 | NDLS DURONTO        | Duronto                | ER     | 1531 |          7 |    104 |         64.8 |           12.5 |         241 |         802 |          59.6 |
|      11019 | KONARK EXPRESS      | Superfast/Mail/Express | CR     | 1943 |         44 |    364 |         63.6 |           11   |         172 |        1240 |          56.6 |
|      12259 | BKN DURONTO EXP     | Duronto                | ER     | 1918 |         12 |    209 |         59.7 |           10   |         262 |         790 |          55   |
|      12269 | DURONTO EXPRESS     | Duronto                | SR     | 2180 |          8 |    104 |         56   |            9   |         219 |         650 |          63.5 |
|      16345 | NETRAVATI EXP       | Superfast/Mail/Express | SR     | 1800 |         49 |    365 |         54.3 |           30   |         164 |         339 |          41.6 |
|      12301 | KOLKATA RAJDHNI     | Rajdhani               | ER     | 1449 |          9 |    312 |         49.8 |           10   |         139 |         705 |          65.4 |
|      12625 | KERALA EXPRESS      | Superfast/Mail/Express | SR     | 3040 |         43 |    365 |         49.3 |            9   |         141 |         913 |          59.5 |
|      11077 | JHELUM EXPRESS      | Superfast/Mail/Express | CR     | 2174 |         66 |    365 |         46.3 |            5   |         135 |         585 |          58.1 |
|      13005 | AMRITSAR MAIL       | Superfast/Mail/Express | ER     | 1910 |         60 |    364 |         44   |           13.5 |         116 |         859 |          54.4 |
|      12723 | TELANGANA  EXP      | Superfast/Mail/Express | SCR    | 1683 |         18 |    365 |         42.4 |            9   |         163 |         661 |          65.2 |
|      12309 | RJPB RAJDHANI       | Rajdhani               | ECR    | 1003 |          7 |    364 |         42.1 |            5   |         160 |         661 |          77.7 |
|      22435 | VANDE BHARAT EXP    | Vande Bharat           | NR     |  771 |          4 |    312 |         41.5 |            9   |          76 |        1203 |          70.5 |
|      12313 | RAJDHANI EXP        | Rajdhani               | ER     | 1455 |          8 |    364 |         40.8 |            7   |         142 |         623 |          74.5 |
|      12559 | SHIV GANGA EXP      | Superfast/Mail/Express | NER    |  757 |          5 |    364 |         40.3 |           -1   |         165 |         652 |          71.2 |
|      12779 | GOA EXPRESS         | Superfast/Mail/Express | SWR    | 2203 |         33 |    365 |         39   |            5   |         137 |         572 |          75.6 |
|      12367 | VIKRAMSHILA EXPRESS | Superfast/Mail/Express | ER     | 1209 |         23 |    365 |         38.2 |           -1   |         183 |         548 |          74   |
|      12001 | NDLS SHATABDI       | Shatabdi               | NR     |  707 |         11 |    365 |         36.9 |            8   |         112 |         489 |          64.7 |
|      22691 | RAJDHANI EXP        | Rajdhani               | SWR    | 2371 |         16 |    365 |         36.7 |            9   |         118 |         407 |          66   |
|      12397 | MAHABODHI EXP       | Superfast/Mail/Express | ECR    |  989 |         16 |    365 |         34.5 |            1   |         131 |         547 |          72.9 |
|      12263 | NZM DURONTO EXP     | Duronto                | NR     | 1520 |          7 |    103 |         33.7 |            1   |          86 |         723 |          79.6 |
|      12505 | NORTH EAST EXP      | Superfast/Mail/Express | NFR    | 1856 |         32 |    340 |         33.5 |            8   |         127 |         514 |          75.9 |
|      22439 | SVDK VANDE BHARAT   | Vande Bharat           | NR     |  655 |          7 |    217 |         32.1 |           11   |          43 |         613 |          63.6 |
|      12433 | RAJDHANI EXP        | Rajdhani               | NR     | 2180 |         10 |    104 |         29.2 |            6   |         116 |         278 |          78.8 |
|      12163 | CHENNAI EXPRESS     | Superfast/Mail/Express | CR     | 1268 |         26 |    365 |         22.9 |            3   |          94 |         696 |          77   |
|      12951 | MUMBAI RAJDHANI     | Rajdhani               | WR     | 1384 |          8 |    364 |         21.9 |            4   |          57 |         920 |          76.4 |
|      12925 | PASCHIM EXPRESS     | Superfast/Mail/Express | WR     | 1887 |         41 |    363 |         21.1 |            8   |          65 |         347 |          69.1 |
|      12431 | TVC NZM RAJDHANI    | Rajdhani               | NR     | 3144 |         22 |    157 |         21   |            2   |          59 |         599 |          77.1 |
|      12903 | GOLDEN TEMPLE ML    | Superfast/Mail/Express | WR     | 1880 |         34 |    364 |         20.9 |           -2   |          81 |        1016 |          73.1 |
|      12437 | RAJDHANI EXP        | Rajdhani               | NR     | 1667 |          7 |     52 |         19.9 |            4   |          55 |         250 |          75   |
|      12953 | AUG KR RAJ EXP      | Rajdhani               | WR     | 1377 |         13 |    362 |         18.5 |            4   |          40 |         914 |          83.4 |
|      12017 | DEHRADUN SHTBDI     | Shatabdi               | NR     |  315 |          8 |    364 |         17.7 |           14   |          28 |         187 |          62.1 |
|      12011 | KALKA SHTBDI        | Shatabdi               | NR     |  303 |          7 |    365 |         15.5 |            3   |          36 |         457 |          80.8 |
|      12027 | SHATABDI EXP        | Shatabdi               | SWR    |  362 |          5 |    313 |          7.7 |            5   |          18 |         147 |          86.6 |
|      20833 | VANDE BHARAT EXP    | Vande Bharat           | ECOR   |  699 |          7 |    312 |          5.3 |            0   |          17 |         213 |          88.5 |
|      12009 | SHATABDI EXP        | Shatabdi               | WR     |  491 |          9 |    309 |          4.4 |           -2   |          18 |         464 |          89.6 |
|      20901 | VANDE BHARAT EXP    | Vande Bharat           | WR     |  521 |         10 |    311 |          3.6 |            0   |          12 |         305 |          92.6 |
|      22301 | VANDE BHARAT EXP    | Vande Bharat           | ER     |  561 |          6 |    312 |          2.4 |           -2   |          14 |         276 |          92   |
|      22223 | SNSI VANDEBHARAT    | Vande Bharat           | CR     |  343 |          6 |    312 |          0   |           -4   |          15 |         220 |          90.1 |
|      12007 | SHATABDI EXP        | Shatabdi               | SR     |  500 |          4 |    311 |         -3.4 |           -6   |           4 |         265 |          95.8 |
|      12019 | SHATABDI EXPRESS    | Shatabdi               | ER     |  426 |          9 |    313 |         -9.7 |          -14   |           4 |         200 |          96.5 |
|      20607 | MYS VANDEBHARAT     | Vande Bharat           | SR     |  500 |          4 |    313 |        -10.5 |          -12   |          -2 |         103 |          97.8 |

## Figures

- figures/fig1_mae_by_method.png
- figures/fig2_mae_by_horizon.png
- figures/fig3_mae_by_progress.png
- figures/fig4_monthly_delay.png
- figures/fig5_delay_by_category.png
- figures/fig6_delay_accumulation.png
- figures/fig7_feature_importance.png
- figures/fig8_forecast_vs_actual.png
- figures/fig9_punctuality_by_train.png
- figures/fig10_dynamic_forecast_example.png
