"""Export the deployment model and study results as JSON for the web app (web/data).

The gradient-boosted trees are written as flat arrays so the web app can run
the same model in TypeScript without a Python runtime. A parity file with
Python predictions lets the web build verify that both implementations agree.
"""

import json
import pickle

import numpy as np
import pandas as pd

from . import config, model
from .clean import load_raw

WEB_DATA = config.ROOT / "web" / "data"


def _num(x, digits: int = 6):
    if x is None or (isinstance(x, float) and not np.isfinite(x)):
        return None
    return float(np.round(float(x), digits))


def _records(df: pd.DataFrame) -> list[dict]:
    out = df.copy()
    for col in out.columns:
        if pd.api.types.is_datetime64_any_dtype(out[col]):
            out[col] = out[col].dt.strftime("%Y-%m-%d")
    return json.loads(out.to_json(orient="records", double_precision=4))


def export_regressor(est) -> dict:
    known, f_idx_map = est._bin_mapper.make_known_categories_bitsets()
    encoder = est._preprocessor.named_transformers_["encoder"]
    trees = []
    for (predictor,) in est._predictors:
        n = predictor.nodes
        trees.append(
            {
                "feature": n["feature_idx"].astype(int).tolist(),
                "threshold": [float(np.clip(v, -1e300, 1e300)) for v in n["num_threshold"]],
                "left": n["left"].astype(int).tolist(),
                "right": n["right"].astype(int).tolist(),
                "value": [float(v) for v in n["value"]],
                "leaf": n["is_leaf"].astype(int).tolist(),
                "missingLeft": n["missing_go_to_left"].astype(int).tolist(),
                "categorical": n["is_categorical"].astype(int).tolist(),
                "bitset": n["bitset_idx"].astype(int).tolist(),
                "leftBitsets": predictor.raw_left_cat_bitsets.astype(np.int64).tolist(),
            }
        )
    return {
        "baseline": _num(est._baseline_prediction.ravel()[0]),
        "categories": [[float(c) for c in cats] for cats in encoder.categories_],
        "knownBitsets": known.astype(np.int64).tolist(),
        "fIdxMap": f_idx_map.astype(int).tolist(),
        "trees": trees,
    }


def latest_recent(panel: pd.DataFrame) -> pd.DataFrame:
    recent = model.recent_means(panel)
    return recent.sort_values("run_date").groupby(["train_no", "station"]).tail(1)[["train_no", "station", "recent"]]


def export_model(deployment: dict) -> dict:
    meta = deployment["meta"]
    return {
        "features": model.FEATURES,
        "categorical": model.CATEGORICAL,
        "interval": list(config.INTERVAL),
        "trainedThrough": f"{pd.Timestamp(deployment['trained_through']):%Y-%m-%d}",
        "encodings": {
            "train": meta["train_code"],
            "category": {k: int(v) for k, v in meta["category_code"].items()},
            "zone": {k: int(v) for k, v in meta["zone_code"].items()},
        },
        "models": {k: export_regressor(v) for k, v in deployment["models"].items()},
    }


def export_trains(panel: pd.DataFrame, term: pd.DataFrame, trains: pd.DataFrame) -> list[dict]:
    hist = model.historical_means(panel).rename(columns={"hist": "hist_delay"})
    recent = latest_recent(panel)
    stats = panel.groupby(["train_no", "station"]).agg(
        p10=("delay_min", lambda s: s.quantile(0.1)),
        p50=("delay_min", "median"),
        p90=("delay_min", lambda s: s.quantile(0.9)),
        on_time=("on_time", "mean"),
        n=("delay_min", "size"),
    ).reset_index()
    stations = (
        panel.drop_duplicates(["train_no", "station"])[
            ["train_no", "station", "station_name", "seq", "km", "sched_time"]
        ]
        .merge(hist, on=["train_no", "station"])
        .merge(recent, on=["train_no", "station"], how="left")
        .merge(stats, on=["train_no", "station"])
        .sort_values(["train_no", "seq"])
    )
    info = trains.set_index("train_no")
    punctual = term.groupby("train_no").agg(
        runs=("delay_min", "size"), mean_delay=("delay_min", "mean"),
        median_delay=("delay_min", "median"), on_time=("on_time", "mean"),
    )
    out = []
    for train_no, group in stations.groupby("train_no"):
        first = panel[panel["train_no"] == train_no].iloc[0]
        p = punctual.loc[train_no]
        out.append(
            {
                "number": train_no,
                "name": first["name"].title(),
                "category": first["category_group"],
                "zone": first["zone"],
                "runningDays": info.loc[train_no, "running_days"],
                "km": float(first["km_total"]),
                "runs": int(p["runs"]),
                "meanDelay": _num(p["mean_delay"], 1),
                "medianDelay": _num(p["median_delay"], 1),
                "onTimePct": _num(100 * p["on_time"], 1),
                "stations": [
                    {
                        "code": r.station,
                        "name": r.station_name.title(),
                        "km": float(r.km),
                        "sched": int(r.sched_time),
                        "hist": float(r.hist_delay),
                        "recent": None if pd.isna(r.recent) else float(r.recent),
                        "p10": _num(r.p10, 1),
                        "p50": _num(r.p50, 1),
                        "p90": _num(r.p90, 1),
                        "onTimePct": _num(100 * r.on_time, 1),
                    }
                    for r in group.itertuples()
                ],
            }
        )
    return out


