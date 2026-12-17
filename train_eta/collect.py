"""Collect train schedules and running history from etrain.info.

For each train the collector requests two public pages: the timetable
(/train/<slug>/schedule) and the running history for the last year
(/train/<slug>/history?d=1y). The history page embeds, for every run, the
delay in minutes at each major station. Raw pages are archived (gzipped)
under data/raw/<collection date>/ and parsed rows are upserted into SQLite,
so re-running extends the history without duplicating runs.
"""

import gzip
import html
import re
import sqlite3
import time
from datetime import date

import requests

from . import config

SCHEMA = """
CREATE TABLE IF NOT EXISTS trains (
    train_no      TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    slug          TEXT NOT NULL,
    category      TEXT,
    zone          TEXT,
    running_days  TEXT,
    collected_on  TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS schedule (
    train_no      TEXT NOT NULL,
    seq           INTEGER NOT NULL,
    station       TEXT NOT NULL,
    station_name  TEXT,
    km            REAL,
    sched_arr     INTEGER,
    sched_dep     INTEGER,
    collected_on  TEXT NOT NULL,
    PRIMARY KEY (train_no, seq)
);
CREATE TABLE IF NOT EXISTS delays (
    train_no      TEXT NOT NULL,
    run_date      TEXT NOT NULL,
    station       TEXT NOT NULL,
    delay_min     INTEGER,
    collected_on  TEXT NOT NULL,
    PRIMARY KEY (train_no, run_date, station)
);
"""

TITLE_RE = re.compile(r"<title>\s*Running History of (.*?) \((\d{5})\)", re.S)
SLUG_RE = re.compile(r'href="/train/([A-Za-z0-9-]+-\d{5})/history"')
HEADER_RE = re.compile(r"'label':'([A-Z0-9]+)'")
ROW_RE = re.compile(r"\[new Date\((\d{4}),(\d{1,2}),(\d{1,2})\),([^\]]*)\]")
TIME_RE = re.compile(r"(\d{1,2}):(\d{2}) \(Day (\d+)\)")
SCHED_ROW_RE = re.compile(
    r'<div class="pdl5">\d+</div><small><div class="pdl5">([A-Z0-9]+)</div></small>'
    r'.*?<div class="fixwelps">(.*?)</div>'
    r'.*?<div class="nowrap fixw70">([\d.]+) kms</div>'
    r'.*?<td class="txt-lt dborder"><div class="nowrap pd5">(.*?)</div><div class="nowrap pd5">(.*?)</div>',
    re.S,
)


def _text(fragment: str) -> str:
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", fragment))).strip()


def schedule_minutes(value: str) -> int | None:
    """'17:20 (Day 2)' -> minutes after midnight of day 1 (2480). Source/Destination -> None."""
    match = TIME_RE.search(value)
    if not match:
        return None
    hours, minutes, day = map(int, match.groups())
    return (day - 1) * 1440 + hours * 60 + minutes


def parse_history(page: str) -> dict:
    title = TITLE_RE.search(page)
    if not title:
        raise ValueError("Not a running-history page")
    name, train_no = title.group(1).strip(), title.group(2)
    slug = SLUG_RE.search(page)
    text = _text(page)
    category = re.search(r"Type: (.*?) Zone:", text)
    zone = re.search(r"Zone: ([A-Z]+)", text)
    days = re.search(r"Running Days: (.*?) (?:Pantry|Available Classes|Type:)", text)

    block_start = page.find("tooltipData")
    if block_start < 0:
        stations, runs = [], []
    else:
        block = page[block_start : page.find("];", block_start)]
        stations = HEADER_RE.findall(block)
        runs = []
        for year, month0, day, values in ROW_RE.findall(block):
            run_date = date(int(year), int(month0) + 1, int(day)).isoformat()
            cells = [v.strip() for v in values.split(",")]
            for station, cell in zip(stations, cells):
                try:
                    delay = int(float(cell))
                except ValueError:
                    delay = None
                runs.append((run_date, station, delay))
    return {
        "train_no": train_no,
        "name": name,
        "slug": slug.group(1) if slug else None,
        "category": category.group(1).strip() if category else None,
        "zone": zone.group(1) if zone else None,
        "running_days": days.group(1).strip() if days else None,
        "stations": stations,
        "runs": runs,
    }


