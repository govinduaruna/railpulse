import numpy as np
import pandas as pd
import pytest

from train_eta import config, model, stats
from train_eta.clean import clean
from train_eta.collect import parse_history, parse_schedule, schedule_minutes

HISTORY_PAGE = """<title>Running History of TEST EXP (12345) for last year</title>
<a class="active" href="/train/Test-Exp-12345/history">Running History</a>
<td>Running Days: MON WED Pantry Available Type: Rajdhani Zone: WR ARP</td>
<script>et.rsStat.tooltipData = [['Date',{'type':'number','label':'AAA'},{'type':'number','label':'BBB'},{'type':'number','label':'CCC'}]
,[new Date(2026,10,11),0,12,-4]
,[new Date(2026,11,01),0,null,30]
];</script>"""

SCHEDULE_ROW = """<tr class="even"><td><div class="pdl5">{n}</div><small><div class="pdl5">{code}</div></small></td>
<td class="vline nobr"></td><td><div class="fixwelps">{name}</div><div class="nowrap pos-relative"><small>
<div class="nowrap fixw70">{km} kms</div>Platform: 1</small></div></td><td>A D</td>
<td class="txt-lt dborder"><div class="nowrap pd5">{arr}</div><div class="nowrap pd5">{dep}</div></td></tr>"""


def schedule_page() -> str:
    rows = [
        (1, "AAA", "ALPHA JN", 0, "Source (Day 1)", "22:00 (Day 1)"),
        (2, "BBB", "BETA", 150, "23:50 (Day 1)", "23:55 (Day 1)"),
        (3, "CCC", "GAMMA", 420, "04:10 (Day 2)", "Destination (Day 2)"),
    ]
    body = "".join(SCHEDULE_ROW.format(n=n, code=c, name=nm, km=km, arr=a, dep=d) for n, c, nm, km, a, d in rows)
    return f'<div id="sublowerdata"><table>{body}</table></div>'


def synthetic_panel(days: int = 120, seed: int = 0) -> pd.DataFrame:
    """Two trains, four stations each; delays grow along the route with noise."""
    rng = np.random.default_rng(seed)
    rows = []
    for train, base in [("11111", 5), ("22222", 25)]:
        for d in pd.date_range("2026-01-01", periods=days):
            delay = 0
            for seq, (st, km) in enumerate([("S1", 0), ("S2", 200), ("S3", 450), ("S4", 700)], start=1):
                if seq > 1:
                    delay += base + rng.normal(0, 5)
                rows.append((train, d.date().isoformat(), f"{train[0]}{st}", int(delay)))
    delays = pd.DataFrame(rows, columns=["train_no", "run_date", "station", "delay_min"])
    schedule = delays.drop_duplicates(["train_no", "station"])[["train_no", "station"]].copy()
    schedule["seq"] = schedule.groupby("train_no").cumcount() + 1
    schedule["station_name"] = schedule["station"]
    schedule["km"] = schedule["seq"].map({1: 0, 2: 200, 3: 450, 4: 700}).astype(float)
    schedule["sched_arr"] = np.where(schedule["seq"] == 1, np.nan, 600 + schedule["seq"] * 180)
    schedule["sched_dep"] = np.where(schedule["seq"] == 4, np.nan, 605 + schedule["seq"] * 180)
    trains = pd.DataFrame(
        {"train_no": ["11111", "22222"], "name": ["A EXP", "B EXP"], "category": ["Rajdhani", "Mail/Express"],
         "zone": ["WR", "NR"]}
    )
    panel, _ = clean(trains, schedule, delays.assign(collected_on="2026-05-01"))
    return panel


def test_schedule_minutes_counts_days():
    assert schedule_minutes("17:20 (Day 2)") == 1440 + 17 * 60 + 20
    assert schedule_minutes("Source (Day 1)") is None


def test_parse_history_reads_runs_and_metadata():
    h = parse_history(HISTORY_PAGE)
    assert (h["train_no"], h["name"], h["slug"]) == ("12345", "TEST EXP", "Test-Exp-12345")
    assert (h["category"], h["zone"], h["running_days"]) == ("Rajdhani", "WR", "MON WED")
    assert h["stations"] == ["AAA", "BBB", "CCC"]
    # JavaScript months are zero-based: Date(2026,10,11) is 11 November.
    assert ("2026-11-11", "CCC", -4) in h["runs"]
    assert ("2026-12-01", "BBB", None) in h["runs"]


def test_parse_schedule_reads_stops():
    rows = parse_schedule(schedule_page())
    assert [r["station"] for r in rows] == ["AAA", "BBB", "CCC"]
    assert rows[0]["sched_arr"] is None and rows[0]["sched_dep"] == 22 * 60
    assert rows[2]["km"] == 420 and rows[2]["sched_arr"] == 1440 + 250


