"""Study configuration: train basket, paths, collection and model settings."""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
DB_PATH = DATA_DIR / "train_eta.db"
OUTPUT_DIR = ROOT / "output"
FIG_DIR = OUTPUT_DIR / "figures"
TABLE_DIR = OUTPUT_DIR / "tables"
MODEL_PATH = OUTPUT_DIR / "model.pkl"

BASE_URL = "https://etrain.info"
USER_AGENT = "TrainETAResearch/1.0 (academic study; non-commercial)"
REQUEST_PAUSE_SECONDS = 2.0
HISTORY_WINDOW = "1y"  # etrain.info options: 1w, 1m, 3m, 6m, 1y

# Purposive sample of long-distance trains, stratified by service category and
# covering all major zones. One direction per service.
TRAINS = [
    # Rajdhani
    "12301", "12951", "12953", "12309", "12313", "12423", "12431", "12433", "22691", "12437",
    # Shatabdi
    "12001", "12009", "12011", "12017", "12027", "12007", "12019",
    # Vande Bharat
    "22435", "22439", "20901", "20833", "22301", "20607", "22223",
    # Duronto
    "12263", "12269", "12259", "12273",
    # Superfast / Mail / Express
    "12627", "12621", "12723", "12839", "12809", "12859", "12137", "12925", "12559",
    "12555", "12801", "12397", "12505", "12615", "12625", "12779", "12649", "12903",
    "11077", "13005", "15909", "12367", "16345", "12163", "11019",
]

# Indian Railways treats arrival within 15 minutes of schedule as "right time".
ON_TIME_MINUTES = 15
# Implausible delays are treated as data errors.
MIN_DELAY = -180
MAX_DELAY = 24 * 60
# Dense fog disrupts north Indian rail traffic in these months.
FOG_MONTHS = (12, 1, 2)

# Hold out the most recent runs for out-of-sample evaluation.
TEST_DAYS = 90
# Forecasts are made and scored at up to this many evenly spaced reporting
# stations per train, so trains with 100 halts do not dominate the sample.
MAX_CHECKPOINTS = 12
# Recent-performance features use runs that started at least this many days
# earlier, so the journey had certainly finished before the forecast is made.
RECENT_GAP_DAYS = 2
RECENT_RUNS = 7
# Prediction interval for the ETA window.
INTERVAL = (0.1, 0.9)
BOOTSTRAP_SAMPLES = 2000
RANDOM_STATE = 42

HORIZON_BANDS = [0, 100, 250, 500, 1000, 1500, 5000]
HORIZON_LABELS = ["<100 km", "100-250", "250-500", "500-1000", "1000-1500", "1500+ km"]
