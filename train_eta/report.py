"""Static report figures (PNG) and an interactive HTML dashboard."""

import json

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go

from . import config
from .model import METHODS

plt.rcParams.update(
    {
        "figure.dpi": 110,
        "savefig.dpi": 110,
        "font.family": "serif",
        "font.serif": ["Times New Roman", "Times", "DejaVu Serif"],
        "font.size": 10,
        "axes.spines.top": False,
        "axes.spines.right": False,
    }
)
COLORS = {"scheduled": "#9e9e9e", "carry": "#457b9d", "historical": "#f4a261", "ml": "#e63946"}
SHORT = {"scheduled": "Scheduled", "carry": "Carry-forward", "historical": "Historical avg", "ml": "ML"}


def _save(fig, name: str) -> str:
    config.FIG_DIR.mkdir(parents=True, exist_ok=True)
    path = config.FIG_DIR / f"{name}.png"
    fig.tight_layout()
    fig.savefig(path)
    plt.close(fig)
    return path.name


def _method_lines(ax, table: pd.DataFrame) -> None:
    x = [str(i) for i in table.index]
    for m in METHODS:
        ax.plot(x, table[f"mae_{m}"], marker="o", color=COLORS[m], label=SHORT[m], lw=1.6)
    ax.set_ylabel("MAE (minutes)")
    ax.legend(frameon=False, fontsize=8)