def test_make_pairs_builds_all_downstream_targets():
    panel = synthetic_panel(days=3)
    pairs = model.make_pairs(panel)
    runs = panel[["train_no", "run_date"]].drop_duplicates().shape[0]
    assert len(pairs) == runs * 6  # 4 stations -> 4*3/2 pairs per run
    assert (pairs["km_ahead"] > 0).all()
    first = pairs[(pairs["station_i"] == "1S1") & (pairs["station_j"] == "1S4")].iloc[0]
    assert first["km_ahead"] == 700 and first["prev_gain"] == 0


def test_checkpoints_keep_origin_and_destination():
    panel = synthetic_panel(days=2)
    kept = model.checkpoints(panel, k=3)
    assert kept.loc[kept["train_no"] == "11111", "station"].tolist() == ["1S1", "1S3", "1S4"]
    pairs = model.make_pairs(panel, k=3)
    # Momentum still refers to the previous reporting station (1S2), not the previous checkpoint.
    row = pairs[pairs["station_i"] == "1S3"].iloc[0]
    run = panel[(panel["train_no"] == "11111") & (panel["run_date"] == row["run_date"])].set_index("station")
    assert row["prev_gain"] == run.loc["1S3", "delay_min"] - run.loc["1S2", "delay_min"]


def test_history_features_do_not_leak_test_period():
    panel = synthetic_panel(days=60)
    cutoff = pd.Timestamp("2026-02-01")
    shocked = panel.copy()
    shocked.loc[shocked["run_date"] >= cutoff, "delay_min"] += 500
    meta = model.encodings(shocked)
    pairs = model.make_pairs(shocked)
    fit_panel = shocked[shocked["run_date"] < cutoff]
    feats = model.add_features(pairs, shocked, fit_panel, meta)
    expected = fit_panel.groupby(["train_no", "station"])["delay_min"].mean()
    row = feats[feats["run_date"] >= cutoff].iloc[0]
    assert row["hist_delay_j"] == pytest.approx(expected[(row["train_no"], row["station_j"])])


def test_recent_features_use_only_runs_started_two_days_earlier():
    panel = synthetic_panel(days=20)
    target_day = pd.Timestamp("2026-01-15")
    shocked = panel.copy()
    # Runs on the target day and the day before must not influence its features.
    shocked.loc[shocked["run_date"].isin([target_day, target_day - pd.Timedelta(days=1)]), "delay_min"] += 999
    meta = model.encodings(shocked)
    pairs = model.make_pairs(shocked)
    feats = model.add_features(pairs, shocked, shocked, meta)
    row = feats[(feats["run_date"] == target_day) & (feats["station_j"] == "2S4")].iloc[0]
    earlier = shocked[(shocked["station"] == "2S4") & (shocked["run_date"] <= target_day - pd.Timedelta(days=2))]
    assert row["recent_delay_j"] == pytest.approx(earlier["delay_min"].tail(config.RECENT_RUNS).mean())


def _ev(ml_noise: float, sched_noise: float, runs: int = 60) -> pd.DataFrame:
    rng = np.random.default_rng(1)
    rows = []
    for r in range(runs):
        for _ in range(5):
            rows.append({"train_no": "1", "run_date": pd.Timestamp("2026-01-01") + pd.Timedelta(days=r),
                         "abs_ml": abs(rng.normal(0, ml_noise)), "abs_scheduled": abs(rng.normal(0, sched_noise))})
    return pd.DataFrame(rows)


def test_compare_rejects_only_when_ml_is_better():
    better = stats.compare(_ev(5, 30), "ml", "scheduled", "H1", "h")
    worse = stats.compare(_ev(30, 5), "ml", "scheduled", "H1", "h")
    assert better["decision"] == "Reject H0" and better["p_value"] < 0.001
    assert worse["decision"] == "Fail to reject H0"


def test_forecast_returns_eta_for_each_later_station():
    panel = synthetic_panel(days=120)
    deployment = model.fit_deployment(panel)
    table = model.forecast(deployment, "22222", "2S2", delay=25, run_date="2026-05-01")
    assert table["station"].tolist() == ["2S3", "2S4"]
    # Train 22222 gains about 25 minutes per segment, so later stations are later.
    assert table["predicted_delay_min"].is_monotonic_increasing
    assert (table["delay_low_min"] <= table["predicted_delay_min"]).all()
    assert table["eta"].str.match(r"\d{2}:\d{2} \(Day \d\)").all()
    with pytest.raises(KeyError):
        model.forecast(deployment, "99999", "X", 0, "2026-05-01")