def export_history(term: pd.DataFrame) -> dict:
    """Destination arrival delay of every run, per train (for calendar heatmaps)."""
    return {
        train_no: [[f"{d:%Y-%m-%d}", int(v)] for d, v in zip(g["run_date"], g["delay_min"])]
        for train_no, g in term.sort_values("run_date").groupby("train_no")
    }


def export_replays(ev: pd.DataFrame, per_train: int = 3) -> list[dict]:
    """Hold-out runs replayed station by station: actual delays and the ML forecasts made along the way."""
    term = ev.groupby(["train_no", "run_date"])["delay_j"].max().reset_index()
    out = []
    for train_no, g in term.groupby("train_no"):
        g = g.sort_values("delay_j")
        picks = g.iloc[np.unique(np.linspace(0, len(g) - 1, per_train).round().astype(int))]
        for run_date in picks["run_date"]:
            run = ev[(ev["train_no"] == train_no) & (ev["run_date"] == run_date)].copy()
            run["km_j"] = run["km_i"] + run["km_ahead"]
            obs = run.drop_duplicates("station_i").sort_values("km_i")
            actual = pd.concat(
                [obs[["station_i", "km_i", "cur_delay"]].set_axis(["station", "km", "delay"], axis=1),
                 run.drop_duplicates("station_j")[["station_j", "km_j", "delay_j"]].set_axis(["station", "km", "delay"], axis=1)]
            ).drop_duplicates("station").sort_values("km")
            out.append(
                {
                    "train": train_no,
                    "runDate": f"{run_date:%Y-%m-%d}",
                    "actual": [{"station": r.station, "km": _num(r.km, 1), "delay": int(r.delay)} for r in actual.itertuples()],
                    "forecasts": [
                        {
                            "from": st,
                            "points": [
                                {"station": r.station_j, "ml": _num(r.ml, 1), "lo": _num(r.ml_lower, 1),
                                 "hi": _num(r.ml_upper, 1), "carry": int(r.carry)}
                                for r in f.sort_values("km_j").itertuples()
                            ],
                        }
                        for st, f in run.groupby("station_i", sort=False)
                    ],
                }
            )
    return out


