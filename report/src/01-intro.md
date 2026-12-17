# Chapter 1: Introduction

## 1.1 Background

Indian Railways, owned and operated by the Government of India and organized into regional zones, is one of the largest railway systems in the world. Every day it runs thousands of passenger trains, from suburban services to long-distance trains that cross several states over two or more days. For millions of people, the train is the most affordable way to travel between cities.

For a passenger, the most important number on a journey is the arrival time. It decides when to leave for the station, whether a connecting train, bus or flight can be caught, and when someone should come for pick-up. Arrival times also matter beyond the individual passenger. Freight and parcel operations that share the same tracks and terminals are planned around passenger trains, and station managers need to know when platforms will be occupied and when staff for cleaning, catering and security will be needed.

The timetable gives a scheduled arrival time for every station, but the train does not always follow it. Long-distance trains in India often run late. Delays begin with events such as a late start, track maintenance, a signal failure, or a long halt at a busy junction. In the winter months, dense fog over the plains of north India forces trains to run slowly for long periods. Once a train is late, the delay can grow as the train loses its scheduled path and waits for other trains. It can also shrink, because timetables often include slack time near the destination. As a result, there is a gap between the timetable and what actually happens, and this gap is not constant along the route.

Indian Railways reports the current running status of trains through the National Train Enquiry System (NTES), developed by the Centre for Railway Information Systems (CRIS) (Centre for Railway Information Systems, n.d.). Third-party websites and applications also publish train status. Some, such as etrain.info, keep a public running history showing how late each train was at each major station on each day of the past year (Tripozo Private Limited, n.d.). These records make it possible to study delay patterns and build forecasting models without access to internal railway systems.

## 1.2 Problem Statement

This project responds to Smart India Hackathon (SIH) 2026 problem statement 26028 in the Railways theme. The problem statement asks for dynamic train ETA forecasting, that is, a system that predicts delays from historical running data. It states a null hypothesis directly: an ETA produced by machine learning (ML) is no better than the scheduled ETA when the two are compared by mean absolute error (MAE). It also states that the data should come from public train-status sites.

A passenger who wants to know when a train will reach a station usually has two kinds of information. The first is the static timetable, which assumes that the train runs on time. The second is a "current delay" figure, such as "running 45 minutes late", reported at the last station passed, which passengers and many applications then apply to every later station. Neither reflects how a delay actually behaves. Some trains steadily lose time on certain sections, while others recover time near the destination. A delay of 45 minutes at the start of a 2,000 km journey has a very different meaning from the same delay 50 km before the destination.

The problem addressed in this study is therefore the lack of an open, evidence-based method that uses the record of past runs, together with the current position and delay of a train, to forecast its arrival time at every station still ahead, and the lack of a formal test of whether such a forecast is actually better than the timetable.

## 1.3 Research Questions

The study is guided by the following research questions.

1. Can a machine-learning model trained on public running history forecast train arrival times more accurately than the scheduled timetable, as measured by mean absolute error?
2. Is the ML forecast also more accurate than simple dynamic rules that a passenger or an application could apply, namely carrying the current delay forward and using the train's historical average delay at the station?
3. Does the ML forecast offer an advantage even before the train departs, when no current delay is known beyond the start?
4. How does forecast accuracy change with the distance still to travel and with the share of the route already completed?
5. Which factors are associated with arrival delay, in particular train category, the winter fog season, and day of the week?
6. Does delay accumulate along the route as trains travel further from their origin?
7. Can the model be delivered as an open, interactive web application that combines the forecast with live running status?

## 1.4 Objectives

The objectives of the study are as follows.

1. To identify public train-status sources and collect one year of station-level running history and timetables for a purposive sample of long-distance trains, in an ethical way that respects each site's robots exclusion rules and terms of use.
2. To clean and organize the collected data into an analysis dataset, with documented rules for missing values, implausible delays and station matching.
3. To describe the punctuality of the sampled trains by category, month, day of week and individual train.
4. To build a dynamic forecasting model, based on gradient-boosted decision trees, that updates the forecast delay and ETA at every later station each time the train reports its delay.
5. To evaluate the model on a temporal hold-out period against three benchmarks: the scheduled ETA, the current delay carried forward, and the historical average delay.
6. To test the primary null hypothesis of SIH problem statement 26028 (that an ML ETA is no better than the scheduled ETA), together with secondary hypotheses on benchmarks, train category, fog season, day of week and delay accumulation, using appropriate statistical tests.
7. To provide an 80% prediction window around each ETA and to assess how well it is calibrated.
8. To deploy an interactive web application, RailPulse, that serves the forecasts, shows live running status when an official live-data source is available, and presents the research results in an accessible form.

## 1.5 Hypotheses of the Study

