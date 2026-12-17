# References

Breiman, L. (2001). Random forests. *Machine Learning, 45*(1), 5–32.

Cameron, A. C., Gelbach, J. B., & Miller, D. L. (2008). Bootstrap-based improvements for inference with clustered errors. *The Review of Economics and Statistics, 90*(3), 414–427.

Centre for Railway Information Systems. (n.d.). *National Train Enquiry System (NTES)*. Retrieved December 17, 2026, from https://enquiry.indianrail.gov.in/ntes/

Chen, T., & Guestrin, C. (2016). XGBoost: A scalable tree boosting system. In *Proceedings of the 22nd ACM SIGKDD International Conference on Knowledge Discovery and Data Mining* (pp. 785–794). ACM.

Corman, F., & Kecman, P. (2018). Stochastic prediction of train delays in real-time using Bayesian networks. *Transportation Research Part C: Emerging Technologies, 95*, 599–615.

Diebold, F. X., & Mariano, R. S. (1995). Comparing predictive accuracy. *Journal of Business & Economic Statistics, 13*(3), 253–263.

Efron, B., & Tibshirani, R. J. (1993). *An introduction to the bootstrap*. New York, NY: Chapman & Hall.

Friedman, J. H. (2001). Greedy function approximation: A gradient boosting machine. *The Annals of Statistics, 29*(5), 1189–1232.

Ghofrani, F., He, Q., Goverde, R. M. P., & Liu, X. (2018). Recent applications of big data analytics in railway transportation systems: A survey. *Transportation Research Part C: Emerging Technologies, 90*, 226–246.

Goverde, R. M. P. (2010). A delay propagation algorithm for large-scale railway traffic networks. *Transportation Research Part C: Emerging Technologies, 18*(3), 269–287.

Harris, C. R., Millman, K. J., van der Walt, S. J., Gommers, R., Virtanen, P., Cournapeau, D., ... Oliphant, T. E. (2020). Array programming with NumPy. *Nature, 585*(7825), 357–362.

Hastie, T., Tibshirani, R., & Friedman, J. (2009). *The elements of statistical learning: Data mining, inference, and prediction* (2nd ed.). New York, NY: Springer.

Huang, P., Wen, C., Fu, L., Peng, Q., & Tang, Y. (2020). A deep learning approach for multi-attribute data: A study of train delay prediction in railway systems. *Information Sciences, 516*, 234–253.

Hyndman, R. J., & Koehler, A. B. (2006). Another look at measures of forecast accuracy. *International Journal of Forecasting, 22*(4), 679–688.

Ke, G., Meng, Q., Finley, T., Wang, T., Chen, W., Ma, W., ... Liu, T.-Y. (2017). LightGBM: A highly efficient gradient boosting decision tree. In *Advances in Neural Information Processing Systems 30* (pp. 3146–3154).

Kecman, P., & Goverde, R. M. P. (2015). Predictive modelling of running and dwell times in railway traffic. *Public Transport, 7*(3), 295–319.

Koenker, R., & Bassett, G. (1978). Regression quantiles. *Econometrica, 46*(1), 33–50.

Koster, M., Illyes, G., Zeller, H., & Sassman, L. (2022). *Robots exclusion protocol* (RFC 9309). Internet Engineering Task Force. https://www.rfc-editor.org/rfc/rfc9309

Kruskal, W. H., & Wallis, W. A. (1952). Use of ranks in one-criterion variance analysis. *Journal of the American Statistical Association, 47*(260), 583–621.

Li, D., Mei, H., Shen, Y., Su, S., Zhang, W., Wang, J., ... Chen, W. (2018). ECharts: A declarative framework for rapid construction of web-based visualization. *Visual Informatics, 2*(2), 136–146.

Lundberg, S. M., & Lee, S.-I. (2017). A unified approach to interpreting model predictions. In *Advances in Neural Information Processing Systems 30* (pp. 4765–4774).

Mann, H. B., & Whitney, D. R. (1947). On a test of whether one of two random variables is stochastically larger than the other. *The Annals of Mathematical Statistics, 18*(1), 50–60.

