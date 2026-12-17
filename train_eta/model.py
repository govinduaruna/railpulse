"""Dynamic ETA forecasting.

A forecast is made when a running train reports its delay at station i and
predicts the delay (and so the ETA) at every later station j of the same run.
Each (run, i, j) triple is one forecasting instance. ETA error equals delay
error, because ETA = scheduled time at j + predicted delay at j.

Methods compared:
  scheduled   ETA = timetable (predicted delay 0). The H0 benchmark.
  carry       current delay at i persists to j.
  historical  the train's average delay at j in the training period.
  ml          gradient-boosted trees on the current delay, route position,
              timing and the train's historical and recent performance.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.inspection import permutation_importance

from . import config

CATEGORICAL = ["train_code", "category_code", "zone_code"]
NUMERIC = [
    "cur_delay",
    "prev_gain",
    "km_done",
    "km_ahead",
    "sched_min_ahead",
    "stops_ahead",
    "frac_done",
    "km_total",
    "sched_hour_j",
    "dow_num",
    "month",
    "hist_delay_i",
    "hist_delay_j",
    "hist_gain",
    "recent_delay_i",
    "recent_delay_j",
    "recent_gain",
]
FEATURES = CATEGORICAL + NUMERIC
METHODS = {
    "scheduled": "Scheduled ETA",
    "carry": "Current delay carried forward",
    "historical": "Historical average delay",
    "ml": "ML (gradient boosting)",
}


def checkpoints(panel: pd.DataFrame, k: int = config.MAX_CHECKPOINTS) -> pd.DataFrame:
    """Up to k evenly spaced reporting stations per train, always including origin and destination."""
    stations = panel.drop_duplicates(["train_no", "station"]).sort_values(["train_no", "seq"])
    keep = []
    for _, group in stations.groupby("train_no"):
        idx = np.unique(np.round(np.linspace(0, len(group) - 1, min(k, len(group)))).astype(int))
        keep.append(group.iloc[idx][["train_no", "station"]])
    return pd.concat(keep, ignore_index=True)


def make_pairs(panel: pd.DataFrame, k: int = config.MAX_CHECKPOINTS) -> pd.DataFrame:
    """All (checkpoint i, later checkpoint j) pairs within each run."""
    cols = ["train_no", "run_date", "station", "seq", "km", "km_total", "sched_time", "delay_min"]
    p = panel[cols].sort_values(["train_no", "run_date", "seq"]).copy()
    # Momentum uses the previous reporting station, before thinning to checkpoints.
    p["prev_gain"] = p.groupby(["train_no", "run_date"])["delay_min"].diff().fillna(0)
    p = p.merge(checkpoints(panel, k), on=["train_no", "station"])
    p["pos"] = p.groupby(["train_no", "run_date"]).cumcount()
    obs = p.rename(
        columns={"station": "station_i", "seq": "seq_i", "km": "km_i", "sched_time": "sched_i",
                 "delay_min": "cur_delay", "pos": "pos_i"}
    )
    tgt = p[["train_no", "run_date", "station", "km", "sched_time", "delay_min", "pos"]].rename(
        columns={"station": "station_j", "km": "km_j", "sched_time": "sched_j", "delay_min": "delay_j", "pos": "pos_j"}
    )
    pairs = obs.merge(tgt, on=["train_no", "run_date"])
    pairs = pairs[pairs["pos_j"] > pairs["pos_i"]].copy()
    pairs["km_done"] = pairs["km_i"]
    pairs["km_ahead"] = pairs["km_j"] - pairs["km_i"]
    pairs["sched_min_ahead"] = pairs["sched_j"] - pairs["sched_i"]
    pairs["stops_ahead"] = pairs["pos_j"] - pairs["pos_i"]
    pairs["frac_done"] = pairs["km_i"] / pairs["km_total"]
    pairs["sched_hour_j"] = (pairs["sched_j"] % 1440) // 60
    pairs["dow_num"] = pairs["run_date"].dt.day_of_week
    pairs["month"] = pairs["run_date"].dt.month
    return pairs.drop(columns=["pos_i", "pos_j", "seq_i"]).reset_index(drop=True)


def split_date(panel: pd.DataFrame) -> pd.Timestamp:
    return panel["run_date"].max() - pd.Timedelta(days=config.TEST_DAYS - 1)


def historical_means(panel: pd.DataFrame) -> pd.DataFrame:
    return panel.groupby(["train_no", "station"])["delay_min"].mean().rename("hist").reset_index()


def recent_means(panel: pd.DataFrame) -> pd.DataFrame:
    """Rolling mean of the last RECENT_RUNS delays per (train, station), indexed by run date."""
    p = panel[["train_no", "station", "run_date", "delay_min"]].sort_values(["train_no", "station", "run_date"])
    p["recent"] = p.groupby(["train_no", "station"])["delay_min"].transform(
        lambda s: s.rolling(config.RECENT_RUNS, min_periods=2).mean()
    )
    return p.dropna(subset=["recent"])[["train_no", "station", "run_date", "recent"]]


def _asof_recent(pairs: pd.DataFrame, recent: pd.DataFrame, station_col: str) -> pd.Series:
    """Recent mean from runs that started at least RECENT_GAP_DAYS before this run."""
    left = pairs[["train_no", station_col, "run_date"]].rename(columns={station_col: "station"}).copy()
    left["lookup"] = left["run_date"] - pd.Timedelta(days=config.RECENT_GAP_DAYS)
    left["_row"] = np.arange(len(left))
    right = recent.rename(columns={"run_date": "lookup"}).sort_values("lookup")
    merged = pd.merge_asof(
        left.sort_values("lookup"), right, on="lookup", by=["train_no", "station"], direction="backward"
    )
    return merged.sort_values("_row")["recent"].to_numpy()


def add_features(pairs: pd.DataFrame, panel: pd.DataFrame, fit_panel: pd.DataFrame, meta: dict) -> pd.DataFrame:
    """Add history-based features. Historical means use fit_panel only (no test leakage)."""
    out = pairs.copy()
    hist = historical_means(fit_panel)
    for side in ("i", "j"):
        h = hist.rename(columns={"station": f"station_{side}", "hist": f"hist_delay_{side}"})
        out = out.merge(h, on=["train_no", f"station_{side}"], how="left")
    out["hist_gain"] = out["hist_delay_j"] - out["hist_delay_i"]

    recent = recent_means(panel)
    out["recent_delay_i"] = _asof_recent(out, recent, "station_i")
    out["recent_delay_j"] = _asof_recent(out, recent, "station_j")
    out["recent_gain"] = out["recent_delay_j"] - out["recent_delay_i"]

    out["train_code"] = out["train_no"].map(meta["train_code"]).fillna(-1).astype(int)
    out["category_code"] = out["train_no"].map(meta["category_code"]).fillna(-1).astype(int)
    out["zone_code"] = out["train_no"].map(meta["zone_code"]).fillna(-1).astype(int)
    return out


def encodings(panel: pd.DataFrame) -> dict:
    trains = panel.drop_duplicates("train_no").sort_values("train_no")
    cats = {c: i for i, c in enumerate(sorted(trains["category_group"].unique()))}
    zones = {z: i for i, z in enumerate(sorted(trains["zone"].fillna("NA").unique()))}
    return {
        "train_code": {t: i for i, t in enumerate(trains["train_no"])},
        "category_code": dict(zip(trains["train_no"], trains["category_group"].map(cats))),
        "zone_code": dict(zip(trains["train_no"], trains["zone"].fillna("NA").map(zones))),
        "categories": cats,
        "zones": zones,
    }


def _regressor(loss: str, quantile: float | None = None) -> HistGradientBoostingRegressor:
    return HistGradientBoostingRegressor(
        loss=loss,
        quantile=quantile,
        learning_rate=0.08,
        max_iter=400,
        max_leaf_nodes=63,
        min_samples_leaf=50,
        l2_regularization=1.0,
        categorical_features=[f in CATEGORICAL for f in FEATURES],
        early_stopping=True,
        validation_fraction=0.1,
        n_iter_no_change=20,
        random_state=config.RANDOM_STATE,
    )


def fit(train: pd.DataFrame) -> dict:
    """Models predict the delay change from i to j; the forecast is cur_delay + change."""
    X, y = train[FEATURES], train["delay_j"] - train["cur_delay"]
    models = {"median": _regressor("absolute_error").fit(X, y)}
    lo, hi = config.INTERVAL
    models["lower"] = _regressor("quantile", lo).fit(X, y)
    models["upper"] = _regressor("quantile", hi).fit(X, y)
    return models


def predict(models: dict, data: pd.DataFrame) -> pd.DataFrame:
    X = data[FEATURES]
    base = data["cur_delay"].to_numpy()
    median = base + models["median"].predict(X)
    lower = np.minimum(base + models["lower"].predict(X), median)
    upper = np.maximum(base + models["upper"].predict(X), median)
    return pd.DataFrame({"ml": median, "ml_lower": lower, "ml_upper": upper}, index=data.index)


def baseline_predictions(data: pd.DataFrame) -> pd.DataFrame:
    return pd.DataFrame(
        {
            "scheduled": 0.0,
            "carry": data["cur_delay"].astype(float),
            # A station never seen in training falls back to the current delay.
            "historical": data["hist_delay_j"].fillna(data["cur_delay"]).astype(float),
        },
        index=data.index,
    )


def evaluate(models: dict, test: pd.DataFrame) -> pd.DataFrame:
    out = test[
        ["train_no", "run_date", "station_i", "station_j", "km_i", "km_ahead", "frac_done", "cur_delay", "delay_j"]
    ].copy()
    out = out.join(baseline_predictions(test)).join(predict(models, test))
    for m in METHODS:
        out[f"err_{m}"] = out[m] - out["delay_j"]
        out[f"abs_{m}"] = out[f"err_{m}"].abs()
    out["in_interval"] = out["delay_j"].between(out["ml_lower"], out["ml_upper"])
    return out


def feature_importance(models: dict, test: pd.DataFrame, n: int = 20000) -> pd.DataFrame:
    sample = test.sample(min(n, len(test)), random_state=config.RANDOM_STATE)
    y = sample["delay_j"] - sample["cur_delay"]
    result = permutation_importance(
        models["median"], sample[FEATURES], y, scoring="neg_mean_absolute_error",
        n_repeats=5, random_state=config.RANDOM_STATE, n_jobs=-1,
    )
    return (
        pd.DataFrame({"feature": FEATURES, "mae_increase": result.importances_mean, "std": result.importances_std})
        .sort_values("mae_increase", ascending=False)
        .reset_index(drop=True)
    )


def train_and_evaluate(panel: pd.DataFrame) -> dict:
    """Temporal hold-out: fit on runs before the split date, evaluate on later runs."""
    meta = encodings(panel)
    cutoff = split_date(panel)
    fit_panel = panel[panel["run_date"] < cutoff]
    pairs = add_features(make_pairs(panel), panel, fit_panel, meta)
    train = pairs[pairs["run_date"] < cutoff]
    test = pairs[pairs["run_date"] >= cutoff]
    models = fit(train)
    return {
        "meta": meta,
        "cutoff": cutoff,
        "n_train": len(train),
        "n_test": len(test),
        "train_runs": train[["train_no", "run_date"]].drop_duplicates().shape[0],
        "test_runs": test[["train_no", "run_date"]].drop_duplicates().shape[0],
        "models": models,
        "eval": evaluate(models, test),
        "importance": feature_importance(models, test),
        "n_iter": models["median"].n_iter_,
    }


def fit_deployment(panel: pd.DataFrame) -> dict:
    """Refit on all runs for the API; history features use the full period."""
    meta = encodings(panel)
    pairs = add_features(make_pairs(panel), panel, panel, meta)
    stations = panel.drop_duplicates(["train_no", "station"])[
        ["train_no", "name", "station", "station_name", "seq", "km", "km_total", "sched_time"]
    ].sort_values(["train_no", "seq"])
    return {
        "models": fit(pairs),
        "meta": meta,
        "panel": panel[["train_no", "station", "run_date", "delay_min"]],
        "stations": stations.reset_index(drop=True),
        "trained_through": panel["run_date"].max(),
    }


def _clock(minutes: float) -> str:
    minutes = int(round(minutes))
    day, rest = divmod(minutes, 1440)
    return f"{rest // 60:02d}:{rest % 60:02d} (Day {day + 1})"


def forecast(deployment: dict, train_no: str, station: str, delay: float, run_date, prev_delay=None) -> pd.DataFrame:
    """ETA at every later reporting station, given the delay just observed at `station`."""
    stations = deployment["stations"]
    route = stations[stations["train_no"] == train_no].reset_index(drop=True)
    if route.empty:
        raise KeyError(f"unknown train {train_no}")
    match = route.index[route["station"] == station]
    if not len(match):
        raise KeyError(f"{station} is not a reporting station of train {train_no}")
    pos = int(match[0])
    if pos == len(route) - 1:
        return pd.DataFrame()
    run_date = pd.Timestamp(run_date)
    obs = route.iloc[pos]
    ahead = route.iloc[pos + 1 :]
    pairs = pd.DataFrame(
        {
            "train_no": train_no,
            "run_date": run_date,
            "station_i": station,
            "km_i": obs["km"],
            "sched_i": obs["sched_time"],
            "cur_delay": float(delay),
            "prev_gain": 0.0 if prev_delay is None else float(delay) - float(prev_delay),
            "km_total": obs["km_total"],
            "station_j": ahead["station"].to_numpy(),
            "km_j": ahead["km"].to_numpy(),
            "sched_j": ahead["sched_time"].to_numpy(),
            "stops_ahead": np.arange(1, len(ahead) + 1),
        }
    )
    pairs["km_done"] = pairs["km_i"]
    pairs["km_ahead"] = pairs["km_j"] - pairs["km_i"]
    pairs["sched_min_ahead"] = pairs["sched_j"] - pairs["sched_i"]
    pairs["frac_done"] = pairs["km_i"] / pairs["km_total"]
    pairs["sched_hour_j"] = (pairs["sched_j"] % 1440) // 60
    pairs["dow_num"] = run_date.day_of_week
    pairs["month"] = run_date.month
    panel = deployment["panel"]
    data = add_features(pairs, panel, panel, deployment["meta"])
    pred = predict(deployment["models"], data)
    out = pd.DataFrame(
        {
            "station": ahead["station"].to_numpy(),
            "station_name": ahead["station_name"].to_numpy(),
            "km": ahead["km"].to_numpy(),
            "scheduled": [_clock(m) for m in ahead["sched_time"]],
            "predicted_delay_min": pred["ml"].round(0).to_numpy(),
            "delay_low_min": pred["ml_lower"].round(0).to_numpy(),
            "delay_high_min": pred["ml_upper"].round(0).to_numpy(),
            "eta": [_clock(s + d) for s, d in zip(ahead["sched_time"], pred["ml"])],
            "historical_avg_delay_min": data["hist_delay_j"].round(1).to_numpy(),
        }
    )
    return out
