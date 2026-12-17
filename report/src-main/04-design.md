# Chapter 4: System Design

## 4.1 System Architecture

RailPulse has two halves joined by a set of JSON files, as Figure 4.1 shows. The offline half is the `train_eta` Python package, which collects pages into SQLite, cleans them, builds forecast pairs, fits and evaluates the models, runs the tests and exports the deployment model and results as JSON. The online half is a Next.js application hosted on Vercel (Vercel, n.d.). Most pages are prebuilt from the JSON files, and three server routes answer requests at run time. Heavy work stays offline, so hosting is free.

![Figure 4.1: System architecture of RailPulse](images/fig-architecture.jpg){width=80%}

*Note.* Source: author's design (2026).

## 4.2 Model and Data Design

Collected data sit in three keyed SQLite tables, and cleaning yields one row per run per reporting station. Three gradient-boosted regressors are exported as flat tree arrays in `model.json`: a median model for the point forecast and two quantile models (Koenker & Bassett, 1978) for the 80% window. Boosted trees suit these tabular, interacting features (Friedman, 2001), and their prediction consists only of comparisons and additions, which can be reproduced exactly in TypeScript.

## 4.3 Live Status, API and Security

Live status comes from the official RailRadar developer API, called only by a server function (RailRadar, n.d.). Because the free plan allows 500 requests a month, responses are shared through a five-minute remote cache. Without an API key the application switches to a clearly labeled *estimated* mode that places the train from the timetable and the predicted delays. Three GET endpoints return JSON: `/api/trains`, `/api/eta` (forecast after an observed delay) and `/api/live/[train]`. Inputs are validated, the API key stays on the server, and no user accounts or personal data exist.
