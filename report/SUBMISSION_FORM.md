# RailPulse: Amity Online project submission form

Copy the text under each heading into the matching portal field.

- **Live project:** https://railpulse-kappa.vercel.app
- **Source code:** https://github.com/govinduaruna/railpulse

## Project Title

Dynamic Train ETA Forecasting Using Machine Learning on Indian Railways Running Data

## Project Area (Specialization/Stream)

Data Analytics and Machine Learning / Web Application Development

If the portal expects the official name of your BCA specialization rather than a project area, enter the name shown in your enrollment record.

## Abstract

RailPulse forecasts when Indian Railways trains will arrive. One year of public running history for 53 long-distance trains (16,735 runs, 395,531 station observations) was used to train a gradient-boosted model that re-forecasts the delay at every station ahead whenever a train reports its current delay. On 90 days of unseen runs, its ETA error was 26.1 minutes against 56.7 minutes for the timetable, a 54% reduction, and the null hypothesis that an ML ETA is no better than the scheduled ETA was rejected (p < 0.001). The model runs in a Next.js web application on Vercel with live status, a what-if delay simulator, journey replay and a research dashboard.

## Why this topic has been chosen

Passengers usually see either the timetable or a "running late by" figure that assumes the delay will not change, although delays grow on congested sections and shrink where the timetable has slack. I chose this topic to test whether historical running data can give more reliable arrival times, and to apply data collection, machine learning, statistics and web development to a problem that affects millions of travelers.

## Project Objective

Collect one year of public running data ethically, build a machine-learning ETA model, test statistically whether it beats the scheduled ETA (mean absolute error comparison), and deliver the forecasts in an interactive, publicly deployed web application.

## Scope of the Project

The study covers 53 long-distance passenger trains in five categories (Rajdhani, Shatabdi, Vande Bharat, Duronto, Superfast/Mail/Express) across 12 railway zones, with runs from 11 December 2025 to 10 December 2026. It forecasts delays at major reporting stations, not at every halt. Suburban and freight trains are excluded. Live positions come from the official RailRadar API when a key is configured; otherwise the application shows a clearly labeled model estimate.

## Contribution of this Project

The project shows that public historical data alone is enough to halve the error of the timetable ETA, and it tests this with run-level hypothesis tests and cluster-bootstrap confidence intervals. It also provides an open, interactive tool: a live tracker with ML ETAs and 80% ranges, a what-if simulator, and a replay of real journeys that shows how the forecast improves as the train moves.

## Organization

Self-initiated academic project

Use the official organization name instead if the project was formally sponsored or supervised by an organization. HCL Technologies is the guide's employer, not the project sponsor.

## Methodology

Causal-comparative, quantitative design with non-probability purposive sampling of 53 trains. Data was collected from public etrain.info running-history pages (permitted by robots.txt, rate-limited), cleaned and tabulated into a station-level panel. A gradient-boosted regression model with quantile intervals was trained on runs before 12 September 2026 and compared with three benchmarks on the last 90 days. Hypotheses were tested with Wilcoxon signed-rank, Kruskal-Wallis, Mann-Whitney U and Spearman tests at α = 0.05.

## Chapters

Select **Add +** once per row.

| S.No. | Chapter | Description |
|---|---|---|
| 1 | Introduction | Background, problem statement, research questions, objectives, hypotheses and scope. |
| 2 | Literature Review | Train delay propagation, data-driven delay prediction, gradient boosting, forecast evaluation. |
| 3 | Research Methodology | Research design, sampling, ethical data collection, data preparation and statistical tests. |
| 4 | System Design | Architecture, data and model design, live-status design, API and interface design. |
| 5 | Implementation and Testing | Python pipeline, TypeScript model port, web application, test cases and results. |
| 6 | Data Analysis and Results | Punctuality profile, forecast accuracy, hypothesis tests and discussion. |
| 7 | Conclusions, Recommendations and Implications | Findings, recommendations, implications for theory and practice, limitations, future work. |

## References

1. Friedman, J. H. (2001). Greedy function approximation: A gradient boosting machine. *The Annals of Statistics, 29*(5), 1189–1232.
2. Pedregosa, F., et al. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research, 12*, 2825–2830.
3. Kecman, P., & Goverde, R. M. P. (2015). Predictive modelling of running and dwell times in railway traffic. *Public Transport, 7*(3), 295–319.
4. Oneto, L., et al. (2018). Train delay prediction systems: A big data analytics perspective. *Big Data Research, 11*, 54–64.
5. Spanninger, T., Trivella, A., Büchel, B., & Corman, F. (2023). A review of train delay prediction approaches. *Journal of Rail Transport Planning & Management, 22*, 100312.
6. Hyndman, R. J., & Koehler, A. B. (2006). Another look at measures of forecast accuracy. *International Journal of Forecasting, 22*(4), 679–688.
7. Wilcoxon, F. (1945). Individual comparisons by ranking methods. *Biometrics Bulletin, 1*(6), 80–83.
8. Tripozo Private Limited. (n.d.). *etrain.info: Train running history*. https://etrain.info/train-history

## Name and designation of project guide

Pushpak Gadge, Remote Desktop Engineer, HCL Technologies

## Qualification and Years and Experience

B.Tech in Information Technology, Periyar Maniammai University (2010–2014). 9 years of experience in global technical support, enterprise IT support, remote desktop support, and IT infrastructure, as stated in the guide's résumé.

Note: the university guidelines ask for a postgraduate guide with at least 10 years of experience. Confirm with the university that this guide is acceptable before submitting.

## Upload checklist

The portal accepts `.pdf` and `.doc` only, with a maximum of **4 MB per file**; the guidelines also ask for the project document to be under 2 MB. Do not select the `.docx` copy.

| Portal field | File to use |
|---|---|
| Extended Abstract | [RailPulse_Extended_Abstract.pdf](output/RailPulse_Extended_Abstract.pdf) |
| Guide Resume Upload | `Pushpak Resume.pdf` (the supplied original) |
| Project Report | [RailPulse_Project_Report.pdf](output/RailPulse_Project_Report.pdf), the condensed report under the 35,000-character limit |
| Plagiarism Report | Upload the checker's actual result report (with its score and matching-source details). The formatted project report is not a substitute for it. |

The full-length report (about 23,500 words, within the 15,000–30,000 word guideline) is [RailPulse_Project_Report_Full.pdf](output/RailPulse_Project_Report_Full.pdf), with `.doc` and `.docx` copies. Use it if the portal or your evaluator asks for the complete report.

Enrollment number for the report: **A9922524001547(el)**.

Before uploading, sign the certificate (guide) and declaration (student), or confirm whether your university accepts unsigned copies. The dates printed in the report are **17 December 2026**; they are not the portal's submission date.

Use **Save as Draft** while anything is missing, and **Save & Continue to Viva** only after reviewing the entries and uploading all required files.
