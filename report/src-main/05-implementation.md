# Chapter 5: Implementation and Testing

## 5.1 Research Pipeline

The pipeline is a Python package built on pandas, SciPy and scikit-learn. The collector (`collect.py`) parses each train's delay table and timetable with regular expressions and stores them in SQLite. The cleaning module (`clean.py`) applies the rules of Section 3.2. The model module (`model.py`) builds checkpoint pairs, attaches historical and recent features without leakage, fits the three regressors and scores all four methods. The statistics module (`stats.py`) runs the tests and the bootstrap, and `export.py` writes the JSON files.

## 5.2 Model Port and Web Application

A TypeScript module walks each exported tree from root to leaf, handling missing values and categorical splits as scikit-learn does, so no Python server is needed. An early parity check failed because infinite split thresholds became `null` in JSON; clipping them before export fixed the fault. The final check shows a maximum difference of 0.0 minutes on 300 random feature rows and no mismatched rows in five full forecasts.

The application uses Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Apache ECharts 6. It offers a home page, a live tracker with a route track, delay trajectory, what-if simulator and 60-second auto-refresh, a replay of hold-out runs, a research dashboard and an about page. Figure 5.1 shows the live tracker.

![Figure 5.1: Live tracker for train 12951](images/app-live.jpg){width=80%}

*Note.* Source: RailPulse web application, screenshot by the author (2026).

## 5.3 Testing and Deployment

Nine pytest unit tests passed, covering the parsers, pair building, checkpoint thinning, absence of leakage in historical and recent features, the Wilcoxon test direction and the forecast function. Node.js scripts confirmed model parity and checked live mapping and estimated mode against a RailRadar-shaped fixture. The production build produced 64 routes, ESLint was clean, and every page was checked in a browser. The application runs on Vercel, and a weekly rerun of the pipeline refreshes the data and model.
