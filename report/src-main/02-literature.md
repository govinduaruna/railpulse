# Chapter 2: Literature Review

## 2.1 Delay Propagation and Data-Driven Prediction

A delay is the difference between the actual and scheduled time of an event. Primary delays come from incidents, while secondary delays spread when a late train holds up others on shared track. Goverde (2010) modeled the timetable as a network of linked events and showed that buffer times and running-time supplements largely decide whether a delay grows or is absorbed. Kecman and Goverde (2015) predicted running and dwell times from historical track-occupation data and found that such models beat fixed timetable values. Corman and Kecman (2018) used Bayesian networks to produce delay distributions that are updated as new observations arrive. Delay is therefore dynamic and depends on the current delay, the remaining route and the timetable slack.

Oneto et al. (2018) built big data models for the Italian network that forecast the delay at every later station from a train's current state and history, a design close to the present one. In their review, Spanninger, Trivella, Büchel, and Corman (2023) noted that studies differ in data, horizons and error measures, so reported accuracy is hard to compare. Most studies rely on proprietary operator data from European or Chinese networks.

## 2.2 Gradient Boosting, Intervals and Evaluation

Gradient boosting adds small regression trees one at a time, each fitted to the errors of the current model (Friedman, 2001). With absolute-error loss it estimates the conditional median, which minimizes the MAE and resists the long right tail of delays. Histogram-based implementations such as LightGBM (Ke et al., 2017) made boosting fast on large tabular data. Quantile regression (Koenker & Bassett, 1978) lets the same model family estimate the 10th and 90th percentiles and so form an 80% interval.

Hyndman and Koehler (2006) recommend the MAE when all errors share one unit and warn that percentage errors fail when actual values are near zero, as they often are for on-time trains. Because forecasts within a run are correlated, comparisons should be paired and confidence intervals should resample whole clusters (Cameron, Gelbach, & Miller, 2008; Efron & Tibshirani, 1993).

## 2.3 Research Gap

Few studies use openly available data, few address the Indian network with its scale and winter fog, and few test a forecast formally against the timetable that passengers actually receive. Research models also rarely reach passengers as open tools. This study uses only public running history, compares a boosted-tree forecast with the timetable and two dynamic benchmarks on a temporal hold-out with run-level tests, and deploys the model in an open web application. Data collection follows the Robots Exclusion Protocol (Koster, Illyes, Zeller, & Sassman, 2022) and each site's terms of use.