def parse_schedule(page: str) -> list[dict]:
    start = page.find('id="sublowerdata"')
    rows = []
    for seq, (code, name, km, arr, dep) in enumerate(SCHED_ROW_RE.findall(page[start:]), start=1):
        rows.append(
            {
                "seq": seq,
                "station": code,
                "station_name": _text(name),
                "km": float(km),
                "sched_arr": schedule_minutes(_text(arr)),
                "sched_dep": schedule_minutes(_text(dep)),
            }
        )
    return rows


def connect(db_path=None) -> sqlite3.Connection:
    db_path = db_path or config.DB_PATH
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(db_path)
    conn.executescript(SCHEMA)
    return conn


class Client:
    def __init__(self, pause: float = config.REQUEST_PAUSE_SECONDS):
        self.session = requests.Session()
        self.session.headers["User-Agent"] = config.USER_AGENT
        self.pause = pause

    def get(self, path: str, retries: int = 4) -> requests.Response:
        for attempt in range(retries):
            time.sleep(self.pause)
            response = self.session.get(config.BASE_URL + path, timeout=45)
            if response.status_code in (429, 500, 502, 503, 504):
                time.sleep(2 ** (attempt + 2))
                continue
            response.raise_for_status()
            return response
        response.raise_for_status()
        return response


def save_raw(run_dir, name: str, page: str) -> None:
    run_dir.mkdir(parents=True, exist_ok=True)
    (run_dir / f"{name}.html.gz").write_bytes(gzip.compress(page.encode("utf-8")))


def collect_train(client: Client, conn: sqlite3.Connection, train_no: str, collected_on: str, run_dir) -> dict:
    # Any name before the number resolves; the redirect reveals the canonical slug,
    # which is needed because the redirect drops the ?d= query parameter.
    first = client.get(f"/train/x-{train_no}/history")
    slug = parse_history(first.text)["slug"] or first.url.rstrip("/").split("/")[-2]
    history_page = client.get(f"/train/{slug}/history?d={config.HISTORY_WINDOW}").text
    schedule_page = client.get(f"/train/{slug}/schedule").text
    save_raw(run_dir, f"{train_no}_history_{config.HISTORY_WINDOW}", history_page)
    save_raw(run_dir, f"{train_no}_schedule", schedule_page)

    history = parse_history(history_page)
    schedule = parse_schedule(schedule_page)
    if not schedule:
        raise ValueError("schedule table not found")

    conn.execute(
        "INSERT OR REPLACE INTO trains VALUES (?,?,?,?,?,?,?)",
        (train_no, history["name"], slug, history["category"], history["zone"], history["running_days"], collected_on),
    )
    conn.execute("DELETE FROM schedule WHERE train_no = ?", (train_no,))
    conn.executemany(
        "INSERT INTO schedule VALUES (?,?,?,?,?,?,?,?)",
        [
            (train_no, r["seq"], r["station"], r["station_name"], r["km"], r["sched_arr"], r["sched_dep"], collected_on)
            for r in schedule
        ],
    )
    conn.executemany(
        "INSERT OR REPLACE INTO delays VALUES (?,?,?,?,?)",
        [(train_no, d, s, v, collected_on) for d, s, v in history["runs"]],
    )
    conn.commit()
    return {"runs": len({d for d, _, _ in history["runs"]}), "stations": len(history["stations"]), "stops": len(schedule)}


def collect(today: date | None = None, trains=None, log=print) -> dict:
    today = today or date.today()
    collected_on = today.isoformat()
    run_dir = config.RAW_DIR / collected_on
    client = Client()
    conn = connect()
    counts = {"trains": 0, "runs": 0, "errors": 0}
    for train_no in trains or config.TRAINS:
        try:
            result = collect_train(client, conn, train_no, collected_on, run_dir)
        except (requests.RequestException, ValueError) as exc:
            counts["errors"] += 1
            log(f"  ! {train_no}: {exc}")
            continue
        counts["trains"] += 1
        counts["runs"] += result["runs"]
        log(f"  {train_no}: {result['runs']} runs, {result['stations']} reporting stations, {result['stops']} stops")
    conn.close()
    return counts
