import React, { useEffect, useState } from "react";
import { fetchMarket } from "../api/client";
import { useWebSocket } from "../hooks/useWebSocket";
import { useTheme } from "../hooks/useTheme";
import PriceTable from "../components/PriceTable";
import { AhpPanel } from "../components/AhpPanel";
import { CoinIcon } from "../components/CoinIcon";
import type { MarketCoin } from "../types";
import styles from "./Dashboard.module.css";

const Dashboard: React.FC = () => {
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCoins, setSelectedCoins] = useState<MarketCoin[]>([]);
  const [showAhp, setShowAhp] = useState(false);
  const { prices, connected } = useWebSocket();
  const { theme, toggleTheme } = useTheme();

  // Compute summary stats from coins data
  const totalVolume = coins.reduce((acc, coin) => acc + (prices[coin.symbol]?.volume ?? coin.volume), 0);
  const topGainer = coins.length > 0 ? coins.reduce((prev, current) => {
    const prevChange = prices[prev.symbol]?.change ?? prev["24h_change"];
    const currChange = prices[current.symbol]?.change ?? current["24h_change"];
    return (currChange > prevChange) ? current : prev;
  }) : null;
  const topChange = topGainer ? (prices[topGainer.symbol]?.change ?? topGainer["24h_change"]) : 0;
  const posCount = coins.filter(c => (prices[c.symbol]?.change ?? c["24h_change"]) > 0).length;
  const marketTrend = coins.length === 0 ? "Trung lập" : posCount > coins.length / 2 ? "Tăng trưởng" : "Suy giảm";

  useEffect(() => {
    fetchMarket()
      .then(setCoins)
      .catch(() => setError("Không thể tải dữ liệu thị trường. Kiểm tra xem backend có đang chạy không?"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className={styles.pageContainer}>
      {/* ── Header ──────────────────────────────────────────── */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <div className={styles.logoSection}>
            <span className={styles.logoIcon}>₿</span>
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

            {/* Connection status indicator */}
            <div className={styles.connectionStatus}>
              <div className={`pulse-indicator ${connected ? "" : "!bg-[var(--accent-red)] !animate-none"}`} />
              {connected ? "Trực tuyến" : "Mất kết nối"}
            </div>
          </div>
        </div>
      </header>

      {/* ── Main content ─────────────────────────────────────── */}
      <main className={styles.mainContent}>
        <div className={styles.contentWrapper}>
          <div className={styles.pageHeader}>
            <h1 className={styles.title}>
              Tổng quan thị trường
            </h1>
            <p className={styles.subtitle}>
              Giá thời gian thực từ Binance · Nhấp vào một đồng coin để xem chi tiết & phân tích
            </p>
          </div>

          {loading && (
            <div className={styles.loadingContainer}>
              <div className="spinner" />
            </div>
          )}

          {error && (
            <div className={styles.errorContainer}>
              ⚠ {error}
            </div>
          )}

          {!loading && !error && (
            <div className={styles.statsGrid}>
              {/* Top stats + market mood */}
              <div className={styles.statsSidebar}>
                <div className={styles.statsCard}>
                  <div className={`${styles.statsIcon} ${styles.statsIconBlue}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 24, height: 24 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  </div>
                  <div className={styles.statsInfo}>
                    <p className={styles.statsLabel}>Khối lượng theo dõi 24h</p>
                    <p className={styles.statsValue}>
                      ${(totalVolume / 1e9).toFixed(2)}B
                    </p>
                  </div>
                </div>

                <div className={styles.statsCard}>
                  <div
                    className={styles.statsIcon}
                    style={{
                      background: topChange >= 0 ? 'var(--accent-green-dim)' : 'var(--accent-red-dim)',
                      color: topChange >= 0 ? 'var(--accent-green)' : 'var(--accent-red)'
                    }}
                  >
                    {topChange >= 0 ? (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 24, height: 24 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941" />
                      </svg>
                    ) : (
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 24, height: 24 }}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6 9 12.75l4.306-4.306a11.95 11.95 0 0 0 5.814 5.518l2.74 1.22m0 0-5.94 2.281m5.94-2.28-2.28-5.941" />
                      </svg>
                    )}
                  </div>
                  <div className={styles.statsInfo}>
                    <p className={styles.statsLabel}>{topChange >= 0 ? "Tăng mạnh nhất" : "Hoạt động tốt nhất"}</p>
                    {topGainer ? (
                      <div className={styles.gainerLabel}>
                        <CoinIcon symbol={topGainer.symbol} size={24} />
                        <p className={styles.statsValue}>
                          {topGainer.symbol.replace("USDT", "")}
                        </p>
                        <span
                          className={styles.gainerChange}
                          style={{ color: topChange >= 0 ? 'var(--accent-green)' : 'var(--accent-red)' }}
                        >
                          {topChange >= 0 ? "+" : ""}{topChange.toFixed(2)}%
                        </span>
                      </div>
                    ) : <p className={styles.statsValue}>—</p>}
                  </div>
                </div>

                <div className={styles.statsCard}>
                  <div
                    className={styles.statsIcon}
                    style={{
                      background: marketTrend === 'Tăng trưởng' ? 'var(--accent-green-dim)' : 'var(--accent-red-dim)',
                      color: marketTrend === 'Tăng trưởng' ? 'var(--accent-green)' : 'var(--accent-red)'
                    }}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" style={{ width: 24, height: 24 }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z" />
                    </svg>
                  </div>
                  <div className={styles.statsInfo}>
                    <p className={styles.statsLabel}>Xu hướng thị trường</p>
                    <p
                      className={styles.statsValueTrend}
                      style={{ color: marketTrend === 'Tăng trưởng' ? 'var(--accent-green)' : 'var(--accent-red)' }}
                    >
                      {marketTrend}
                    </p>
                  </div>
                </div>
              </div>

              {/* Main price table */}
              <div className={styles.mainSection}>
                <div className={styles.tableCard}>
                  <div className={styles.tableHeader}>
                    <div>
                      <h2 className={styles.tableTitle}>
                        Danh sách theo dõi
                      </h2>
                      <p className={styles.tableSubtitle}>
                        Chọn ít nhất 3 đồng coin để chạy sàng lọc đa tiêu chí AHP.
                      </p>
                    </div>
                    {selectedCoins.length >= 3 && (
                      <button
                        onClick={() => setShowAhp(!showAhp)}
                        className="btn-primary"
                        style={{ fontSize: 'var(--fs-xs)' }}
                      >
                        {showAhp ? 'Ẩn phân tích AHP' : `Phân tích ${selectedCoins.length} đồng coin`}
                      </button>
                    )}
                  </div>
                  <div className={styles.tableBody}>
                    <PriceTable coins={coins} prices={prices} onCoinSelect={setSelectedCoins} />
                  </div>
                </div>
              </div>

              {/* AHP Panel - New Row (outside mainSection) */}
              {showAhp && selectedCoins.length >= 3 && (
                <div className={styles.ahpPanelContainer}>
                  <AhpPanel
                    selectedCoins={selectedCoins}
                    onClose={() => setShowAhp(false)}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