Marković, N., Milinković, S., Tikhonov, K. S., & Schonfeld, P. (2015). Analyzing passenger train arrivals with support vector regression. *Transportation Research Part C: Emerging Technologies, 56*, 251–262.

McKinney, W. (2010). Data structures for statistical computing in Python. In *Proceedings of the 9th Python in Science Conference* (pp. 56–61).

Oneto, L., Fumeo, E., Clerico, G., Canepa, R., Papa, F., Dambra, C., ... Anguita, D. (2018). Train delay prediction systems: A big data analytics perspective. *Big Data Research, 11*, 54–64.

Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., ... Duchesnay, É. (2011). Scikit-learn: Machine learning in Python. *Journal of Machine Learning Research, 12*, 2825–2830.

RailRadar. (n.d.). *RailRadar API documentation: Live train running status*. Retrieved December 17, 2026, from https://railradar.in/docs/live-train-status

Romano, Y., Patterson, E., & Candès, E. (2019). Conformalized quantile regression. In *Advances in Neural Information Processing Systems 32* (pp. 3543–3553).

Spanninger, T., Trivella, A., Büchel, B., & Corman, F. (2023). A review of train delay prediction approaches. *Journal of Rail Transport Planning & Management, 22*, 100312.

Spearman, C. (1904). The proof and measurement of association between two things. *The American Journal of Psychology, 15*(1), 72–101.

Tripozo Private Limited. (n.d.). *etrain.info: Train running history*. Retrieved December 17, 2026, from https://etrain.info/train-history

Vercel. (n.d.). *Next.js documentation*. Retrieved December 17, 2026, from https://nextjs.org/docs

Virtanen, P., Gommers, R., Oliphant, T. E., Haberland, M., Reddy, T., Cournapeau, D., ... van Mulbregt, P. (2020). SciPy 1.0: Fundamental algorithms for scientific computing in Python. *Nature Methods, 17*(3), 261–272.

Wilcoxon, F. (1945). Individual comparisons by ranking methods. *Biometrics Bulletin, 1*(6), 80–83.

Yaghini, M., Khoshraftar, M. M., & Seyedabadi, M. (2013). Railway passenger train delay prediction via neural network model. *Journal of Advanced Transportation, 47*(3), 355–368.

# Appendix A: Train Sample

Table A.1 lists the 53 trains in the sample in order of train number. The distance is the length of the route in the current timetable. Runs are the runs that reached the destination between 11 December 2025 and 10 December 2026, and the on-time share is the percentage of those runs that arrived no more than 15 minutes late.

