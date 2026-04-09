import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { fetchCoinDetail } from "../api/client";
import { useWebSocket } from "../hooks/useWebSocket";
import { useTheme } from "../hooks/useTheme";
import { CoinIcon } from "../components/CoinIcon";
import CandlestickChart from "../components/CandlestickChart";
import SignalPanel from "../components/SignalPanel";
import BacktestPanel from "../components/BacktestPanel";
import type { CoinDetail as CoinDetailType } from "../types";
import styles from "./CoinDetail.module.css";

const TIMEFRAMES = [
  { label: "1D", interval: "5m", limit: 1000, viewDuration: 24 * 60 * 60 * 1000 },
  { label: "1W", interval: "15m", limit: 1000, viewDuration: 7 * 24 * 60 * 60 * 1000 },
  { label: "1M", interval: "1h", limit: 1000, viewDuration: 30 * 24 * 60 * 60 * 1000 },
  { label: "3M", interval: "4h", limit: 1000, viewDuration: 90 * 24 * 60 * 60 * 1000 },
  { label: "1Y", interval: "1d", limit: 1000, viewDuration: 365 * 24 * 60 * 60 * 1000 },
];

const CoinDetail: React.FC = () => {
  const { symbol = "BTCUSDT" } = useParams<{ symbol: string }>();
  const [detail, setDetail] = useState<CoinDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tf, setTf] = useState(TIMEFRAMES[0]);
  const { prices, connected } = useWebSocket();
  const { theme, toggleTheme } = useTheme();

  const livePrice = prices[symbol]?.price ?? detail?.latest_price;
  const liveChange = prices[symbol]?.change ?? detail?.["24h_change"] ?? 0;
  const isPos = liveChange >= 0;

  useEffect(() => {
    setLoading(true);
    setDetail(null);
    fetchCoinDetail(symbol, tf.interval, tf.limit)
      .then(setDetail)
      .catch(() => setError("Không thể tải dữ liệu đồng coin."))
      .finally(() => setLoading(false));
  }, [symbol, tf]);

  return (
    <div className={styles.pageContainer}>
      {/* ── Header ─────────────────────────────────────────── */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.leftSection}>
            <Link
              to="/"
              className={styles.backLink}
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 16, height: 16 }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
              </svg>
              Quay lại
            </Link>
            <span className={styles.logoText}>
              AHP Trading
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "var(--sp-4)" }}>
            <button 
              onClick={toggleTheme} 
              className="btn-primary" 
              style={{ padding: "var(--sp-2)", borderRadius: "var(--r-full)", background: "var(--bg-surface)", color: "var(--text-primary)", border: "1px solid var(--border-default)", boxShadow: "none" }}
              aria-label="Toggle Theme"
            >
              {theme === "dark" ? (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 20, height: 20 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-2.259 1.591-1.591M3 12h2.25m.386-4.773 1.591 1.591M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 20, height: 20 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z" />
                </svg>
              )}
            </button>

            <div className={styles.connectionStatus}>
              <div className={`pulse-indicator ${connected ? "" : "!bg-[var(--accent-red)] !animate-none"}`} />
              {connected ? "Trực tuyến" : "Mất kết nối"}
            </div>
          </div>
        </div>
      </header>

      <main className={styles.mainContent}>
        <div className={styles.contentWrapper}>
          {loading && (
            <div className={styles.loadingWrapper}><div className="spinner" /></div>
          )}
          {error && (
            <div className={styles.errorWrapper}>⚠ {error}</div>
          )}

          {detail && !loading && (
            <div className={styles.detailGrid}>
              {/* ── Price header ─────────────────────────────── */}
              <div className={styles.priceHeader}>
                <div className={styles.coinInfo}>
                  <CoinIcon symbol={symbol} size={48} className={styles.coinIcon} />
                  <div className={styles.coinTitle}>
                    <h1 className={styles.coinSymbolRaw}>{symbol}</h1>
                    <p className={styles.coinSymbolPair}>{symbol.replace("USDT", "")} / USDT</p>
                  </div>
                </div>

                <div className={styles.priceSection}>
                  <p className={styles.priceValue}>
                    ${livePrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) ?? "—"}
                  </p>
                  <p className={styles.priceChange} style={{ color: isPos ? "var(--accent-green)" : "var(--accent-red)" }}>
                    {isPos ? "▲" : "▼"} {Math.abs(liveChange).toFixed(2)}% (24h)
                  </p>
                </div>

                <div className={styles.volumeSection}>
                  <p className={styles.volumeLabel}>Khối lượng (24h)</p>
                  <p className={styles.volumeValue}>
                    ${(detail.volume / 1e6).toFixed(2)}M
                  </p>
                </div>
              </div>

              {/* ── Candlestick chart ─────────────────────────── */}
              <div className={styles.chartSection}>
                <div className={styles.chartHeader}>
                  <h2 className={styles.chartTitle}>📉 Biểu đồ giá</h2>
                  <div className={styles.timeframeSelector}>
                    {TIMEFRAMES.map((t) => (
                      <button
                        key={t.label}
                        onClick={() => setTf(t)}
                        className={`${styles.tfButton} ${tf.label === t.label ? styles.tfButtonActive : ""}`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={styles.chartWrapper}>
                  {loading ? (
                    <div className={styles.chartLoadingOverlay}>
                      <div className="spinner" />
                    </div>
                  ) : (
                    <div style={{ position: 'absolute', inset: 0 }}>
                      <CandlestickChart
                        candles={detail.candlestick_data}
                        symbol={symbol}
                        livePrice={prices[symbol]?.price}
                        revision={tf.label}
                        viewDuration={tf.viewDuration}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* ── Signal panel ──────────────────────────────── */}
              <div className={styles.signalSection}>
                <SignalPanel symbol={symbol} />
              </div>

              {/* ── Backtest panel ────────────────────────────── */}
              <div className={styles.backtestSection}>
                <BacktestPanel symbol={symbol} />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CoinDetail;
