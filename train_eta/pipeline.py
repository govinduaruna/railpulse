"""End-to-end build: clean -> train/evaluate ETA models -> tests -> figures, dashboard, API files."""

import json
import pickle

import pandas as pd

from . import config, model, report, stats
from .clean import clean, load_raw, terminal_delays


def _fmt_p(p: float) -> str:
    return "< 0.001" if p < 0.001 else f"{p:.3f}"


def build(deploy: bool = True) -> dict:
    for d in (config.OUTPUT_DIR, config.FIG_DIR, config.TABLE_DIR):
        d.mkdir(parents=True, exist_ok=True)

    trains, schedule, delays = load_raw()
    if delays.empty:
        raise SystemExit("No data. Run `python run.py collect` first.")
    panel, clean_log = clean(trains, schedule, delays)
    panel.to_csv(config.DATA_DIR / "station_delays_clean.csv", index=False)
    term = terminal_delays(panel)
    print(f"Clean rows: {len(panel)}; runs: {clean_log['clean_runs']}; trains: {clean_log['trains']}")

    print("Training and evaluating ETA models (temporal hold-out)...")
    fitted = model.train_and_evaluate(panel)
    results = stats.run_all(panel, term, fitted["eval"])
    results["importance"] = fitted["importance"]
    ev = results["ev"]

    tables = {
        "hypothesis_tests": results["tests"],
        "method_comparison": results["methods"],
        "mae_by_horizon": results["by_horizon"],
        "mae_by_progress": results["by_progress"],
        "mae_by_category": results["by_category"],
        "mae_by_test_month": results["by_test_month"],
        "feature_importance": results["importance"],
        "train_punctuality": results["trains"],
        "delay_by_category": results["by_category_delay"],
        "delay_by_month": results["by_month"],
        "delay_by_day_of_week": results["by_dow"],
    }
    for name, table in tables.items():
        keep_index = name.startswith(("mae_by", "train_", "delay_by"))
        table.to_csv(config.TABLE_DIR / f"{name}.csv", index=keep_index)
    ev.sample(min(50000, len(ev)), random_state=config.RANDOM_STATE).to_csv(
        config.TABLE_DIR / "holdout_forecasts_sample.csv", index=False
    )

    figures = report.make_figures(panel, term, results)

    m = results["methods"].set_index("method")
    collected = pd.to_datetime(trains["collected_on"]).max()
    meta = {
        "collected": f"{collected:%d %b %Y}",
        "trains": panel["train_no"].nunique(),
        "first_run": f"{panel['run_date'].min():%d %b %Y}",
        "last_run": f"{panel['run_date'].max():%d %b %Y}",
        "cutoff": f"{fitted['cutoff']:%d %b %Y}",
    }
    kpis = {
        "Runs analysed": f"{clean_log['clean_runs']:,}",
        "Station observations": f"{len(panel):,}",
        "Hold-out forecasts": f"{len(ev):,}",
        "ML MAE (min)": f"{m.loc[model.METHODS['ml'], 'mae_min']:.1f}",
        "Scheduled MAE (min)": f"{m.loc[model.METHODS['scheduled'], 'mae_min']:.1f}",
        "Skill vs schedule": f"{m.loc[model.METHODS['ml'], 'skill_vs_scheduled_pct']:.0f}%",
        "Arrivals on time": f"{100 * term['on_time'].mean():.0f}%",
    }
    summary_api = {
        **meta,
        "methods": json.loads(results["methods"].to_json(orient="records")),
        "tests": json.loads(results["tests"].drop(columns="groups").to_json(orient="records")),
    }
    meta["kpis"] = kpis
    meta["api"] = summary_api
    (config.OUTPUT_DIR / "dashboard.html").write_text(report.make_dashboard(panel, term, results, meta))
    (config.OUTPUT_DIR / "summary.json").write_text(json.dumps(summary_api, indent=1))

    if deploy:
        print("Refitting on all runs for the API...")
        with open(config.MODEL_PATH, "wb") as f:
            pickle.dump(model.fit_deployment(panel), f)

    tests_md = "\n".join(
        f"| {r.id} | {r.hypothesis} | {r.test} | {r.statistic} | {_fmt_p(r.p_value)} | {r.effect_size} | {r.n} | {r.decision} |"
        for r in results["tests"].itertuples()
    )
    summary = f"""# Results summary (auto-generated)

Collection date: {meta['collected']}. Source: etrain.info running history.
Sample: {meta['trains']} trains; runs from {meta['first_run']} to {meta['last_run']}.
Unit of observation: delay (minutes) of one run at one reporting station.

## Data pipeline

| Step | Rows |
|---|---|
| Raw station observations | {clean_log['raw_rows']} ({clean_log['raw_runs']} runs) |
| After removing missing delays | {clean_log['after_missing']} |
| Implausible delays removed (< {config.MIN_DELAY} or > {config.MAX_DELAY} min) | {clean_log['implausible_removed']} |
| After matching stations to the current timetable | {clean_log['after_schedule_match']} |
| Clean rows | {clean_log['clean_rows']} ({clean_log['clean_runs']} runs) |
| Runs reaching destination (punctuality analysis) | {len(term)} |

## Forecasting set-up

- Temporal hold-out: models are fitted on runs before {meta['cutoff']} ({fitted['train_runs']} runs,
  {fitted['n_train']:,} forecasts) and evaluated on later runs ({fitted['test_runs']} runs, {fitted['n_test']:,} forecasts).
- A forecast is made at each reporting station for every later station of the same run.
- Gradient boosting: {fitted['n_iter']} iterations (maximum 400; early stopping on a 10% validation split).

## Key indicators

{chr(10).join(f'- **{k}:** {v}' for k, v in kpis.items())}

## ETA accuracy by method (hold-out)

{results['methods'].to_markdown(index=False)}

ML {int(100 * (config.INTERVAL[1] - config.INTERVAL[0]))}% prediction interval: empirical coverage
{results['interval_coverage']}%, median width {results['interval_width']} min.

### By distance still to travel

{results['by_horizon'].to_markdown()}

### By share of route completed when the forecast is made

{results['by_progress'].to_markdown()}

### By train category

{results['by_category'].to_markdown()}

### By hold-out month

{results['by_test_month'].to_markdown()}

## Hypothesis tests (alpha = 0.05)

| ID | Hypothesis | Test | Statistic | p-value | Effect size | n | Decision |
|---|---|---|---|---|---|---|---|
{tests_md}

## Feature importance (permutation, hold-out)

{results['importance'].head(12).round(2).to_markdown(index=False)}

## Arrival punctuality at destination

### By train category

{results['by_category_delay'].to_markdown()}

### By month

{results['by_month'].to_markdown()}

### By day of week

{results['by_dow'].to_markdown()}

### By train

{results['trains'].to_markdown()}

## Figures

{chr(10).join(f'- figures/{f}' for f in figures)}
"""
    (config.OUTPUT_DIR / "results.md").write_text(summary)
    print(f"Wrote {len(tables)} tables, {len(figures)} figures, dashboard.html, summary.json, results.md")
    out = {"panel": panel, "term": term, "fitted": fitted, "results": results, "clean_log": clean_log}
    if deploy:
        from .export import export

        print("Exporting model and data for the web app...")
        export(out)
    return out