def export_insights(build: dict) -> dict:
    results, fitted, panel, term = build["results"], build["fitted"], build["panel"], build["term"]
    bands = pd.cut(panel["frac_route"], np.linspace(0, 1, 11), include_lowest=True)
    acc = panel.groupby([bands, "category_group"], observed=True)["delay_min"].mean().unstack().round(1)
    month_cat = term.groupby(["run_month", "category_group"])["delay_min"].mean().unstack().round(1)
    dist = term.assign(bucket=pd.cut(term["delay_min"], [-1000, 0, 15, 30, 60, 120, 240, 5000],
                                     labels=["Early", "0-15", "15-30", "30-60", "1-2 h", "2-4 h", "4 h+"]))
    dist = dist.groupby(["category_group", "bucket"], observed=False).size().unstack(fill_value=0)
    tests = results["tests"].drop(columns="groups")
    return {
        "meta": {
            "collected": f"{pd.Timestamp(build['collected']):%d %b %Y}",
            "trains": int(panel["train_no"].nunique()),
            "runs": int(build["clean_log"]["clean_runs"]),
            "observations": int(len(panel)),
            "firstRun": f"{panel['run_date'].min():%d %b %Y}",
            "lastRun": f"{panel['run_date'].max():%d %b %Y}",
            "cutoff": f"{fitted['cutoff']:%d %b %Y}",
            "trainRuns": int(fitted["train_runs"]),
            "testRuns": int(fitted["test_runs"]),
            "trainForecasts": int(fitted["n_train"]),
            "testForecasts": int(fitted["n_test"]),
            "onTimePct": _num(100 * term["on_time"].mean(), 1),
            "intervalCoverage": results["interval_coverage"],
            "intervalWidth": results["interval_width"],
        },
        "cleanLog": {k: int(v) for k, v in build["clean_log"].items()},
        "methods": _records(results["methods"]),
        "byHorizon": _records(results["by_horizon"].reset_index()),
        "byProgress": _records(results["by_progress"].reset_index()),
        "byCategory": _records(results["by_category"].reset_index()),
        "byTestMonth": _records(results["by_test_month"].reset_index()),
        "tests": _records(tests),
        "importance": _records(results["importance"]),
        "delayByCategory": _records(results["by_category_delay"].reset_index()),
        "delayByMonth": _records(results["by_month"].reset_index()),
        "delayByDow": _records(results["by_dow"].reset_index().astype({"dow": str})),
        "accumulation": {
            "bands": [round(b.mid * 100) for b in acc.index],
            "series": {c: [None if pd.isna(v) else float(v) for v in acc[c]] for c in acc.columns},
        },
        "monthByCategory": {
            "months": list(month_cat.index),
            "series": {c: [None if pd.isna(v) else float(v) for v in month_cat[c]] for c in month_cat.columns},
        },
        "delayBuckets": {
            "buckets": [str(b) for b in dist.columns],
            "series": {c: [int(v) for v in dist.loc[c]] for c in dist.index},
        },
    }


def export_parity(deployment: dict, n: int = 300) -> dict:
    """Python predictions for random feature rows and full forecasts, to check the TypeScript port."""
    panel = deployment["panel"]
    stations = deployment["stations"]
    pairs = model.add_features(model.make_pairs(panel.merge(
        stations[["train_no", "station", "seq", "km", "km_total", "sched_time"]], on=["train_no", "station"])
    ).sample(n, random_state=config.RANDOM_STATE), panel, panel, deployment["meta"])
    pred = model.predict(deployment["models"], pairs)
    rows = [
        {"x": [None if pd.isna(v) else float(v) for v in r[model.FEATURES]],
         "ml": float(p.ml), "lower": float(p.ml_lower), "upper": float(p.ml_upper)}
        for (_, r), p in zip(pairs.iterrows(), pred.itertuples())
    ]
    cases = []
    for train_no, station, delay, prev in [("12951", "BRC", 25, 10), ("12301", "HWH", 0, None),
                                            ("12809", "BSP", 90, 60), ("15909", "NJP", 45, None),
                                            ("22435", "PRYJ", 5, None)]:
        try:
            table = model.forecast(deployment, train_no, station, delay, "2026-12-17", prev)
        except KeyError:
            continue
        cases.append({"train": train_no, "station": station, "delay": delay, "prevDelay": prev,
                      "runDate": "2026-12-17", "forecast": _records(table)})
    return {"rows": rows, "cases": cases}


def export(build: dict) -> None:
    WEB_DATA.mkdir(parents=True, exist_ok=True)
    with open(config.MODEL_PATH, "rb") as f:
        deployment = pickle.load(f)
    trains_raw = load_raw()[0]
    panel, term = build["panel"], build["term"]
    files = {
        "model.json": export_model(deployment),
        "trains.json": export_trains(panel, term, trains_raw),
        "history.json": export_history(term),
        "replays.json": export_replays(build["results"]["ev"]),
        "insights.json": export_insights({**build, "collected": trains_raw["collected_on"].max()}),
        "parity.json": export_parity(deployment),
    }
    for name, payload in files.items():
        (WEB_DATA / name).write_text(json.dumps(payload, separators=(",", ":"), allow_nan=False))
        print(f"  web/data/{name}: {(WEB_DATA / name).stat().st_size / 1024:,.0f} KB")
