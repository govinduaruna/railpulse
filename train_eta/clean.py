"""Load collected data, clean it and derive analysis variables.

Output is a station-level panel: one row per train run per reporting station,
with the observed delay, the station's distance along the route and its
scheduled time.
"""

import pandas as pd

from . import config
from .collect import connect

CATEGORY_GROUPS = {
    "rajdhani": "Rajdhani",
    "shatabdi": "Shatabdi",
    "vande bharat": "Vande Bharat",
    "t18": "Vande Bharat",
    "duronto": "Duronto",
}


def category_group(category: str | None) -> str:
    text = (category or "").lower()
    for key, group in CATEGORY_GROUPS.items():
        if key in text:
            return group
    return "Superfast/Mail/Express"


def load_raw(db_path=None) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    conn = connect(db_path)
    trains = pd.read_sql("SELECT * FROM trains", conn)
    schedule = pd.read_sql("SELECT * FROM schedule", conn)
    delays = pd.read_sql("SELECT * FROM delays", conn)
    conn.close()
    return trains, schedule, delays


def reporting_stations(schedule: pd.DataFrame) -> pd.DataFrame:
    """Scheduled time and distance per (train, station); first occurrence wins."""
    s = schedule.sort_values(["train_no", "seq"]).drop_duplicates(["train_no", "station"])
    s = s.assign(sched_time=s["sched_arr"].fillna(s["sched_dep"]))
    total = schedule.groupby("train_no")["km"].max().rename("km_total")
    return s.merge(total, on="train_no")[
        ["train_no", "station", "station_name", "seq", "km", "km_total", "sched_time"]
    ]


def clean(trains: pd.DataFrame, schedule: pd.DataFrame, delays: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    log = {"raw_rows": len(delays), "raw_runs": delays[["train_no", "run_date"]].drop_duplicates().shape[0]}

    df = delays.dropna(subset=["delay_min"]).copy()
    log["after_missing"] = len(df)

    plausible = df["delay_min"].between(config.MIN_DELAY, config.MAX_DELAY)
    log["implausible_removed"] = int((~plausible).sum())
    df = df[plausible]

    df = df.merge(reporting_stations(schedule), on=["train_no", "station"], how="inner")
    log["after_schedule_match"] = len(df)

    meta = trains[["train_no", "name", "category", "zone"]].copy()
    meta["category_group"] = meta["category"].map(category_group)
    df = df.merge(meta, on="train_no", how="left")

    df["run_date"] = pd.to_datetime(df["run_date"])
    df["delay_min"] = df["delay_min"].astype(int)
    df["dow"] = pd.Categorical(
        df["run_date"].dt.day_name().str[:3], ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], ordered=True
    )
    df["month"] = df["run_date"].dt.month
    df["run_month"] = df["run_date"].dt.to_period("M").astype(str)
    df["fog_season"] = df["month"].isin(config.FOG_MONTHS)
    df["frac_route"] = (df["km"] / df["km_total"]).clip(0, 1)
    df["is_origin"] = df["km"] == 0
    df["is_terminal"] = df["km"] == df["km_total"]
    df["on_time"] = df["delay_min"] <= config.ON_TIME_MINUTES
    # Train-relative delay: delay minus the train's median delay at that station,
    # so pooled tests are not driven by some trains being chronically late.
    df["rel_delay"] = df["delay_min"] - df.groupby(["train_no", "station"])["delay_min"].transform("median")

    df = df.sort_values(["train_no", "run_date", "seq"]).reset_index(drop=True)
    log["clean_rows"] = len(df)
    log["clean_runs"] = df[["train_no", "run_date"]].drop_duplicates().shape[0]
    log["trains"] = df["train_no"].nunique()
    return df, log


def terminal_delays(panel: pd.DataFrame) -> pd.DataFrame:
    """One row per run that reached its destination: the final arrival delay."""
    return panel[panel["is_terminal"]].reset_index(drop=True)
