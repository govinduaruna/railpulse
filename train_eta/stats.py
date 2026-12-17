"""Descriptive statistics and hypothesis tests.

H1   H0: an ML ETA is no better than the scheduled ETA (MAE comparison).
H1b  H0: the ML ETA is no better than carrying the current delay forward.
H1c  H0: the ML ETA is no better than the train's historical average delay.
H1d  H0: at departure, the ML ETA is no better than the scheduled ETA.
H2   H0: arrival delay does not differ between train categories.
H3   H0: fog-season (Dec-Feb) delays are not higher than delays in other months.
H4   H0: arrival delay does not differ by day of week.
H5   H0: no monotonic association between distance travelled and delay.

Forecast errors within a run are correlated, so ETA comparisons use one
observation per test run (its mean absolute error under each method) and
confidence intervals come from a cluster bootstrap over runs.
"""

import numpy as np
import pandas as pd
from scipy import stats

from . import config
from .model import METHODS

ALPHA = 0.05
MIN_GROUP_SIZE = 20
RUN = ["train_no", "run_date"]


def _decision(p: float) -> str:
    return "Reject H0" if p < ALPHA else "Fail to reject H0"


def _row(id_, hypothesis, test, statistic, p, effect, n, groups=()) -> dict:
    return {
        "id": id_,
        "hypothesis": hypothesis,
        "test": test,
        "statistic": round(float(statistic), 3),
        "p_value": float(p),
        "effect_size": effect,
        "n": int(n),
        "groups": list(map(str, groups)),
        "decision": _decision(p),
    }


def bootstrap_mae(ev: pd.DataFrame, methods=tuple(METHODS), samples: int = config.BOOTSTRAP_SAMPLES) -> dict:
    """MAE per method with 95% CIs from resampling whole runs."""
    sums = ev.groupby(RUN)[[f"abs_{m}" for m in methods]].sum().to_numpy()
    counts = ev.groupby(RUN).size().to_numpy()
    rng = np.random.default_rng(config.RANDOM_STATE)
    idx = rng.integers(0, len(counts), size=(samples, len(counts)))
    boot = sums[idx].sum(axis=1) / counts[idx].sum(axis=1)[:, None]
    point = sums.sum(axis=0) / counts.sum()
    return {"point": dict(zip(methods, point)), "boot": dict(zip(methods, boot.T))}


def compare(ev: pd.DataFrame, a: str, b: str, id_: str, hypothesis: str, boot: dict | None = None) -> dict:
    """One-sided Wilcoxon signed-rank on run-level MAE: H1 is that method a beats b."""
    run = ev.groupby(RUN)[[f"abs_{a}", f"abs_{b}"]].mean()
    diff = run[f"abs_{b}"] - run[f"abs_{a}"]
    w, p = stats.wilcoxon(diff, alternative="greater")
    boot = boot or bootstrap_mae(ev, (a, b))
    mae_a, mae_b = boot["point"][a], boot["point"][b]
    skill = 1 - boot["boot"][a] / boot["boot"][b]
    lo, hi = np.percentile(skill, [2.5, 97.5])
    effect = (
        f"MAE {mae_a:.1f} vs {mae_b:.1f} min; skill = {100 * (1 - mae_a / mae_b):.1f}% "
        f"(95% CI {100 * lo:.1f} to {100 * hi:.1f}); ML better in {100 * (diff > 0).mean():.0f}% of runs"
    )
    return _row(id_, hypothesis, "Wilcoxon signed-rank (one-sided, run level)", w, p, effect, len(run), [a, b])


def kruskal(df: pd.DataFrame, col: str, value: str, id_: str, hypothesis: str) -> dict:
    groups = {k: v[value].to_numpy() for k, v in df.groupby(col, observed=True) if len(v) >= MIN_GROUP_SIZE}
    h, p = stats.kruskal(*groups.values())
    n = sum(len(v) for v in groups.values())
    eps2 = (h - len(groups) + 1) / (n - len(groups))
    return _row(id_, hypothesis, "Kruskal-Wallis H", h, p, f"epsilon^2 = {eps2:.3f}", n, groups)


def test_fog(term: pd.DataFrame) -> dict:
    fog = term.loc[term["fog_season"], "rel_delay"]
    other = term.loc[~term["fog_season"], "rel_delay"]
    u, p = stats.mannwhitneyu(fog, other, alternative="greater")
    r = 2 * u / (len(fog) * len(other)) - 1
    effect = (
        f"rank-biserial r = {r:.3f}; mean arrival delay {term.loc[term['fog_season'], 'delay_min'].mean():.0f} "
        f"vs {term.loc[~term['fog_season'], 'delay_min'].mean():.0f} min"
    )
    return _row("H3", "H0: fog-season (Dec-Feb) arrival delays are not higher than in other months",
                "Mann-Whitney U (one-sided)", u, p, effect, len(fog) + len(other), ["fog", "other"])


def test_accumulation(panel: pd.DataFrame) -> dict:
    means = panel.groupby(["train_no", "station"]).agg(frac=("frac_route", "first"), delay=("delay_min", "mean"))
    rho, p = stats.spearmanr(means["frac"], means["delay"])
    return _row("H5", "H0: no monotonic association between share of route travelled and mean delay",
                "Spearman rank correlation", rho, p, f"rho = {rho:.3f}", len(means))