The study tests one primary hypothesis, taken directly from the problem statement, and seven secondary hypotheses. For each hypothesis, the null hypothesis (H0) and the alternative hypothesis (HA) are stated in Table 1.1. All tests use a significance level of alpha = 0.05. Hypotheses H1 to H1d compare forecasting methods on the hold-out runs, using one value per run (the run's MAE under each method). Hypotheses H2 to H4 use the arrival delay at the destination, one value per run. H5 uses the mean delay of each train at each of its reporting stations.

| ID | Null hypothesis (H0) | Alternative hypothesis (HA) | Test |
|---|---|---|---|
| H1 (primary) | The ML ETA is no better than the scheduled ETA (MAE) | The ML ETA has a lower MAE than the scheduled ETA | One-sided Wilcoxon signed-rank test on run-level MAE |
| H1b | The ML ETA is no better than carrying the current delay forward | The ML ETA has a lower MAE than the carried-forward delay | One-sided Wilcoxon signed-rank test on run-level MAE |
| H1c | The ML ETA is no better than the train's historical average delay | The ML ETA has a lower MAE than the historical average delay | One-sided Wilcoxon signed-rank test on run-level MAE |
| H1d | At departure, the ML ETA is no better than the scheduled ETA | At departure, the ML ETA has a lower MAE than the scheduled ETA | One-sided Wilcoxon signed-rank test, forecasts made at the origin only |
| H2 | Arrival delay does not differ between train categories | Arrival delay differs for at least one train category | Kruskal-Wallis H test |
| H3 | Fog-season (December to February) arrival delays are not higher than in other months | Fog-season arrival delays are higher than in other months | One-sided Mann-Whitney U test on train-relative delay |
| H4 | Arrival delay does not differ by day of week | Arrival delay differs for at least one day of week | Kruskal-Wallis H test on train-relative delay |
| H5 | There is no monotonic association between the share of route traveled and mean delay | There is a monotonic association between the share of route traveled and mean delay | Spearman rank correlation |

: Table 1.1: Hypotheses of the study

*Note.* H1 is the null hypothesis stated in SIH 2026 problem statement 26028. Train-relative delay is a run's delay minus the train's median delay at that station.

## 1.6 Scope and Delimitations

The scope of the study is set by the following delimitations.

- **Trains.** The study covers 53 long-distance passenger trains: 10 Rajdhani, 7 Shatabdi, 7 Vande Bharat, 4 Duronto, and 25 Superfast, Mail and Express trains. They belong to 12 railway zones. One direction of each service is included. Suburban trains, ordinary passenger trains and freight trains are excluded.
- **Period.** The data cover all runs that started between 11 December 2025 and 10 December 2026, which is the one-year window offered by the source on the collection date of 17 December 2026.
- **Stations.** The running history reports delays at major reporting stations, not at every halt. Forecasts are made and scored at up to 12 evenly spaced reporting stations per train, always including the origin and the destination.
- **Data source.** Only public web pages are used. The historical data come from the etrain.info running-history pages, which are not an official Indian Railways source. No data were obtained from internal railway systems.
- **Forecast target.** The study forecasts the delay, and therefore the ETA, at later reporting stations of the same run. Cancellations, diversions, platforms and train interactions are not modeled.
- **Evaluation.** Real-time use is simulated by replaying recorded delays from a 90-day hold-out period. Reporting latency and missing updates in a live feed are outside the scope of the evaluation.
- **Deployment.** The RailPulse web application is a research prototype. Live running status is shown only when the official RailRadar developer API is configured; otherwise the application shows a clearly labeled estimated position based on the timetable and the model's predicted delays (RailRadar, n.d.).

## 1.7 Significance of the Study

The study is significant for several groups.

For **passengers**, it shows whether a forecast that adapts to the train's current delay and past behavior gives more useful arrival times than the timetable or a single "running late" figure. A better ETA reduces waiting and helps travelers judge whether a connection is safe.

For **railway operators and station managers**, the study provides a transparent, reproducible estimate of how delay builds up or recovers along each route. This can support platform planning, staff scheduling and the review of timetable slack on sections where trains lose time on almost every run.

For **application developers**, the study demonstrates a complete, open pipeline, from ethical data collection to a deployed web application with an API, in which the gradient-boosted tree model is ported to TypeScript and served without a separate Python server.

For **researchers and students**, the study adds evidence from the Indian network, which is less often studied than European and Chinese networks. It uses only public data, tests its central claim formally on a temporal hold-out set, and documents its code and rules so that the work can be repeated.

For the **Smart India Hackathon**, it gives a direct answer to the null hypothesis of problem statement 26028.

## 1.8 Organization of the Report

The report is organized into seven chapters, followed by references and appendices.

- **Chapter 1: Introduction** presents the background, problem, research questions, objectives, hypotheses and scope.
- **Chapter 2: Literature Review** reviews research on delay propagation, data-driven delay prediction, gradient boosting, prediction intervals, forecast evaluation and train information systems in India, and identifies the research gap.
- **Chapter 3: Research Methodology** describes the research design, sampling, data collection and preparation, forecasting and validation design, and statistical techniques.
- **Chapter 4: System Design** describes the architecture of RailPulse, from data collection and the Python pipeline to the web application and live-status integration.
- **Chapter 5: Implementation and Testing** explains how the pipeline and the web application were built and tested.
- **Chapter 6: Data Analysis and Results** presents punctuality patterns, forecast accuracy and the hypothesis tests.
- **Chapter 7: Conclusions, Recommendations and Implications** summarizes the findings, discusses limitations and gives recommendations.

The **References** list all works cited in the report in APA style. The **Appendices** contain supporting material for the main chapters.
