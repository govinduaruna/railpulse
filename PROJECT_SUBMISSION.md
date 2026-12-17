# Project Submission Content: RailPulse

Longer versions of the portal answers, plus viva preparation. The short field-by-field form is in [report/SUBMISSION_FORM.md](report/SUBMISSION_FORM.md). Edit the wording so it reflects your own understanding and your university's rules, including any rule about disclosing AI tool use.

- **Live project:** https://railpulse-kappa.vercel.app
- **Source code:** https://github.com/govinduaruna/railpulse

---

## Project Title

Dynamic Train ETA Forecasting Using Machine Learning on Indian Railways Running Data

## Abstract

Indian Railways passengers usually see either the published timetable or a "running late by" figure that assumes the current delay will stay the same until the destination. Neither reflects how long-distance trains behave: delays build up on congested sections, shrink where the timetable contains recovery time, and rise sharply in the winter fog season. This project asks whether a machine-learning estimated time of arrival (ETA) is more accurate than the scheduled ETA.

One year of public running history (11 December 2025 to 10 December 2026) was collected for 53 long-distance trains from five categories and 12 railway zones, giving 395,531 station-level delay observations from 16,735 runs. A gradient-boosted model forecasts, whenever a train reports its delay at a station, its delay at every later station, using the current delay, momentum, route position, timing and the train's historical and recent behavior. Two quantile models give an 80% ETA window.

On the last 90 days of runs, which the model never saw, the ML ETA had a mean absolute error of 26.1 minutes against 56.7 minutes for the timetable (54% lower), and it also beat carrying the current delay forward (35.7 minutes) and the historical average (41.9 minutes). Wilcoxon signed-rank tests on run-level errors rejected the null hypothesis that an ML ETA is no better than the scheduled ETA (p < 0.001). The model was ported exactly to TypeScript and deployed as RailPulse, a Next.js web application on Vercel with live status, a what-if simulator, journey replay and a research dashboard.

## Why this topic has been chosen

Train delays affect millions of passengers every day, and a wrong arrival time leads to missed connections, wasted waiting and poor planning. Public train-status sites publish detailed running histories, but this data is rarely used to forecast arrivals. The topic combines skills from the BCA program (programming, databases, statistics, web development) with a real problem stated in Smart India Hackathon 2026 (problem 26028), and its main claim can be tested with a clear null hypothesis.

## Project Objectives

1. Collect one year of running history for a representative set of long-distance trains from public sources, respecting robots.txt and terms of use.
2. Clean and tabulate the data into a station-level dataset suitable for analysis.
3. Build a machine-learning model that forecasts the delay, and so the ETA, at every station ahead whenever a delay is reported.
4. Test whether the ML ETA is more accurate than the scheduled ETA and two simpler dynamic benchmarks, using proper statistical tests.
5. Describe punctuality patterns by train category, season, day of week and position along the route.
6. Deploy the model in an interactive, publicly accessible web application with live or estimated status.
7. Document the work and its limitations honestly.

## Scope of the Project

**In scope:** 53 long-distance passenger trains (Rajdhani, Shatabdi, Vande Bharat, Duronto, Superfast/Mail/Express), one year of runs, delays at major reporting stations, an ML model with prediction intervals, hypothesis testing, a web application with live status through the official RailRadar API when a key is configured.

**Out of scope:** suburban, passenger and freight trains; every intermediate halt; real-time signaling or crew data; scraping sites that forbid automated access; official endorsement by Indian Railways.

## Contribution of this Project

- Evidence, from public data alone, that an ML ETA halves the timetable's error, tested with run-level Wilcoxon tests and cluster-bootstrap confidence intervals.
- A transparent comparison with strong simple benchmarks (carry-forward, historical average), not only with the timetable.
- An exact TypeScript port of the model, so research results and the deployed app give identical predictions.
- An interactive application that makes the results usable: live tracker, what-if simulator, journey replay, research dashboard.
- A documented, ethical data-collection approach for Indian railway data.

## Organization

**[FILL IN: "Self-initiated academic project", or your organization if the project was sponsored]**

## Methodology

1. **Research design:** causal-comparative and predictive, quantitative, with a temporal hold-out experiment.
2. **Sampling:** non-probability purposive sampling of 53 trains stratified by category; census of all their runs in one year.
3. **Data collection:** automated, rate-limited download of public etrain.info timetable and running-history pages; raw pages archived.
4. **Data preparation:** missing and implausible values removed, stations matched to the timetable, variables derived (distance, scheduled time, season, on-time flag, train-relative delay).
5. **Data analysis:** gradient-boosted regression with quantile intervals; comparison with three benchmarks; Wilcoxon, Kruskal-Wallis, Mann-Whitney U and Spearman tests at α = 0.05; permutation feature importance.
6. **Deployment:** model export to JSON, TypeScript port verified for parity, Next.js application on Vercel.

---

## Viva preparation

The viva has five descriptive questions about your own project. Prepare short answers in your own words to questions like these.

1. **What is the null hypothesis, and how did you test it?** H0: an ML ETA is no better than the scheduled ETA. Each test run's mean absolute error under both methods was compared with a one-sided Wilcoxon signed-rank test (one value per run, because forecasts within a run are correlated). n = 4,149 runs, p < 0.001, so H0 is rejected; MAE 26.1 vs 56.7 minutes.
2. **Why a temporal hold-out instead of a random split?** A random split would let the model see later runs of the same train and season, leaking the future. Training on runs before 12 September 2026 and testing on the last 90 days imitates real use.
3. **Why gradient boosting, and why absolute-error loss?** The data is tabular with mixed, interacting features; boosted trees handle this well, accept missing values and categorical features, and train quickly. Absolute-error loss predicts the median and directly minimizes MAE, the measure named in the problem; it is also robust to very long delays.
4. **How did you collect data ethically?** Only sources whose robots.txt and terms allow it (etrain.info history pages); 2-second pauses; academic User-Agent; no CAPTCHA solving. Live status comes from the official RailRadar API, because the live pages of other sites are CAPTCHA-protected or forbid robots.
5. **What are the main limitations?** Unofficial third-party data; delays only at major stations; one fog season, in the training period; purposive sample of premier trains; the 80% interval covers 75% of outcomes; live positions need an API key.
6. **What did the feature importance show?** The train's recent and historical change in delay between the two stations, and the current delay, matter most; calendar features add little once recent behavior is known.
7. **How does the web app produce the same predictions as Python?** The trees are exported to JSON and evaluated by a TypeScript port; a parity script checks 300 random cases and 5 full forecasts with zero difference.

---

## Name and designation of project guide

Pushpak Gadge, Remote Desktop Engineer, HCL Technologies

## Qualification and Years of Experience

B.Tech in Information Technology, Periyar Maniammai University (2010–2014); 9 years of experience in global technical support, enterprise IT support, remote desktop support and IT infrastructure, as stated in the guide's résumé. The guidelines ask for a postgraduate guide with at least 10 years of experience; confirm acceptability with the university.
