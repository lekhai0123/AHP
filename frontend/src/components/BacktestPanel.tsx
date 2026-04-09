/**
 * components/BacktestPanel.tsx
 * Controls panel for running backtest simulation.
 * Lets user select interval, limit, then renders BacktestCharts.
 */
import React, { useState } from "react";
import { fetchBacktest } from "../api/client";
import type { BacktestResult } from "../types";
import BacktestCharts from "./BacktestCharts";
import styles from "./BacktestPanel.module.css";

interface Props {
  symbol: string;
}

const INTERVALS = ["1m", "5m", "15m", "1h", "1d"];
const LIMITS = [100, 200, 500, 1000];

const MetricCard: React.FC<{ label: string; value: string; color?: string }> = ({ label, value, color }) => (
  <div className={styles.metricCard}>
    <p className={styles.metricLabel}>{label}</p>
    <p className={styles.metricValue} style={{ color: color || "var(--text-primary)" }}>{value}</p>
  </div>
);

const BacktestPanel: React.FC<Props> = ({ symbol }) => {
  const [interval, setInterval] = useState("1h");
  const [limit, setLimit] = useState(200);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const runSimulation = async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const data = await fetchBacktest(symbol, interval, limit)

      if ("error" in data) {
        setError(data.error)
        return
      }

      setResult(data)
    } catch {
      setError("Backtest thất bại. Backend có thể vẫn đang tải hoặc API Binance không khả dụng.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.container}>
      {/* ── Controls ─────────────────────────────────────────── */}
      <div className={styles.card}>
        <h3 className={styles.title}>🔬 Mô phỏng Backtest</h3>

        <div className={styles.controls}>
          {/* Interval selector */}
          <div className={styles.controlGroup}>
            <label className={styles.label}>Khung thời gian</label>
            <div className={styles.buttonGroup}>
              {INTERVALS.map((iv) => (
                <button
                  key={iv}
                  onClick={() => setInterval(iv)}
                  className={`${styles.selectorButton} ${interval === iv ? styles.selectorButtonActive : ""}`}
                >
                  {iv}
                </button>
              ))}
            </div>
          </div>

          {/* Limit selector */}
          <div className={styles.controlGroup}>
            <label className={styles.label}>Số lượng dữ liệu</label>
            <div className={styles.buttonGroup}>
              {LIMITS.map((lim) => (
                <button
                  key={lim}
                  onClick={() => setLimit(lim)}
                  className={`${styles.selectorButton} ${limit === lim ? styles.selectorButtonActive : ""}`}
                >
                  {lim}
                </button>
              ))}
            </div>
          </div>

          {/* Run button */}
          <button
            onClick={runSimulation}
            disabled={loading}
            className="btn-primary"
            style={{ fontSize: 13, height: 36, padding: '0 20px' }}
          >
            {loading ? "⏳ Đang chạy..." : "▶ Chạy mô phỏng"}
          </button>
        </div>
      </div>

      {error && (
        <div className={styles.errorBox}>
          {error}
        </div>
      )}

      {loading && (
        <div className={`${styles.card} ${styles.loadingBox}`}>
          <div className="spinner" />
          <p className={styles.loadingText}>Đang chạy mô phỏng backtest...</p>
        </div>
      )}

      {/* ── Metrics Summary ───────────────────────────────────── */}
      {result && !loading && (
        <>
          <div className={styles.metricsGrid}>
            <MetricCard
              label="Tổng lợi nhuận"
              value={`${result.total_return_pct > 0 ? "+" : ""}${result.total_return_pct.toFixed(2)}%`}
              color={result.total_return_pct >= 0 ? "var(--accent-emerald)" : "var(--accent-rose)"}
            />
            <MetricCard
              label="Tỷ số Sharpe"
              value={result.sharpe_ratio.toFixed(2)}
              color={result.sharpe_ratio > 1 ? "var(--accent-emerald)" : result.sharpe_ratio > 0 ? "var(--accent-amber)" : "var(--accent-rose)"}
            />
            <MetricCard
              label="Sụt giảm tối đa"
              value={`${result.max_drawdown_pct.toFixed(2)}%`}
              color="var(--accent-rose)"
            />
            <MetricCard
              label="Tỷ lệ thắng"
              value={`${result.win_rate.toFixed(1)}%`}
              color={result.win_rate > 50 ? "var(--accent-emerald)" : "var(--accent-amber)"}
            />
            <MetricCard label="Tổng số lệnh" value={String(result.total_trades)} />
            <MetricCard label="Thắng trung bình" value={`$${result.avg_win.toFixed(2)}`} color="var(--accent-emerald)" />
            <MetricCard label="Thua trung bình" value={`$${result.avg_loss.toFixed(2)}`} color="var(--accent-rose)" />
            <MetricCard label="Hệ số lợi nhuận" value={result.profit_factor.toFixed(2)}
              color={result.profit_factor > 1 ? "var(--accent-emerald)" : "var(--accent-rose)"}
            />
          </div>

          {/* Charts */}
          <BacktestCharts result={result} />
        </>
      )}
    </div>
  );
};

export default BacktestPanel;
