# Chapter 1: Introduction

## 1.1 Background and Problem Statement

Indian Railways runs thousands of passenger trains every day, including long-distance services that take two or more days. For a passenger, the arrival time decides when to leave for the station, whether a connection can be made and when someone should come for pick-up. Long-distance trains, however, often run late. Delays begin with late starts, maintenance blocks, signal failures or long halts, and in winter dense fog slows trains across north India. A delay may then grow on congested sections or shrink where the timetable holds slack, so the gap between schedule and reality changes along the route.

Official running status is published through the National Train Enquiry System (NTES) (Centre for Railway Information Systems, n.d.), and the public etrain.info site keeps a running history of each train's delay at major stations over the past year (Tripozo Private Limited, n.d.).

The project answers Smart India Hackathon (SIH) 2026 problem statement 26028 (Railways), which asks for dynamic train ETA forecasting from historical running data and states the null hypothesis that a machine-learning (ML) ETA is no better than the scheduled ETA by mean absolute error (MAE). Passengers today rely on the timetable or on a "running late by" figure applied unchanged to every later station, and neither reflects how delay behaves. The problem is the lack of an open method that combines past runs with a train's current delay to forecast arrival at every station ahead, and of a formal test of whether it beats the timetable.

## 1.2 Research Questions and Objectives

The study asks whether an ML model trained on public running history forecasts arrival more accurately than the timetable and than simple dynamic rules, whether it helps before departure, how accuracy varies with distance to go, which factors are associated with delay, and whether the model can be delivered as an open web application. The objectives are to collect a year of running history ethically, build a gradient-boosted forecasting model with an 80% ETA window, evaluate it against three benchmarks on a temporal hold-out, test the hypotheses in Table 1.1, and deploy the RailPulse web application.

## 1.3 Hypotheses of the Study

Table 1.1 lists the primary hypothesis, taken from the problem statement, and the secondary hypotheses. All tests use alpha = 0.05.

| ID | Null hypothesis (H0) | Test |
|---|---|---|
| H1 (primary) | The ML ETA is no better than the scheduled ETA (MAE) | Wilcoxon signed-rank, one-sided, run-level MAE |
| H1b | The ML ETA is no better than carrying the current delay forward | Wilcoxon signed-rank, one-sided |
| H1c | The ML ETA is no better than the historical average delay | Wilcoxon signed-rank, one-sided |
| H1d | At departure, the ML ETA is no better than the scheduled ETA | Wilcoxon signed-rank, one-sided |
| H2 | Arrival delay does not differ between train categories | Kruskal-Wallis H |
| H3 | Fog-season (December to February) delays are not higher than in other months | Mann-Whitney U, one-sided |
| H4 | Arrival delay does not differ by day of week | Kruskal-Wallis H |
| H5 | No monotonic association between share of route traveled and mean delay | Spearman rank correlation |

: Table 1.1: Hypotheses of the study

*Note.* Each alternative hypothesis states that the ML ETA has a lower MAE (H1 to H1d), that a difference or higher delay exists (H2 to H4), or that a monotonic association exists (H5).

## 1.4 Scope and Significance

The study covers 53 long-distance trains (10 Rajdhani, 7 Shatabdi, 7 Vande Bharat, 4 Duronto and 25 Superfast/Mail/Express) from 12 railway zones, for runs that started between 11 December 2025 and 10 December 2026. Only public web pages are used, delays are known only at major reporting stations, and real-time use is simulated on a 90-day hold-out. Suburban, passenger and freight trains are excluded. The study offers passengers more reliable arrival times, gives operators a reproducible view of where trains lose time, and adds evidence from the Indian network, which is less studied than European and Chinese networks.
