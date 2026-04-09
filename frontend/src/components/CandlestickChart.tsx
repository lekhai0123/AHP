import React, { useState, useEffect, useMemo } from "react";
import Plot from "react-plotly.js";
import type { Candle } from "../types";

interface Props {
  candles: Candle[];
  symbol: string;
  livePrice?: number;
  revision?: string;
  viewDuration?: number;
}

const CandlestickChart: React.FC<Props> = ({ candles, symbol, livePrice, revision, viewDuration }) => {
  const [localCandles, setLocalCandles] = useState<Candle[]>([]);
  const [xRange, setXRange] = useState<[string, string] | undefined>(undefined);

  // Sync with prop changes
  useEffect(() => {
    setLocalCandles(candles);
    
    if (candles.length > 0 && viewDuration) {
      const lastTime = new Date(candles[candles.length - 1].time).getTime();
      const startTime = lastTime - viewDuration;
      
      setXRange([
        new Date(startTime).toISOString(),
        new Date(lastTime).toISOString()
      ]);
    } else {
      setXRange(undefined);
    }
  }, [candles, viewDuration, revision]);

  // Update last candle dynamically
  useEffect(() => {
    if (livePrice && localCandles.length > 0) {
      setLocalCandles((prev) => {
        const lastIdx = prev.length - 1;
        const last = prev[lastIdx];
        if (last.close === livePrice) return prev; 

        const newCandles = [...prev];
        newCandles[lastIdx] = {
          ...last,
          close: livePrice,
          high: Math.max(last.high, livePrice),
          low: Math.min(last.low, livePrice),
        };
        return newCandles;
      });
    }
  }, [livePrice]);

  const { times, opens, highs, lows, closes, vols } = useMemo(() => {
    return {
      times: localCandles.map((c) => c.time),
      opens: localCandles.map((c) => c.open),
      highs: localCandles.map((c) => c.high),
      lows: localCandles.map((c) => c.low),
      closes: localCandles.map((c) => c.close),
      vols: localCandles.map((c) => c.volume),
    };
  }, [localCandles]);

  return (
    <Plot
      data={[
        {
          type: "candlestick" as any,
          x: times,
          open: opens,
          high: highs,
          low: lows,
          close: closes,
          name: symbol,
          increasing: { line: { color: "var(--accent-emerald)" }, fillcolor: "var(--accent-emerald)" },
          decreasing: { line: { color: "var(--accent-rose)" }, fillcolor: "var(--accent-rose)" },
          yaxis: "y",
        } as any,
        {
          type: "bar",
          x: times,
          y: vols,
          name: "Khối lượng",
          marker: {
            color: closes.map((c, i) =>
              i === 0 ? "rgba(59, 130, 246, 0.2)" : c >= opens[i] ? "rgba(16, 185, 129, 0.2)" : "rgba(244, 63, 94, 0.2)"
            ),
          },
          yaxis: "y2",
          showlegend: false,
        },
      ]}
      layout={{
        uirevision: revision || 'true',
        autosize: true,
        paper_bgcolor: "transparent",
        plot_bgcolor:  "transparent",
        font: { color: "var(--text-muted)", family: "Inter, sans-serif", size: 12 },
        margin: { l: 55, r: 20, t: 10, b: 40 },
        xaxis: {
          range: xRange,
          rangeslider: { visible: false },
          gridcolor: "rgba(255, 255, 255, 0.03)",
          linecolor: "rgba(255, 255, 255, 0.1)",
          color: "var(--text-muted)",
          type: "date",
          fixedrange: false,
        },
        yaxis: {
          gridcolor: "rgba(255, 255, 255, 0.03)",
          linecolor: "rgba(255, 255, 255, 0.1)",
          color: "var(--text-muted)",
          domain: [0.25, 1],
          tickformat: ",.0f",
          fixedrange: false,
        },
        yaxis2: {
          domain: [0, 0.2],
          color: "var(--text-muted)",
          showgrid: false,
          linecolor: "rgba(255, 255, 255, 0.1)",
        },
        legend: { x: 0, y: 1.05, orientation: "h", font: { color: "var(--text-muted)" } },
      }}
      config={{ displayModeBar: true, scrollZoom: true, responsive: true }}
      style={{ width: "100%", height: "100%" }}
      useResizeHandler
    />
  );
};

export default React.memo(CandlestickChart);
