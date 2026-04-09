"""
routes/market.py - GET /api/market

Returns a list of tracked coins with price, 24h change, and volume.
Data is fetched from Binance's 24hr ticker REST endpoint.
"""
from fastapi import APIRouter, HTTPException
from binance_client import fetch_market_data

router = APIRouter()


@router.get("/market")
async def get_market():
    """
    Return live 24h market stats for all tracked coins.

    Response:
        [
            {
                "symbol": "BTCUSDT",
                "price": 65000.0,
                "24h_change": 2.31,
                "volume": 1234567890.0
            },
            ...
        ]
    """
    try:
        data = await fetch_market_data()
        return data
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Binance API error: {str(e)}")
