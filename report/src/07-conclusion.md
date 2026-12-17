# Chapter 7: Conclusions, Recommendations and Implications

This chapter summarizes the findings of the study, states the conclusions on each hypothesis, and draws out recommendations and implications for passengers, Indian Railways and researchers. It then sets out the limitations of the study, directions for future work and the learning outcomes of the project.

## 7.1 Summary of Findings

The study collected one year of running history for 53 long-distance trains from etrain.info, built a machine learning ETA model, and compared it with three benchmarks on a 90-day temporal hold-out. The main findings are as follows.

1. The clean dataset contains 395,531 station observations from 16,735 runs between 11 December 2025 and 10 December 2026. Overall, 63.6% of runs reached their destination within 15 minutes of the timetable.
2. Punctuality depends strongly on the type of train: Vande Bharat 86.0%, Shatabdi 81.4%, Rajdhani 71.9%, Duronto 62.5% and Superfast/Mail/Express 51.2% on time.
3. Delay is seasonal. December 2025 was the worst month (mean 158.2 minutes, 34.9% on time), and fog-season runs averaged 85 minutes late against 42 minutes in other months.
4. Two trains, the Howrah Mail (12809) and the Gitanjali Express (12859), were late on every run, with most of the delay gained between Bilaspur and Howrah.
5. Delay accumulates along the route, but premium trains recover time near the destination, while Mail/Express trains do not.
6. The ML ETA had a hold-out MAE of 26.08 minutes (95% CI 25.05 to 27.16), against 56.72 minutes for the scheduled ETA, 35.72 minutes for carry-forward and 41.95 minutes for the historical average. It was within 15 minutes in 59.1% of cases, against 39.4% for the timetable.
7. The ML skill against the timetable was 54.0%. It rose to 80.94% with less than 100 km to go and was 44.06% even at departure.
8. The 80% ETA window covered 75.0% of outcomes, with a median width of 49.3 minutes, so it is slightly too narrow.
9. The recent and historical delay gain between stations and the current delay drive the forecast. Calendar features add little once recent behavior is known.
10. The model runs in a public web application, RailPulse, whose TypeScript implementation reproduces the Python predictions exactly.

## 7.2 Conclusions on the Hypotheses

The primary null hypothesis of SIH problem statement 26028, that an ML ETA is no better than the scheduled ETA, is rejected. The ML ETA more than halves the average error and is more accurate in 82% of runs. The model also beats the two dynamic benchmarks, carry-forward (H1b) and the historical average (H1c), and it beats the timetable even before departure (H1d). The study therefore concludes that historical running data, used in a gradient-boosted model, gives materially better train ETAs than the timetable and than simple rules.

For the descriptive hypotheses, train category (H2), fog season (H3) and position along the route (H5) are all associated with delay. The effects are moderate for category and route position and small-to-moderate for fog season. Day of week (H4) is statistically significant only because the sample is large; its effect size (ε² = 0.001) is negligible, and the study concludes that day of week has no practical bearing on delay.

## 7.3 Recommendations

### 7.3.1 For Passengers and Travel Applications

Passengers should not rely on the scheduled time, or on the scheduled time plus the current delay, when planning around long-distance trains. The timetable was optimistic by almost an hour on average in the hold-out. Travel applications that show live status should add a forecast arrival time with a range, based on the train's recent behavior, as RailPulse does. They should also state clearly whether a position is reported or estimated.

### 7.3.2 For Indian Railways and CRIS

The Centre for Railway Information Systems (CRIS) operates the National Train Enquiry System (NTES), the official source of running status (Centre for Railway Information Systems, n.d.). Two steps are recommended. First, Indian Railways should publish historical running data as open data, with arrival and departure delays at every station, so that researchers do not depend on unofficial secondary sources. Second, NTES should show a machine learning ETA with an uncertainty range next to the current delay. The present study shows that even a model built only from public data reduces the ETA error by more than half.

### 7.3.3 For Congested Corridors

The Bilaspur–Howrah section deserves operational review. Two daily trains on this route were late on every run of the year, which indicates that their timetables are not achievable under present traffic. Either the paths or the published timings of these trains should be revised, so that the timetable gives passengers honest information.

### 7.3.4 For Future Researchers

Researchers should evaluate delay models on a temporal hold-out against explicit benchmarks, including carry-forward, and should report run-level tests and effect sizes as well as p-values. Spanninger et al. (2023) note that differences in data and evaluation make published results hard to compare, and common benchmarks would help.

