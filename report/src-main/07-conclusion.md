# Chapter 7: Conclusions, Recommendations and Implications

## 7.1 Summary and Conclusions

Using one year of public running history for 53 long-distance trains, the study built an ML ETA model and tested it on a 90-day hold-out. The ML ETA had an MAE of 26.08 minutes, against 56.72 for the scheduled ETA, 35.72 for carry-forward and 41.95 for the historical average, a skill of 54.0% over the timetable. The primary null hypothesis of SIH problem statement 26028 is therefore rejected, as are the hypotheses of no gain over the dynamic benchmarks and at departure. Train category, fog season and route position are associated with delay, while day of week has no practical effect. The model runs in RailPulse, whose TypeScript version reproduces the Python predictions exactly.

## 7.2 Recommendations and Implications

Passengers should not plan around the timetable, or the timetable plus the current delay, because the timetable was optimistic by almost an hour on average. Travel applications should show a forecast ETA with a range and state whether a position is live or estimated. Indian Railways should publish historical running data as open data, and NTES (Centre for Railway Information Systems, n.d.) could show an ML ETA with an uncertainty range beside the current delay. The Bilaspur–Howrah section needs operational review, since two daily trains were late on every run. Researchers should report temporal hold-outs, explicit benchmarks and effect sizes, since differing evaluations make published results hard to compare (Spanninger et al., 2023).

For theory, the study extends evidence from European networks to Indian Railways and shows that the delay a train usually gains between stations matters more than calendar variables. For practice, it shows that a useful ETA service can be built from public data and open-source tools at no infrastructure cost.

## 7.3 Limitations and Future Work

The source is secondary and unofficial and does not state whether a delay is an arrival or departure delay. Only major stations are covered, real time is simulated, and the one full fog season falls in the training period. The purposive sample limits generalization, shared daily shocks make p-values somewhat optimistic, the 80% window covers 75.0% of outcomes, and live positions depend on a RailRadar API key. Future work should calibrate intervals with conformalized quantile regression (Romano, Patterson, & Candès, 2019), add weather data, model network-level propagation, extend collection to more trains and years, and seek official data from CRIS.
