"""
routes/backtest_route.py - GET /api/backtest

Fetches historical klines for a symbol, runs the full backtest simulation,
and returns all chart data + metrics as JSON.
"""
from fastapi import APIRouter, HTTPException, Query
from binance_client import fetch_klines
from backtest import run_backtest

router = APIRouter()


@router.get("/backtest")
async def get_backtest(
    symbol:   str = Query("BTCUSDT", description="Trading pair"),
    interval: str = Query("1h",      description="Kline interval"),
    limit:    int = Query(200,       description="Number of candles", ge=50, le=1000),
):
    """
    Run a backtest simulation and return all chart data.

    Query params:
        symbol:   e.g. BTCUSDT
        interval: e.g. 1h (default)
        limit:    number of historical candles (50–1000, default 200)

    Response structure:
        - total_return_pct
        - sharpe_ratio
        - max_drawdown_pct
        - win_rate, avg_win, avg_loss, profit_factor, total_trades
        - equity_curve      (timestamps, portfolio_value, market_value)
        - price_signals     (close prices + buy/sell markers)
        - returns_distribution (list of floats)
        - confusion_matrix  (2×2 list)
        - feature_importance (list of {feature, importance})
    """
    symbol = symbol.upper()
    try:
        df = await fetch_klines(symbol, interval=interval, limit=limit)
        result = run_backtest(df, interval=interval)
        if "error" in result:
            raise HTTPException(status_code=400, detail=result["error"])
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"Backtest error: {str(e)}")