def example_run(ev: pd.DataFrame) -> pd.DataFrame:
    """A test run with a sizeable delay, for the forecast-trajectory figure."""
    term = ev.groupby(["train_no", "run_date"])["delay_j"].max()
    target = term[(term > 60) & (term < 240)]
    key = (target if len(target) else term).sort_values().index[len(target) // 2 if len(target) else -1]
    return ev[(ev["train_no"] == key[0]) & (ev["run_date"] == key[1])]


def make_figures(panel: pd.DataFrame, term: pd.DataFrame, results: dict) -> list[str]:
    names = []
    methods = results["methods"]

    fig, ax = plt.subplots(figsize=(6, 3.2))
    keys = list(METHODS)
    ax.bar([SHORT[k] for k in keys], methods["mae_min"], color=[COLORS[k] for k in keys],
           yerr=[methods["mae_min"] - methods["mae_ci_low"], methods["mae_ci_high"] - methods["mae_min"]], capsize=4)
    for i, (v, top) in enumerate(zip(methods["mae_min"], methods["mae_ci_high"])):
        ax.text(i, top + 1, f"{v:.1f}", ha="center", fontsize=9)
    ax.set_title("ETA error by method, hold-out runs (95% cluster-bootstrap CI)")
    ax.set_ylabel("MAE (minutes)")
    names.append(_save(fig, "fig1_mae_by_method"))

    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    _method_lines(ax, results["by_horizon"])
    ax.set_title("ETA error by forecast horizon")
    ax.set_xlabel("Distance still to travel")
    names.append(_save(fig, "fig2_mae_by_horizon"))

    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    _method_lines(ax, results["by_progress"])
    ax.set_title("ETA error by share of route completed when the forecast is made")
    ax.set_xlabel("Route completed")
    names.append(_save(fig, "fig3_mae_by_progress"))

    monthly = results["by_month"]
    fig, ax = plt.subplots(figsize=(7, 3.2))
    colors = ["#1d3557" if int(m[-2:]) in config.FOG_MONTHS else "#a8dadc" for m in monthly.index]
    ax.bar(monthly.index, monthly["mean_delay"], color=colors)
    ax.set_title("Mean arrival delay at destination by month (dark: fog season)")
    ax.set_ylabel("Minutes")
    ax.tick_params(axis="x", rotation=45, labelsize=8)
    names.append(_save(fig, "fig4_monthly_delay"))

    cats = results["by_category_delay"].sort_values("mean_delay")
    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    ax.boxplot([term.loc[term["category_group"] == c, "delay_min"] for c in cats.index], vert=False, showfliers=False)
    ax.set_yticks(range(1, len(cats) + 1), [f"{c} (n={n})" for c, n in zip(cats.index, cats["runs"])], fontsize=8)
    ax.set_title("Arrival delay at destination by train category")
    ax.set_xlabel("Minutes")
    names.append(_save(fig, "fig5_delay_by_category"))

    bands = pd.cut(panel["frac_route"], np.linspace(0, 1, 11), include_lowest=True)
    acc = panel.groupby([bands, "category_group"], observed=True)["delay_min"].mean().unstack()
    fig, ax = plt.subplots(figsize=(6.5, 3.4))
    centres = [b.mid * 100 for b in acc.index]
    for c in acc.columns:
        ax.plot(centres, acc[c], marker="o", ms=3, label=c)
    ax.set_title("Delay accumulation along the route")
    ax.set_xlabel("Share of route travelled (%)")
    ax.set_ylabel("Mean delay (minutes)")
    ax.legend(frameon=False, fontsize=7)
    names.append(_save(fig, "fig6_delay_accumulation"))

    imp = results["importance"].head(12).iloc[::-1]
    fig, ax = plt.subplots(figsize=(6, 3.6))
    ax.barh(imp["feature"], imp["mae_increase"], xerr=imp["std"], color="#457b9d")
    ax.set_title("Permutation importance (increase in MAE when shuffled)")
    ax.set_xlabel("Minutes")
    names.append(_save(fig, "fig7_feature_importance"))

    ev = results["ev"]
    sample = ev.sample(min(5000, len(ev)), random_state=config.RANDOM_STATE)
    fig, ax = plt.subplots(figsize=(4.6, 4.2))
    ax.scatter(sample["delay_j"], sample["ml"], s=4, alpha=0.25, color="#e63946")
    lim = np.percentile(sample["delay_j"], 99.5)
    ax.plot([-30, lim], [-30, lim], color="grey", lw=1, ls="--")
    ax.set_xlim(-30, lim)
    ax.set_ylim(-30, lim)
    ax.set_title("ML forecast vs actual delay (hold-out)")
    ax.set_xlabel("Actual delay (minutes)")
    ax.set_ylabel("Forecast delay (minutes)")
    names.append(_save(fig, "fig8_forecast_vs_actual"))

    trains = results["trains"].sort_values("on_time_pct")
    fig, ax = plt.subplots(figsize=(6.5, 7.5))
    ax.barh([f"{t} {n[:18].title()}" for t, n in zip(trains.index, trains["name"])], trains["on_time_pct"], color="#2a9d8f")
    ax.set_title(f"Share of runs arriving within {config.ON_TIME_MINUTES} minutes, by train")
    ax.set_xlabel("% of runs on time")
    ax.tick_params(axis="y", labelsize=6)
    names.append(_save(fig, "fig9_punctuality_by_train"))

    run = example_run(ev).assign(km_j=lambda d: d["km_i"] + d["km_ahead"])
    actual = run.drop_duplicates("station_j").sort_values("km_j").set_index("station_j")
    order = actual.index.tolist()
    fig, ax = plt.subplots(figsize=(7, 3.4))
    ax.plot(order, actual["delay_j"], color="black", lw=2, marker="o", label="Actual delay")
    observation_points = run.sort_values("km_i")["station_i"].unique()
    for st in observation_points[:: max(1, len(observation_points) // 3)][:3]:
        f = run[run["station_i"] == st].sort_values("km_j").set_index("station_j")
        ax.plot(f.index, f["ml"], ls="--", marker=".", label=f"ML forecast made at {st}")
        ax.fill_between(f.index, f["ml_lower"], f["ml_upper"], alpha=0.12)
    ax.axhline(0, color="grey", lw=0.8)
    first = run.iloc[0]
    ax.set_title(f"Dynamic ETA updates: train {first['train_no']}, run of {first['run_date']:%d %b %Y}")
    ax.set_ylabel("Delay (minutes)")
    ax.tick_params(axis="x", rotation=60, labelsize=7)
    ax.legend(frameon=False, fontsize=7)
    names.append(_save(fig, "fig10_dynamic_forecast_example"))
    return names


def make_dashboard(panel: pd.DataFrame, term: pd.DataFrame, results: dict, meta: dict) -> str:
    figs = []
    methods = results["methods"]
    labels = {"method": "", "mae_min": "MAE (minutes)", "run_month": "Month of departure",
              "mean_delay": "Mean delay (minutes)", "category_group": "", "delay_min": "Arrival delay (minutes)",
              "on_time_pct": "% of runs on time", "label": "", "mae_increase": "MAE increase (minutes)",
              "feature": "", "on_time": "On time"}
    figs.append(px.bar(methods.assign(key=list(METHODS)), x="method", y="mae_min", text="mae_min", color="key",
                       color_discrete_map=COLORS, labels=labels,
                       error_y=methods["mae_ci_high"] - methods["mae_min"],
                       error_y_minus=methods["mae_min"] - methods["mae_ci_low"],
                       title="ETA mean absolute error by method (hold-out, 95% CI)")
                .update_traces(texttemplate="%{y:.1f}", textposition="inside").update_layout(showlegend=False))

    for key, title, xtitle in [("by_horizon", "MAE by distance still to travel", "Distance still to travel"),
                               ("by_progress", "MAE by share of route completed at forecast time", "Route completed")]:
        t = results[key]
        f = go.Figure()
        for m, label in METHODS.items():
            f.add_trace(go.Scatter(x=[str(i) for i in t.index], y=t[f"mae_{m}"], name=label,
                                   line=dict(color=COLORS[m])))
        f.update_layout(title=title, yaxis_title="MAE (minutes)", xaxis_title=xtitle)
        figs.append(f)

    monthly = results["by_month"].reset_index()
    monthly["season"] = monthly["run_month"].str[-2:].astype(int).isin(config.FOG_MONTHS).map(
        {True: "Fog season", False: "Other months"})
    figs.append(px.bar(monthly, x="run_month", y="mean_delay", color="season", hover_data=["on_time_pct", "runs"],
                       color_discrete_map={"Fog season": "#1d3557", "Other months": "#a8dadc"}, labels=labels,
                       title="Mean arrival delay at destination by month"))
    order = results["by_category_delay"].sort_values("mean_delay").index.tolist()
    figs.append(px.box(term, x="category_group", y="delay_min", points=False, labels=labels,
                       category_orders={"category_group": order},
                       title="Arrival delay at destination by train category"))
    trains = results["trains"].reset_index().sort_values("on_time_pct")
    trains["label"] = trains["train_no"].astype(str) + " " + trains["name"].str.title()
    figs.append(px.bar(trains, x="on_time_pct", y="label", orientation="h", color="category", labels=labels,
                       hover_data=["mean_delay", "median_delay", "runs"], height=1100,
                       title=f"% of runs arriving within {config.ON_TIME_MINUTES} min, by train")
                .update_yaxes(dtick=1, tickfont=dict(size=10), categoryorder="array", categoryarray=trains["label"]))
    imp = results["importance"].head(12)
    figs.append(px.bar(imp.iloc[::-1], x="mae_increase", y="feature", orientation="h", labels=labels,
                       title="What drives the forecast: permutation importance"))

    tests = results["tests"][["id", "hypothesis", "test", "statistic", "p_value", "effect_size", "decision"]].copy()
    tests["p_value"] = tests["p_value"].map(lambda p: f"{p:.2e}")
    body = "".join(fig.to_html(full_html=False, include_plotlyjs=False) for fig in figs)
    cards = "".join(
        f"<div class='card'><div class='v'>{v}</div><div class='k'>{k}</div></div>" for k, v in meta["kpis"].items()
    )
    return f"""<!doctype html><html><head><meta charset="utf-8">
<title>Dynamic Train ETA Forecasting</title>
<script src="https://cdn.plot.ly/plotly-2.35.2.min.js"></script>
<style>body{{font-family:system-ui,sans-serif;margin:24px;max-width:1200px;color:#1d3557}}
.cards{{display:flex;gap:12px;flex-wrap:wrap}}.card{{background:#f1faee;padding:12px 16px;border-radius:8px;min-width:150px}}
.v{{font-size:22px;font-weight:700}}.k{{font-size:12px;color:#457b9d}}
.scroll{{overflow-x:auto}}table{{border-collapse:collapse;font-size:13px;margin:12px 0}}td,th{{border:1px solid #ccc;padding:4px 8px}}
.note{{font-size:12px;color:#555}}</style></head><body>
<h1>Dynamic Train ETA Forecasting</h1>
<p class="note">SIH problem statement 26028 prototype. Source: etrain.info running history
(delay at each major station per run). Collected {meta['collected']}. {meta['trains']} trains,
runs from {meta['first_run']} to {meta['last_run']}. Hold-out: runs from {meta['cutoff']}.</p>
<div class="cards">{cards}</div>
{body}
<h2>Hypothesis tests</h2><div class="scroll">{tests.to_html(index=False)}</div>
<h2>Method comparison</h2><div class="scroll">{methods.to_html(index=False)}</div>
<h2>Train punctuality</h2><div class="scroll">{results['trains'].reset_index().to_html(index=False)}</div>
<script type="application/json" id="summary-data">{json.dumps(meta['api'])}</script>
</body></html>"""
