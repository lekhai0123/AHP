"""
routes/coin.py - GET /api/coin/{symbol}

Returns detailed info for a specific coin including candlestick (OHLCV) data.
"""
from fastapi import APIRouter, HTTPException
from binance_client import fetch_klines, fetch_market_data
from config import TRACKED_SYMBOLS

router = APIRouter()


@router.get("/coin/{symbol}")
async def get_coin_detail(symbol: str, interval: str = "1h", limit: int = 1000):
    """
    Return candlestick data and latest price info for a given symbol.

    Path params:
        symbol: e.g. BTCUSDT

    Query params:
        interval: kline interval (default: 1h)
        limit:    number of candles (default: 200)

    Response:
        {
            "symbol": "BTCUSDT",
            "latest_price": 65000.0,
            "24h_change": 2.31,
            "volume": 1234567890.0,
            "candlestick_data": [
                {
                    "time": "2024-01-01T00:00:00",
                    "open": 42000.0,
                    "high": 43000.0,
                    "low":  41000.0,
                    "close": 42500.0,
                    "volume": 100.0
                },
                ...
            ]
        }
    """
    symbol = symbol.upper()

    try:
        # Fetch candlestick data
        df = await fetch_klines(symbol, interval=interval, limit=limit)

        # Fetch 24h market stats for this symbol
        market_data = await fetch_market_data()
        coin_info = next((c for c in market_data if c["symbol"] == symbol), None)

        if coin_info is None:
            # Symbol not in our tracked list but still valid — use klines last close
            latest_price = float(df["close"].iloc[-1])
            change = 0.0
            volume = float(df["volume"].iloc[-1])
        else:
            latest_price = coin_info["price"]
            change = coin_info["24h_change"]
            volume = coin_info["volume"]

        # Convert DataFrame to list of candle objects
        candles = []
        for ts, row in df.iterrows():
            candles.append({
                "time":   ts.strftime("%Y-%m-%dT%H:%M:%S"),
                "open":   row["open"],
                "high":   row["high"],
                "low":    row["low"],
                "close":  row["close"],
                "volume": row["volume"],
            })

        return {
            "symbol":           symbol,
            "latest_price":     latest_price,
            "24h_change":       change,
            "volume":           volume,
            "candlestick_data": candles,
        }

    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Error fetching coin data: {str(e)}")