| Number | Name | Category | Zone | km | Runs | On time % |
|:--|:--|:--|:--|--:|--:|--:|
| 11019 | Konark Express | Superfast/Mail/Express | CR | 1,943 | 364 | 56.6 |
| 11077 | Jhelum Express | Superfast/Mail/Express | CR | 2,174 | 365 | 58.1 |
| 12001 | Ndls Shatabdi | Shatabdi | NR | 707 | 365 | 64.7 |
| 12007 | Shatabdi Exp | Shatabdi | SR | 500 | 311 | 95.8 |
| 12009 | Shatabdi Exp | Shatabdi | WR | 491 | 309 | 89.6 |
| 12011 | Kalka Shtbdi | Shatabdi | NR | 303 | 365 | 80.8 |
| 12017 | Dehradun Shtbdi | Shatabdi | NR | 315 | 364 | 62.1 |
| 12019 | Shatabdi Express | Shatabdi | ER | 426 | 313 | 96.5 |
| 12027 | Shatabdi Exp | Shatabdi | SWR | 362 | 313 | 86.6 |
| 12137 | Punjab Mail | Superfast/Mail/Express | CR | 1,936 | 365 | 34.8 |
| 12163 | Chennai Express | Superfast/Mail/Express | CR | 1,268 | 365 | 77.0 |
| 12259 | Bkn Duronto Exp | Duronto | ER | 1,918 | 209 | 55.0 |
| 12263 | Nzm Duronto Exp | Duronto | NR | 1,520 | 103 | 79.6 |
| 12269 | Duronto Express | Duronto | SR | 2,180 | 104 | 63.5 |
| 12273 | Ndls Duronto | Duronto | ER | 1,531 | 104 | 59.6 |
| 12301 | Kolkata Rajdhni | Rajdhani | ER | 1,449 | 312 | 65.4 |
| 12309 | Rjpb Rajdhani | Rajdhani | ECR | 1,003 | 364 | 77.7 |
| 12313 | Rajdhani Exp | Rajdhani | ER | 1,455 | 364 | 74.5 |
| 12367 | Vikramshila Express | Superfast/Mail/Express | ER | 1,209 | 365 | 74.0 |
| 12397 | Mahabodhi Exp | Superfast/Mail/Express | ECR | 989 | 365 | 72.9 |
| 12423 | Dbrt Ndls Rajdhani | Rajdhani | NR | 2,435 | 365 | 54.2 |
| 12431 | Tvc Nzm Rajdhani | Rajdhani | NR | 3,144 | 157 | 77.1 |
| 12433 | Rajdhani Exp | Rajdhani | NR | 2,180 | 104 | 78.8 |
| 12437 | Rajdhani Exp | Rajdhani | NR | 1,667 | 52 | 75.0 |
| 12505 | North East Exp | Superfast/Mail/Express | NFR | 1,856 | 340 | 75.9 |
| 12555 | Gorakdam Expres | Superfast/Mail/Express | NER | 1,123 | 365 | 47.9 |
| 12559 | Shiv Ganga Exp | Superfast/Mail/Express | NER | 757 | 364 | 71.2 |
| 12615 | Grand Trunk Exp | Superfast/Mail/Express | SR | 2,182 | 365 | 50.4 |
| 12621 | Tamil Nadu Exp | Superfast/Mail/Express | SR | 2,188 | 365 | 48.5 |
| 12625 | Kerala Express | Superfast/Mail/Express | SR | 3,040 | 365 | 59.5 |
| 12627 | Karnataka Exp | Superfast/Mail/Express | SWR | 2,395 | 365 | 26.3 |
| 12649 | Sampark Kranti | Superfast/Mail/Express | SWR | 2,753 | 260 | 43.1 |
| 12723 | Telangana Exp | Superfast/Mail/Express | SCR | 1,683 | 365 | 65.2 |
| 12779 | Goa Express | Superfast/Mail/Express | SWR | 2,203 | 365 | 75.6 |
| 12801 | Purushottam Exp | Superfast/Mail/Express | ECOR | 1,843 | 365 | 49.0 |
| 12809 | Howrah Mail | Superfast/Mail/Express | SER | 1,968 | 365 | 0.0 |
| 12839 | Hwh Mas Exp | Superfast/Mail/Express | SER | 1,662 | 364 | 32.7 |
| 12859 | Gitanjali Exp | Superfast/Mail/Express | SER | 1,968 | 365 | 0.0 |
| 12903 | Golden Temple Ml | Superfast/Mail/Express | WR | 1,880 | 364 | 73.1 |
| 12925 | Paschim Express | Superfast/Mail/Express | WR | 1,887 | 363 | 69.1 |
| 12951 | Mumbai Rajdhani | Rajdhani | WR | 1,384 | 364 | 76.4 |
| 12953 | Aug Kr Raj Exp | Rajdhani | WR | 1,377 | 362 | 83.4 |
| 13005 | Amritsar Mail | Superfast/Mail/Express | ER | 1,910 | 364 | 54.4 |
| 15909 | Avadh Assam Exp | Superfast/Mail/Express | NFR | 3,115 | 352 | 21.9 |
| 16345 | Netravati Exp | Superfast/Mail/Express | SR | 1,800 | 365 | 41.6 |
| 20607 | Mys Vandebharat | Vande Bharat | SR | 500 | 313 | 97.8 |
| 20833 | Vande Bharat Exp | Vande Bharat | ECOR | 699 | 312 | 88.5 |
| 20901 | Vande Bharat Exp | Vande Bharat | WR | 521 | 311 | 92.6 |
| 22223 | Snsi Vandebharat | Vande Bharat | CR | 343 | 312 | 90.1 |
| 22301 | Vande Bharat Exp | Vande Bharat | ER | 561 | 312 | 92.0 |
| 22435 | Vande Bharat Exp | Vande Bharat | NR | 771 | 312 | 70.5 |
| 22439 | Svdk Vande Bharat | Vande Bharat | NR | 655 | 217 | 63.6 |
| 22691 | Rajdhani Exp | Rajdhani | SWR | 2,371 | 365 | 66.0 |

