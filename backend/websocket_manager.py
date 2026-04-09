"""
websocket_manager.py - WebSocket connection manager + Binance price stream relay.

Two main responsibilities:
 1. ConnectionManager: tracks all connected frontend WebSocket clients and
    broadcasts messages to all of them.
 2. binance_price_stream(): background coroutine that connects to Binance's
    combined mini-ticker WebSocket stream and relays data to all frontend clients.
"""
import asyncio
import json
import logging
import websockets
from fastapi import WebSocket, WebSocketDisconnect

from config import TRACKED_SYMBOLS, BINANCE_WS_BASE

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages a pool of active frontend WebSocket connections."""

    def __init__(self):
        self.active_connections = []

    async def connect(self, websocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info("[WS] Client connected. Total: %d", len(self.active_connections))

    def disconnect(self, websocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info("[WS] Client disconnected. Total: %d", len(self.active_connections))

    async def broadcast(self, message):
        """Send a message to all connected clients, removing dead connections."""
        dead = []
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception:
                dead.append(connection)
        for d in dead:
            self.active_connections.remove(d)


# Singleton instance used across the app
manager = ConnectionManager()


async def binance_price_stream():
    """
    Background task: connect to Binance combined stream and broadcast to clients.
    Reconnects automatically on error with exponential backoff.
    """
    # Build stream URL
    streams = "/".join("{}@miniTicker".format(s.lower()) for s in TRACKED_SYMBOLS)
    url = "{}/stream?streams={}".format(BINANCE_WS_BASE, streams)

    retry_delay = 1.0
    while True:
        try:
            logger.info("[WS] Connecting to Binance stream: %s", url)
            async with websockets.connect(url, ping_interval=20) as ws:
                retry_delay = 1.0
                async for raw_msg in ws:
                    data = json.loads(raw_msg)
                    ticker = data.get("data", {})

                    open_price = float(ticker.get("o", 0))
                    close_price = float(ticker.get("c", 0))
                    change_pct = 0.0
                    if open_price > 0:
                        change_pct = ((close_price - open_price) / open_price) * 100

                    # Normalize to our format
                    payload = {
                        "symbol": ticker.get("s", ""),
                        "price":  close_price,
                        "change": change_pct,
                        "volume": float(ticker.get("q", 0)),
                    }

                    if manager.active_connections:
                        await manager.broadcast(json.dumps(payload))

        except Exception as e:
            logger.warning("[WS] Binance stream error: %s. Reconnecting in %ss...", e, retry_delay)
            await asyncio.sleep(retry_delay)
            retry_delay = min(retry_delay * 2, 30)
