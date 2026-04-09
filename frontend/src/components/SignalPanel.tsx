import React, { useState, useCallback } from "react"
import { fetchSignal } from "../api/client"
import type { SignalResponse } from "../types"
import styles from "./SignalPanel.module.css"

interface Props {
  symbol: string
}

const SignalPanel: React.FC<Props> = ({ symbol }) => {
  const [signal, setSignal] = useState<SignalResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadSignal = useCallback(async () => {
    setLoading(true)
    setError(null)
    setSignal(null)
    try {
      const data = await fetchSignal(symbol)
      setSignal(data)
    } catch {
      setError("Không thể tải tín hiệu. Vui lòng thử lại.")
    } finally {
      setLoading(false)
    }
  }, [symbol])

  const getBadgeClass = (pred: string) => {
    if (pred === "BUY") return styles.badgeBuy
    return styles.badgeHold
  }

  const getPredictionLabel = (pred: string) => {
    if (pred === "BUY") return "MUA"
    return "QUAN SÁT"
  }

  const getTrendClass = (trend: string) => {
    if (trend === "BULLISH") return styles.trendBullish
    if (trend === "BEARISH") return styles.trendBearish
    return styles.trendSideways
  }

  const confidenceColor =
    signal?.prediction === "BUY"
      ? signal.confidence > 0.65
        ? "var(--accent-emerald)"
        : "var(--accent-amber)"
      : "var(--text-muted)"

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.title}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={styles.titleIcon}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
          </svg>
          Tín hiệu AI
        </h3>
        <button
          onClick={loadSignal}
          disabled={loading}
          className="btn-primary"
          style={{ fontSize: 12, height: 32, padding: "0 16px" }}
        >
          {loading ? "Đang phân tích..." : "Lấy tín hiệu"}
        </button>
      </div>

      <div className={styles.content}>
        {error && (
          <div className={styles.errorBox}>
            {error}
          </div>
        )}

        {!signal && !loading && !error && (
          <p className={styles.placeholder}>
            Nhấp vào "Lấy tín hiệu" để xem gợi ý hành động hiện tại từ mô hình.
          </p>
        )}

        {loading && (
          <div className={styles.loading}>
            <div className="spinner" />
          </div>
        )}

        {signal && !loading && (
          <div className={styles.signalInfo}>
            <div className={styles.predictionBox}>
              <span className={`${styles.badge} ${getBadgeClass(signal.prediction)}`}>
                {getPredictionLabel(signal.prediction)}
              </span>
              <span className={styles.symbolLabel}>
                {symbol}
              </span>
            </div>

            <div className={styles.confidenceContainer}>
              <div className={styles.confidenceHeader}>
                <span className={styles.confidenceLabel}>Độ tin cậy</span>
                <span
                  className={styles.confidenceValue}
                  style={{ color: confidenceColor }}
                >
                  {(signal.confidence * 100).toFixed(1)}%
                </span>
              </div>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{
                    width: `${(signal.confidence * 100).toFixed(1)}%`,
                    background: confidenceColor,
                  }}
                />
              </div>
            </div>

            <div className={styles.grid}>
              <div className={styles.gridItem}>
                <p className={styles.gridItemLabel}>Vùng vào lệnh</p>
                <p className={styles.gridItemValue}>
                  ${signal.entry_zone[0].toLocaleString()}
                  <span style={{ fontSize: 10, color: "var(--text-muted)", margin: "0 4px" }}>–</span>
                  ${signal.entry_zone[1].toLocaleString()}
                </p>
              </div>

              <div className={styles.gridItem} style={{ borderColor: "rgba(16, 185, 129, 0.2)", background: "rgba(16, 185, 129, 0.05)" }}>
                <p className={styles.gridItemLabel}>Chốt lời (TP)</p>
                <p className={styles.gridItemValue} style={{ color: "var(--accent-emerald)" }}>
                  {signal.take_profit > 0 ? `$${signal.take_profit.toLocaleString()}` : "—"}
                </p>
              </div>

              <div className={styles.gridItem} style={{ borderColor: "rgba(244, 63, 94, 0.2)", background: "rgba(244, 63, 94, 0.05)" }}>
                <p className={styles.gridItemLabel}>Dừng lỗ (SL)</p>
                <p className={styles.gridItemValue} style={{ color: "var(--accent-rose)" }}>
                  {signal.stop_loss > 0 ? `$${signal.stop_loss.toLocaleString()}` : "—"}
                </p>
              </div>
            </div>

            <div className={styles.insightCard}>
              <div className={styles.insightAccent}></div>
              <div className={styles.insightHeader}>
                <div className={styles.insightTitleBox}>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ width: 14, height: 14 }}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                  </svg>
                  <span className={styles.insightTitle}>Phân tích AI</span>
                </div>
                <span className={`${styles.trendBadge} ${getTrendClass(signal.trend)}`}>
                  {signal.trend}
                </span>
              </div>
              <p className={styles.adviceText}>
                {signal.advice}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SignalPanel