"""
binance_client.py - Async Binance REST API client.

Wraps Binance's public endpoints for market data and candlestick history.
Uses httpx for async HTTP requests (no API key required for public data).
"""
import httpx
import json
import pandas as pd
from config import BINANCE_BASE_URL, TRACKED_SYMBOLS


async def fetch_market_data():
    """
    Fetch 24h ticker stats for all tracked symbols.
    Returns a list of dicts with symbol, price, 24h_change, volume.
    """
    async with httpx.AsyncClient(timeout=10.0) as client:
        # Binance requires the symbols param as a JSON array e.g. ["BTCUSDT","ETHUSDT"]
        symbols_json = json.dumps(TRACKED_SYMBOLS)
        resp = await client.get(
            "{}/api/v3/ticker/24hr".format(BINANCE_BASE_URL),
            params={"symbols": symbols_json},
        )
        # If batch call fails (e.g. old API), fall back to fetching all tickers
        if resp.status_code != 200:
            resp = await client.get(
                "{}/api/v3/ticker/24hr".format(BINANCE_BASE_URL)
            )
            resp.raise_for_status()
            all_data = resp.json()
            data = [t for t in all_data if t["symbol"] in TRACKED_SYMBOLS]
        else:
            data = resp.json()

    result = []
    for item in data:
        result.append({
            "symbol": item["symbol"],
            "price": float(item["lastPrice"]),
            "24h_change": float(item["priceChangePercent"]),
            "volume": float(item["quoteVolume"]),
        })
    return result


async def fetch_klines(symbol, interval="1h", limit=200):
    """
    Fetch OHLCV candlestick data from Binance.

    Args:
        symbol:   Trading pair e.g. 'BTCUSDT'
        interval: Kline interval e.g. '1m','5m','15m','1h','4h','1d'
        limit:    Number of candles (max 1000)

    Returns:
        DataFrame with columns: open_time, open, high, low, close, volume
    """
    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(
            "{}/api/v3/klines".format(BINANCE_BASE_URL),
            params={"symbol": symbol, "interval": interval, "limit": limit},
        )
        resp.raise_for_status()
        raw = resp.json()

    # Binance kline format: [openTime, open, high, low, close, volume, ...]
    df = pd.DataFrame(raw, columns=[
        "open_time", "open", "high", "low", "close", "volume",
        "close_time", "quote_volume", "trade_count",
        "taker_buy_base", "taker_buy_quote", "ignore",
    ])

    # Convert types
    df["open_time"] = pd.to_datetime(df["open_time"], unit="ms")
    for col in ["open", "high", "low", "close", "volume"]:
        df[col] = df[col].astype(float)

    df = df[["open_time", "open", "high", "low", "close", "volume"]].copy()
    df.set_index("open_time", inplace=True)
    return df