: Table A.1: Trains in the sample with distance, runs and on-time share

*Note.* Names as given by the source, in title case. Total runs: 16,733. Source: author's analysis of etrain.info running-history data (2026).

# Appendix B: API Usage Examples

The RailPulse web application exposes three public JSON endpoints. The examples below use `{{SITE_URL}}` for the deployed address. Response excerpts are abbreviated with `...` where further items follow.

## B.1 List of Trains

`GET /api/trains` returns the 53 trains with their summary statistics and reporting stations.

```sh
curl "{{SITE_URL}}/api/trains"
```

```json
[
  { "number": "11019", "name": "Konark Express",
    "category": "Superfast/Mail/Express", "zone": "CR",
    "runningDays": "Daily", "km": 1943, "runs": 364,
    "meanDelay": 63.6, "medianDelay": 11, "onTimePct": 56.6,
    "origin": "CSMT", "destination": "BBSN",
    "stations": [{ "code": "CSMT", "name": "C Shivaji Term Mumbai", "km": 0 },
                 { "code": "DR", "name": "Dadar", "km": 9 }, ...] },
  ...
]
```

## B.2 ETA Forecast after an Observed Delay

`GET /api/eta` forecasts the delay and ETA at every later reporting station after a delay is observed at one station. The parameters are `train`, `station`, `delay` (minutes, −180 to 1,440), and the optional `runDate` (YYYY-MM-DD) and `prevDelay` (delay at the previous reporting station). The example asks for the Mumbai Rajdhani (12951) of 17 December 2026, reported 25 minutes late at Vadodara (BRC).

```sh
curl "{{SITE_URL}}/api/eta?train=12951&station=BRC&delay=25&runDate=2026-12-17"
```

```json
{ "train": "12951", "name": "Mumbai Rajdhani",
  "observedAt": "BRC", "observedDelay": 25, "runDate": "2026-12-17",
  "modelTrainedThrough": "2026-12-10", "interval": "10th-90th percentile",
  "forecast": [
    { "station": "RTM", "stationName": "Ratlam Jn", "km": 653,
      "scheduled": "00:25 (Day 2)", "scheduledMinutes": 1465,
      "predictedDelay": 22, "delayLow": 9, "delayHigh": 36,
      "eta": "00:47 (Day 2)", "etaIso": "2026-12-18T00:47:00+05:30",
      "historicalAvgDelay": 18.9, "onTimePct": 67.6 },
    ...] }
```

The remaining forecast rows give a predicted delay of 19 minutes at Nagda (NAD), 26 minutes at Kota (KOTA) and 14 minutes at New Delhi (NDLS), with an 80% range of −3 to 33 minutes at New Delhi. Invalid input returns an `error` message with status 400 or 404.

## B.3 Live Running Status

`GET /api/live/{train}` returns the current run of a train with the position, the delay and the ML ETA at every station. When the RailRadar API key is configured, `mode` is `"live"` and `provider` is `"RailRadar"`. Otherwise `mode` is `"estimated"` and the position is derived from the timetable and the predicted delays. The excerpt below is an estimated response for train 12951 at 22:28 IST on 17 December 2026; the position values are rounded here.

```sh
curl "{{SITE_URL}}/api/live/12951"
```

