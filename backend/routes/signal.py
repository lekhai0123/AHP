"""
routes/signal.py - GET /api/signal/{symbol}

Fetches historical klines, computes technical indicators,
runs the ML model, and returns a trading signal with buy/sell zones.
"""
from fastapi import APIRouter, HTTPException
from binance_client import fetch_klines
from ml_model import predict_signal

router = APIRouter()


@router.get("/signal/{symbol}")
async def get_signal(symbol: str):
    """
    Return an ML-based trading signal for a given coin.

    Path params:
        symbol: e.g. BTCUSDT

    Response:
        {
            "symbol":     "BTCUSDT",
            "prediction": "BUY",
            "confidence": 0.72,
            "buy_zone":   [64000.0, 65500.0],
            "sell_zone":  [68000.0, 69500.0]
        }
    """
    symbol = symbol.upper()
    try:
        # Fetch enough data for indicators (need at least 100 candles for SMA-100)
        df = await fetch_klines(symbol, interval="1h", limit=300)
        result = predict_signal(df)
        return {"symbol": symbol, **result}
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Signal error: {str(e)}")
