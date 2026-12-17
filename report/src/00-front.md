::: {custom-style="Cover Text"}
A PROJECT REPORT
:::

::: {custom-style="Cover Text"}
on
:::

::: {custom-style="Cover Title"}
RAILPULSE
:::

::: {custom-style="Cover Subtitle"}
{{TITLE}}
:::

::: {custom-style="Cover Text"}
Submitted in partial fulfillment of the requirements for the award of the degree of
:::

::: {custom-style="Cover Bold"}
{{PROGRAM}}
:::

::: {custom-style="Cover Text"}
Submitted by
:::

::: {custom-style="Cover Bold"}
{{STUDENT}}
:::

::: {custom-style="Cover Text"}
Enrollment Number: {{ENROLLMENT}}
:::

::: {custom-style="Cover Text"}
Under the guidance of
:::

::: {custom-style="Cover Bold"}
{{GUIDE}}, {{ORG}}
:::

::: {custom-style="Cover Text"}
{{UNIVERSITY}}
:::

::: {custom-style="Cover Text"}
{{MONTH_YEAR}}
:::

# Certificate

This is to certify that the project report entitled **"{{TITLE}}"**, submitted by **{{STUDENT}}** (Enrollment Number: {{ENROLLMENT}}) to **{{UNIVERSITY}}** in partial fulfillment of the requirements for the award of the degree of **{{PROGRAM}}**, is a record of bona fide project work carried out under my guidance and supervision.

To the best of my knowledge, the work reported here has not been submitted, either in part or in full, to any other university or institution for the award of any degree or diploma.

&nbsp;

&nbsp;

Signature of the guide:

Name and designation: {{GUIDE}}

Organization: {{ORG}}

Date: {{DATE}}

# Declaration

I, **{{STUDENT}}**, hereby declare that the project report entitled **"{{TITLE}}"** is the record of the project work that I carried out for the degree of **{{PROGRAM}}** at **{{UNIVERSITY}}**.

The data collection, analysis, forecasting model and web application were designed, built, tested and deployed as described in this report. Ideas, facts and figures taken from other sources have been acknowledged in the list of references. Software development and writing tools, including AI-assisted tools, were used during this project, and this use is disclosed here in line with academic integrity guidelines.

This report has not been submitted to any other university or institution for the award of any degree or diploma.

&nbsp;

&nbsp;

Signature of the student:

Name: {{STUDENT}}

Enrollment Number: {{ENROLLMENT}}

Date: {{DATE}}

# Acknowledgement

I would like to thank my project guide, {{GUIDE}} of {{ORG}}, for his direction, patience and constructive feedback throughout this project, from shaping the research question to reviewing the final report. His advice to test every claim against the data, and to be honest about what the data cannot show, influenced the whole study.

I am grateful to the faculty and staff of {{UNIVERSITY}} for the learning resources and the academic framework that made this project possible. I also thank the maintainers of the open-source tools used in this work, including Python, pandas, NumPy, SciPy, scikit-learn, matplotlib, Next.js, React and Apache ECharts, and the operators of the public train-information services whose published data made an independent study of Indian Railways punctuality possible.

Finally, I thank my family and friends for their encouragement and patience during the many hours of data collection, analysis and development.

{{STUDENT}}

# Abstract

Indian Railways passengers usually learn when a train will arrive from the published timetable or from a "running late by" figure that assumes the current delay will stay the same until the destination. Neither reflects how long-distance trains actually behave: delays grow on congested sections, shrink where the timetable contains recovery time, and follow seasonal patterns such as winter fog. This study, prepared for Smart India Hackathon problem statement 26028, asks whether a machine-learning estimated time of arrival (ETA), learned from historical running data, predicts arrival times more accurately than the scheduled ETA.

The study follows a causal-comparative, quantitative design. One year of running history (11 December 2025 to 10 December 2026) was collected for a purposive sample of 53 long-distance trains drawn from five service categories and 12 railway zones, from public etrain.info pages whose robots.txt permits automated access and whose terms allow non-commercial use. After cleaning, the data contained 395,531 station-level delay observations from 16,735 runs. A forecast was defined as the prediction, made when a train reports its delay at one station, of its delay at every later station of the same run. A gradient-boosted decision-tree model used the current delay, recent momentum, route position, timing, and the train's historical and recent delay behavior. Two quantile models produced an 80% ETA window. The model was trained on runs before 12 September 2026 and evaluated on the 4,149 runs of the final 90 days, which it had never seen.

On this hold-out sample the ML ETA had a mean absolute error (MAE) of 26.1 minutes, against 56.7 minutes for the scheduled ETA, a reduction of 54.0% (95% cluster-bootstrap confidence interval 52.2% to 55.8%). It also outperformed carrying the current delay forward (35.7 minutes) and the train's historical average delay (41.9 minutes). One-sided Wilcoxon signed-rank tests on run-level errors rejected all four null hypotheses of no improvement (p < 0.001). Secondary tests showed that punctuality differs strongly between train categories, that fog-season delays are about twice as long as in other months, that day of week has a statistically significant but negligible effect, and that delay accumulates along the route.

The model was exported to JSON, reproduced exactly in TypeScript, and deployed as RailPulse, an interactive web application on Vercel with a live tracker, a what-if delay simulator, a journey replay and a research dashboard. The findings show that public historical running data is sufficient to build ETAs that are substantially more reliable than the timetable, and that such forecasts can be delivered at no infrastructure cost.

**Keywords:** train delay prediction, estimated time of arrival, gradient boosting, quantile regression, hypothesis testing, Indian Railways, web application, Next.js.
