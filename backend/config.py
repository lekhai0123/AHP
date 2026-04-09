"""
config.py - Application-wide configuration constants.
"""
import os
from pathlib import Path


def _load_local_env(env_path: Path):
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        os.environ.setdefault(key, value)

# --- Paths ---
BASE_DIR = Path(__file__).parent.parent  # c:\Project\AHP\trading
_load_local_env(Path(__file__).parent / ".env")
MODEL_PATH = Path(os.getenv("MODEL_PATH", str(BASE_DIR / "random_forest_model_2.joblib")))


def _parse_symbols(raw: str):
    return [symbol.strip().upper() for symbol in raw.split(",") if symbol.strip()]

# --- Binance REST API ---
BINANCE_BASE_URL = os.getenv("BINANCE_BASE_URL", "https://api.binance.com").rstrip("/")

# --- Binance WebSocket ---
BINANCE_WS_BASE = os.getenv("BINANCE_WS_BASE", "wss://stream.binance.com:9443").rstrip("/")

# --- Tracked symbols ---
TRACKED_SYMBOLS = _parse_symbols(os.getenv("TRACKED_SYMBOLS", "BTCUSDT,ETHUSDT,SOLUSDT"))

# --- ML Model Feature List (must match training order) ---
FEATURES_LIST = [
    "crossover_sma_signal",
    "crossover_ema_signal",
    "bollinger_signal",
    "rsi_signal",
    "stoch_signal",
    "macd_signal",
]

# --- Backtest default ---
INITIAL_CAPITAL = float(os.getenv("INITIAL_CAPITAL", "10000"))

# --- AHP Configuration ---
AHP_PROFILES = {
    "conservative": {
        "name": "Conservative",
        "description": "Prioritizes stability with high Market Cap and Volume, low Volatility",
        "weights": [0.1, 0.4, 0.4, 0.1]  # Tech, Market Cap, Volume, Volatility
    },
    "balanced": {
        "name": "Balanced",
        "description": "Equal weighting across all criteria",
        "weights": [0.25, 0.25, 0.25, 0.25]
    },
    "aggressive": {
        "name": "Aggressive",
        "description": "Focuses on growth with high Tech Score and Volume, accepts higher Volatility",
        "weights": [0.4, 0.1, 0.4, 0.1]
    }
}

AHP_CRITERIA = [
    {"name": "Tech Score", "is_benefit": True, "description": "Technical innovation score"},
    {"name": "Market Cap", "is_benefit": True, "description": "Market capitalization"},
    {"name": "Volume 24h", "is_benefit": True, "description": "24-hour trading volume"},
    {"name": "Volatility", "is_benefit": False, "description": "Price volatility (lower is better)"}
]