## 7.4 Implications for Theory

The study adds evidence from Indian Railways to a literature drawn mainly from European networks (Kecman & Goverde, 2015; Oneto et al., 2018). It shows that the gains of data-driven prediction hold on a large, congested network with long journeys and strong seasonal effects. The feature importance results show that the delay a train usually gains between two stations, especially over its most recent runs, carries more information than calendar variables. This supports modeling the change in delay rather than the delay itself. The study also shows that a forecast can be useful before departure, when no in-run information exists, because recent runs reveal the train's current condition. Finally, the H4 result is a reminder that large observational samples make trivial effects significant, so effect sizes must guide interpretation.

## 7.5 Implications for Practice

The study shows that a useful ETA service can be built from public data and open-source tools. The model is small enough to run inside a web application, and the parity check shows that it can be moved between languages without loss of accuracy. Operators can use the same approach to flag trains whose timetables are consistently missed, and to give staff at stations better notice of late arrivals. The clear labeling of estimated and live positions in RailPulse also shows how a service can stay honest when live data is unavailable.

## 7.6 Limitations

The study has the following limitations.

1. **Secondary, unofficial source.** etrain.info states that its data is collected from various sources and has no affiliation with Indian Railways (Tripozo Private Limited, n.d.). Its accuracy cannot be checked independently.
2. **Delay definition.** The source gives one delay per station without saying whether it is the arrival or departure delay. It is treated as the arrival delay, and as the departure delay at the origin.
3. **Major stations only.** The running history covers reporting stations, not every halt, and the analysis uses up to 12 checkpoints per train. A total of 2,634 observations at stations no longer in the current timetable (route changes during the year) were dropped.
4. **Simulated real time.** The hold-out replays recorded delays. A live system would also face reporting latency and missing updates from NTES.
5. **One year, one fog season.** Only one full fog season (December 2025 to February 2026) is in the data, and it falls in the training period. The hold-out (September to December 2026) includes only early December fog, so accuracy in peak fog is less certain.
6. **Purposive sample.** The 53 trains are premier and long-distance services. Suburban, passenger and freight services are excluded, so the results cannot be generalized to all of Indian Railways. Non-daily trains contribute fewer runs (for example, 52 for train 12437).
7. **Shared shocks.** Fog and network disruptions affect many trains on the same day. The run-level tests and run-cluster bootstrap do not capture this day-level correlation, so the p-values are somewhat optimistic, although the effect sizes are large enough that the conclusions do not depend on them.
8. **Interval calibration.** The 80% ETA window covers 75.0% of outcomes.
9. **Live feed dependency.** Live positions in the web application depend on a third-party API key (RailRadar, n.d.). Without it, or when the free quota is exhausted, the application can show only a model-based estimate.

## 7.7 Future Work

Several extensions would strengthen the system.

- **Calibrated intervals.** Conformalized quantile regression (Romano et al., 2019) can adjust the quantile models so that the 80% window covers 80% of outcomes.
- **Explanations for each forecast.** SHAP values (Lundberg & Lee, 2017) would show passengers and staff why a particular forecast is high or low, beyond the global permutation importance.
- **More trains and years.** Repeated weekly collection, for which a script is already provided, would extend the history beyond the one-year window. Adding more trains and at least one more fog season would test whether the results generalize.
- **Weather data.** Visibility and temperature forecasts could help the model anticipate fog days instead of learning them only from recent runs.
- **Network-level propagation.** Modeling interactions between trains on shared sections, as in delay propagation research (Goverde, 2010), could address correlated shocks.
- **Official data partnerships.** Access to official data from CRIS would remove the dependence on secondary sources and allow a true real-time evaluation.

## 7.8 Learning Outcomes

The project gave the student practical experience across the full cycle of a data science study. The student learned to assess the legal and ethical status of web data sources, to write a polite and auditable data collector, and to clean and validate a large observational dataset. The modeling work taught the importance of a temporal hold-out, of preventing information leakage in historical features, and of honest benchmarks. The statistical work developed skills in non-parametric tests, cluster bootstrap intervals and the distinction between statistical and practical significance. Building RailPulse required learning TypeScript, Next.js, API design and deployment, and verifying that a model ported between languages gives identical results. Finally, writing this report developed the ability to present technical results clearly and to state limitations openly.
