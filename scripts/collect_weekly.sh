#!/bin/sh
# Weekly collection + rebuild. etrain.info serves a rolling one-year window, so
# re-collecting every week keeps extending data/train_eta.db beyond one year.
# Schedule with cron, e.g. every Monday at 06:00:
#   0 6 * * 1 /path/to/train-ETA/scripts/collect_weekly.sh >> /path/to/train-ETA/data/cron.log 2>&1
cd "$(dirname "$0")/.." || exit 1
.venv/bin/python run.py all