```json
{ "train": { "number": "12951", "name": "Mumbai Rajdhani", "category": "Rajdhani", "km": 1384 },
  "mode": "estimated", "provider": null, "runDate": "2026-12-17", "phase": "running",
  "note": "No live feed configured. Position and delays are estimated by the model ...",
  "fetchedAt": "2026-12-17T16:58:00.000Z", "lastUpdated": null, "delayNow": null,
  "speedKmh": null, "observed": null, "exceptions": [],
  "position": { "kmFromOrigin": 485.03, "fraction": 0.35, "lastStation": "BRC",
                "nextStation": "RTM", "status": "between" },
  "stations": [ ..., { "code": "RTM", "name": "Ratlam Jn", "km": 653,
      "scheduled": "00:25 (Day 2)", "scheduledMinutes": 1465, "passed": false,
      "actualDelay": null, "predictedDelay": 13, "delayLow": 4, "delayHigh": 29,
      "eta": "00:38 (Day 2)", "historicalAvgDelay": 18.9, "onTimePct": 67.6 }, ...] }
```

Each station object also contains `scheduledIso` and `etaIso` timestamps. In live mode, `observed` holds the reporting station, delay and previous delay used for the forecast, and `delayNow` and `speedKmh` come from the live feed.

# Appendix C: Glossary

**Benchmark.** A simple forecasting method against which the model is compared: the scheduled ETA, the current delay carried forward, or the historical average delay.

**Bias.** The mean of forecast minus actual delay. A negative bias means that the method expects trains earlier than they arrive.

**Bootstrap.** A resampling method that estimates the uncertainty of a statistic by recomputing it on many samples drawn with replacement from the data. A cluster bootstrap resamples whole runs, because forecasts within a run are correlated.

**Carry-forward.** The benchmark that assumes the delay just observed will stay the same at every later station.

**Checkpoint.** One of up to 12 evenly spaced reporting stations per train (always including origin and destination) at which forecasts are made and scored.

**CRIS.** Centre for Railway Information Systems, the organization that develops and operates information systems for Indian Railways, including NTES.

**Delay.** The difference in minutes between the actual and the scheduled time of a train at a station. A negative delay means the train was early.

**ETA.** Estimated time of arrival: the scheduled time at a station plus the forecast delay.

**Feature.** An input variable of the model, such as the current delay or the train's recent delay gain between two stations.

**Gradient boosting.** A machine learning method that builds a prediction from many small decision trees, each correcting the errors of the trees before it.

**Hold-out.** Data kept aside and used only to evaluate the model. In this study, the runs of the last 90 days (from 12 September 2026) form a temporal hold-out.

**Kruskal-Wallis test.** A non-parametric test of whether several independent groups come from the same distribution, based on ranks.

**MAE.** Mean absolute error: the average size of forecast errors in minutes, ignoring their sign.

**Mann-Whitney U test.** A non-parametric test of whether values in one group tend to be larger than in another, based on ranks.

**NTES.** National Train Enquiry System, the official running-status service of Indian Railways operated by CRIS.

**Permutation importance.** The increase in error when the values of one feature are randomly shuffled, used to measure how much the model relies on that feature.

**Prediction interval.** A range within which the actual value is expected to fall with a stated probability. RailPulse shows an 80% ETA window.

**Quantile.** The value below which a given share of a distribution lies. The 10th and 90th percentiles bound the 80% ETA window.

**Reporting station.** A major station at which the running history records a train's delay.

**RMSE.** Root mean squared error: the square root of the average squared forecast error. It gives more weight to large errors than MAE.

**Run.** One journey of a train from origin to destination, identified by the date it left its origin.

**Skill score.** The percentage reduction in MAE of a method relative to a benchmark: 1 minus the ratio of the two MAEs.

**Spearman rank correlation.** A measure of monotonic association between two variables, based on their ranks.

**Train-relative delay.** The delay of a run at a station minus the train's median delay at that station.

**Wilcoxon signed-rank test.** A non-parametric test for paired data. Here it compares the MAE of two methods on the same runs.

# Appendix D: Project Links

| Resource | Address |
|:--|:--|
| Live application (RailPulse) | {{SITE_URL}} |
| Source code | {{REPO_URL}} |
| Data source (running history) | https://etrain.info/train-history |
| Live running status API (RailRadar) | https://railradar.in/docs/live-train-status |

: Table D.1: Project links
