"""JSON API: study summary, train punctuality and live ETA forecasts.

    uvicorn train_eta.api:app --port 8000
"""

import json
import pickle
from datetime import date
from functools import lru_cache

import pandas as pd
from fastapi import FastAPI, HTTPException, Query

from . import config
from .model import forecast

app = FastAPI(title="Dynamic Train ETA API", version="1.0")


@lru_cache(maxsize=1)
def deployment() -> dict:
    if not config.MODEL_PATH.exists():
        raise HTTPException(503, "Model not built. Run `python run.py build` first.")
    with open(config.MODEL_PATH, "rb") as f:
        return pickle.load(f)


@app.get("/")
def root() -> dict:
    path = config.OUTPUT_DIR / "summary.json"
    if not path.exists():
        raise HTTPException(503, "Outputs not built. Run `python run.py build` first.")
    return json.loads(path.read_text())


@app.get("/trains")
def trains() -> list[dict]:
    stations = deployment()["stations"]
    out = stations.groupby("train_no").agg(name=("name", "first"), km=("km_total", "first"),
                                          stations=("station", "count"))
    return json.loads(out.reset_index().to_json(orient="records"))


@app.get("/trains/{train_no}/stations")
def train_stations(train_no: str) -> list[dict]:
    stations = deployment()["stations"]
    route = stations[stations["train_no"] == train_no]
    if route.empty:
        raise HTTPException(404, f"unknown train {train_no}")
    return json.loads(route.drop(columns="name").to_json(orient="records"))


@app.get("/eta")
def eta(
    train: str = Query(..., description="Train number, e.g. 12951"),
    station: str = Query(..., description="Reporting station where the delay was observed, e.g. BRC"),
    delay: float = Query(..., description="Delay observed at that station, minutes (negative = early)"),
    run_date: date = Query(default_factory=date.today, description="Date the run started at its origin"),
    prev_delay: float | None = Query(None, description="Delay at the previous reporting station, if known"),
) -> dict:
    try:
        table = forecast(deployment(), train, station.upper(), delay, run_date, prev_delay)
    except KeyError as exc:
        raise HTTPException(404, str(exc.args[0])) from exc
    return {
        "train": train,
        "observed_at": station.upper(),
        "observed_delay_min": delay,
        "run_date": run_date.isoformat(),
        "model_trained_through": f"{pd.Timestamp(deployment()['trained_through']):%Y-%m-%d}",
        "interval": f"{int(100 * config.INTERVAL[0])}th-{int(100 * config.INTERVAL[1])}th percentile",
        "forecast": json.loads(table.to_json(orient="records")),
    }