def punctuality(term: pd.DataFrame, by) -> pd.DataFrame:
    g = term.groupby(by, observed=True)["delay_min"]
    out = pd.DataFrame(
        {
            "runs": g.size(),
            "mean_delay": g.mean().round(1),
            "median_delay": g.median(),
            "p90_delay": g.quantile(0.9).round(0),
            "max_delay": g.max(),
            "on_time_pct": (100 * term.groupby(by, observed=True)["on_time"].mean()).round(1),
        }
    )
    return out


def train_table(panel: pd.DataFrame, term: pd.DataFrame) -> pd.DataFrame:
    meta = panel.groupby("train_no").agg(
        name=("name", "first"), category=("category_group", "first"), zone=("zone", "first"),
        km=("km_total", "first"), stations=("station", "nunique"),
    )
    return meta.join(punctuality(term, "train_no")).sort_values("mean_delay", ascending=False)


def error_table(ev: pd.DataFrame, by=None) -> pd.DataFrame:
    def summarize(g):
        row = {"n": len(g)}
        for m in METHODS:
            row[f"mae_{m}"] = g[f"abs_{m}"].mean()
        row["skill_vs_scheduled_pct"] = 100 * (1 - row["mae_ml"] / row["mae_scheduled"])
        row["skill_vs_carry_pct"] = 100 * (1 - row["mae_ml"] / row["mae_carry"])
        return pd.Series(row)

    if by is None:
        return summarize(ev).to_frame().T.round(2)
    return ev.groupby(by, observed=True)[list(ev.columns)].apply(summarize).round(2)


def method_summary(ev: pd.DataFrame, boot: dict) -> pd.DataFrame:
    rows = []
    for m, label in METHODS.items():
        lo, hi = np.percentile(boot["boot"][m], [2.5, 97.5])
        err = ev[f"err_{m}"]
        rows.append(
            {
                "method": label,
                "mae_min": round(boot["point"][m], 2),
                "mae_ci_low": round(lo, 2),
                "mae_ci_high": round(hi, 2),
                "rmse_min": round(float(np.sqrt((err**2).mean())), 2),
                "median_ae_min": round(float(err.abs().median()), 2),
                "bias_min": round(float(err.mean()), 2),
                "within_15_min_pct": round(100 * float((err.abs() <= 15).mean()), 1),
                "skill_vs_scheduled_pct": round(100 * (1 - boot["point"][m] / boot["point"]["scheduled"]), 1),
            }
        )
    return pd.DataFrame(rows)


def add_bands(ev: pd.DataFrame) -> pd.DataFrame:
    out = ev.copy()
    out["horizon"] = pd.cut(out["km_ahead"], config.HORIZON_BANDS, labels=config.HORIZON_LABELS, right=False)
    out["progress"] = pd.cut(
        out["frac_done"], [-0.01, 0.0001, 0.25, 0.5, 0.75, 1.0],
        labels=["At departure", "0-25%", "25-50%", "50-75%", "75-100%"],
    )
    return out


def run_all(panel: pd.DataFrame, term: pd.DataFrame, ev: pd.DataFrame) -> dict:
    ev = add_bands(ev)
    boot = bootstrap_mae(ev)
    origin = ev[ev["km_i"] == 0]
    tests = [
        compare(ev, "ml", "scheduled", "H1", "H0: the ML ETA is no better than the scheduled ETA", boot),
        compare(ev, "ml", "carry", "H1b", "H0: the ML ETA is no better than carrying the current delay forward", boot),
        compare(ev, "ml", "historical", "H1c", "H0: the ML ETA is no better than the historical average delay", boot),
        compare(origin, "ml", "scheduled", "H1d", "H0: at departure, the ML ETA is no better than the scheduled ETA"),
        kruskal(term, "category_group", "delay_min", "H2", "H0: arrival delay does not differ between train categories"),
        test_fog(term),
        kruskal(term, "dow", "rel_delay", "H4", "H0: arrival delay does not differ by day of week"),
        test_accumulation(panel),
    ]
    test_months = ev["run_date"].dt.to_period("M").astype(str).rename("test_month")
    return {
        "tests": pd.DataFrame(tests),
        "methods": method_summary(ev, boot),
        "by_horizon": error_table(ev, "horizon"),
        "by_progress": error_table(ev, "progress"),
        "by_category": error_table(ev.merge(
            panel.drop_duplicates("train_no")[["train_no", "category_group"]], on="train_no"), "category_group"),
        "by_test_month": error_table(ev.assign(test_month=test_months), "test_month"),
        "interval_coverage": round(100 * float(ev["in_interval"].mean()), 1),
        "interval_width": round(float((ev["ml_upper"] - ev["ml_lower"]).median()), 1),
        "trains": train_table(panel, term),
        "by_category_delay": punctuality(term, "category_group"),
        "by_month": punctuality(term, "run_month"),
        "by_dow": punctuality(term, "dow"),
        "ev": ev,
    }
