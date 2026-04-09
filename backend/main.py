"""
main.py - FastAPI application entry point.

Configures:
  - CORS (allows React dev server on port 5173 / 3000)
  - API router prefix /api
  - WebSocket endpoint /ws/prices
  - Binance price stream background task (starts on app startup)
"""
import asyncio
import logging
import os
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

from routes.market        import router as market_router
from routes.coin          import router as coin_router
from routes.signal        import router as signal_router
from routes.backtest_route import router as backtest_router
from routes.ahp           import router as ahp_router
from websocket_manager    import manager, binance_price_stream

# Configure logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")

CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://localhost:3000,http://127.0.0.1:5173",
    ).split(",")
    if origin.strip()
]
APP_HOST = os.getenv("APP_HOST", "0.0.0.0")
APP_PORT = int(os.getenv("APP_PORT", "8000"))

# ── App instance ────────────────────────────────────────────────────────────
app = FastAPI(
    title="Crypto Dashboard API",
    description="Realtime crypto prices, ML signals and backtest simulation",
    version="1.0.0",
)

# ── CORS middleware ─────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── API routes ──────────────────────────────────────────────────────────────
app.include_router(market_router,   prefix="/api")
app.include_router(coin_router,     prefix="/api")
app.include_router(signal_router,   prefix="/api")
app.include_router(backtest_router, prefix="/api")
app.include_router(ahp_router,      prefix="/api")


# ── WebSocket endpoint ──────────────────────────────────────────────────────
@app.websocket("/ws/prices")
async def websocket_prices(websocket: WebSocket):
    """
    Frontend connects here to receive realtime price updates.
    Each message is a JSON object: {symbol, price, change, volume}.
    """
    await manager.connect(websocket)
    try:
        # Keep connection alive; data flows from binance_price_stream -> manager.broadcast
        while True:
            # Receive any pings from client (optional heartbeat)
            await asyncio.wait_for(websocket.receive_text(), timeout=30)
    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass
    finally:
        manager.disconnect(websocket)


# ── Startup: launch Binance price stream as a background task ───────────────
@app.on_event("startup")
async def startup_event():
    asyncio.create_task(binance_price_stream())
    logging.info("[App] Binance price stream background task started.")


# ── Health check ────────────────────────────────────────────────────────────
@app.get("/health")
async def health():
    return {"status": "ok", "clients": len(manager.active_connections)}


# ── Dev runner ──────────────────────────────────────────────────────────────
if __name__ == "__main__":
    uvicorn.run("main:app", host=APP_HOST, port=APP_PORT, reload=True)
