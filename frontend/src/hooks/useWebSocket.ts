/**
 * hooks/useWebSocket.ts - Custom hook for real-time price updates via WebSocket.
 *
 * Connects to ws://localhost:8000/ws/prices, maintains a map of
 * latest prices per symbol, auto-reconnects on disconnect.
 */
import { useState, useEffect, useRef, useCallback } from "react";
import type { PriceUpdate } from "../types";

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:8000/ws/prices";
const RECONNECT_DELAY = 3000;

export interface PriceMap {
  [symbol: string]: PriceUpdate;
}

export function useWebSocket() {
  const [prices, setPrices] = useState<PriceMap>({});
  const [connected, setConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log("[WS] Connected to price stream");
    };

    ws.onmessage = (event) => {
      try {
        const update: PriceUpdate = JSON.parse(event.data);
        if (update.symbol) {
          setPrices((prev) => ({ ...prev, [update.symbol]: update }));
        }
      } catch (e) {
        console.warn("[WS] Failed to parse message:", e);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      console.log(`[WS] Disconnected, reconnecting in ${RECONNECT_DELAY}ms…`);
      reconnectRef.current = setTimeout(connect, RECONNECT_DELAY);
    };

    ws.onerror = (err) => {
      console.error("[WS] Error:", err);
      ws.close();
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
      wsRef.current?.close();
    };
  }, [connect]);

  return { prices, connected };
}
