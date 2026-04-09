import React from "react";
import Plot from "react-plotly.js";
import type { BacktestResult } from "../types";
import styles from "./BacktestCharts.module.css";

interface Props {
  result: BacktestResult;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyData = any;

const DARK_LAYOUT = {
  paper_bgcolor: "transparent",
  plot_bgcolor: "transparent",
  font: { color: "var(--text-muted)", family: "Inter, sans-serif", size: 11 },
  margin: { l: 55, r: 20, t: 30, b: 40 },
};

const AXIS_STYLE = {
  gridcolor: "rgba(255, 255, 255, 0.03)",
  linecolor: "rgba(255, 255, 255, 0.1)",
  color: "var(--text-muted)",
};

const BacktestCharts: React.FC<Props> = ({ result }) => {
  const { equity_curve, price_signals, returns_distribution, confusion_matrix, feature_importance } = result;

  return (
    <div className={styles.container}>

      {/* ── 1. Equity Curve ───────────────────────────────────── */}
      <div className={styles.chartCard}>
        <h4 className={styles.chartTitle}>📈 Đường cong vốn (so với Mua &amp; Giữ)</h4>
        <Plot
          data={[
            {
              type: "scatter",
              x: equity_curve.timestamps,
              y: equity_curve.portfolio_value,
              name: "Chiến thuật",
              line: { color: "#6366f1", width: 2 },
              fill: "tozeroy",
              fillcolor: "rgba(99, 102, 241, 0.05)",
            },
            {
              type: "scatter",
              x: equity_curve.timestamps,
              y: equity_curve.market_value,
              name: "Mua & Giữ",
              line: { color: "var(--text-muted)", width: 1.5, dash: "dot" },
            },
          ] as AnyData[]}
          layout={{
            ...DARK_LAYOUT,
            xaxis: { ...AXIS_STYLE, type: "date" },
            yaxis: { ...AXIS_STYLE, tickprefix: "$", tickformat: ",.0f" },
            legend: { x: 0, y: 1.1, orientation: "h", font: { color: "var(--text-muted)" } },
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%", height: "280px" }}
          useResizeHandler
        />
      </div>

      {/* ── 2. Price + Buy/Sell signals ───────────────────────── */}
      <div className={styles.chartCard}>
        <h4 className={styles.chartTitle}>🎯 Giá &amp; Tín hiệu giao dịch</h4>
        <Plot
          data={[
            {
              type: "scatter",
              x: price_signals.timestamps,
              y: price_signals.close,
              name: "Giá",
              line: { color: "var(--text-muted)", width: 1.5 },
            },
            {
              type: "scatter",
              x: price_signals.buy_timestamps,
              y: price_signals.buy_prices,
              mode: "markers",
              name: "MỞ LONG",
              marker: { color: "var(--accent-emerald)", symbol: "triangle-up", size: 10 },
            },
            {
              type: "scatter",
              x: price_signals.sell_timestamps,
              y: price_signals.sell_prices,
              mode: "markers",
              name: "ĐÓNG LONG",
              marker: { color: "var(--accent-rose)", symbol: "triangle-down", size: 10 },
            },
          ] as AnyData[]}
          layout={{
            ...DARK_LAYOUT,
            xaxis: { ...AXIS_STYLE, type: "date" },
            yaxis: { ...AXIS_STYLE, tickformat: ",.0f" },
            legend: { x: 0, y: 1.1, orientation: "h", font: { color: "var(--text-muted)" } },
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%", height: "280px" }}
          useResizeHandler
        />
      </div>

      {/* ── 3. Returns distribution ───────────────────────────── */}
      <div className={styles.chartCard}>
        <h4 className={styles.chartTitle}>📊 Phân bổ lợi nhuận chiến thuật</h4>
        <Plot
          data={[
            {
              type: "histogram",
              x: returns_distribution,
              nbinsx: 50,
              name: "Lợi nhuận",
              marker: { color: "var(--accent-blue)", opacity: 0.75 },
            } as AnyData,
          ]}
          layout={{
            ...DARK_LAYOUT,
            xaxis: { ...AXIS_STYLE, title: { text: "Lợi nhuận mỗi nến", font: { color: "var(--text-muted)" } } },
            yaxis: { ...AXIS_STYLE, title: { text: "Tần suất", font: { color: "var(--text-muted)" } } },
            shapes: [{
              type: "line", x0: 0, x1: 0, yref: "paper" as const, y0: 0, y1: 1,
              line: { color: "var(--accent-amber)", width: 1.5, dash: "dash" },
            }],
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%", height: "260px" }}
          useResizeHandler
        />
      </div>

      {/* ── 4. Confusion Matrix ───────────────────────────────── */}
      <div className={styles.chartCard}>
        <h4 className={styles.chartTitle}>🔀 Ma trận nhầm lẫn</h4>
        <Plot
          data={[
            {
              type: "heatmap",
              z: confusion_matrix,
              x: ["Dự đoán Giảm", "Dự đoán Tăng"],
              y: ["Thực tế Giảm", "Thực tế Tăng"],
              colorscale: "Blues",
              showscale: true,
            } as AnyData,
          ]}
          layout={{
            ...DARK_LAYOUT,
            margin: { l: 100, r: 20, t: 20, b: 60 },
            annotations: confusion_matrix.flatMap((row, i) =>
              row.map((val, j) => ({
                x: ["Dự đoán Giảm", "Dự đoán Tăng"][j],
                y: ["Thực tế Giảm", "Thực tế Tăng"][i],
                text: String(val),
                showarrow: false,
                font: { size: 16, color: "var(--text-primary)" },
              }))
            ),
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%", height: "280px" }}
          useResizeHandler
        />
      </div>

      {/* ── 5. Feature Importance ────────────────────────────── */}
      <div className={styles.chartCard}>
        <h4 className={styles.chartTitle}>⭐ Tầm quan trọng của tính năng</h4>
        <Plot
          data={[
            {
              type: "bar",
              orientation: "h",
              x: feature_importance.map((f) => f.importance),
              y: feature_importance.map((f) => f.feature),
              marker: { color: "var(--accent-cyan)" },
              text: feature_importance.map((f) => `${(f.importance * 100).toFixed(1)}%`),
              textposition: "outside",
            } as AnyData,
          ]}
          layout={{
            ...DARK_LAYOUT,
            margin: { l: 160, r: 60, t: 10, b: 30 },
            xaxis: { ...AXIS_STYLE, tickformat: ".0%" },
            yaxis: { ...AXIS_STYLE, automargin: true },
          }}
          config={{ displayModeBar: false, responsive: true }}
          style={{ width: "100%", height: "280px" }}
          useResizeHandler
        />
      </div>
    </div>
  );
};

export default React.memo(BacktestCharts);
