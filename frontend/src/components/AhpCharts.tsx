import React from 'react';
import Plot from 'react-plotly.js';
import type { AhpCalculationResponse } from '../types';

interface AhpChartsProps {
  ahpResult: AhpCalculationResponse;
}

export const AhpCharts: React.FC<AhpChartsProps> = ({ ahpResult }) => {
  const criteriaNames = ['Điểm kỹ thuật', 'Vốn hóa thị trường', 'Khối lượng 24h', 'Độ biến động'];
  const weights = ahpResult.criteria_result.weights

  const coinSymbols = ahpResult.coin_scores.map(score => score.symbol.replace('USDT', ''));
  const coinScores = ahpResult.coin_scores.map(score => score.score * 100);

  // Prepare radar chart data
  const radarData = ahpResult.coin_scores.slice(0, 5).map((score, index) => {
    const breakdown = ahpResult.coin_breakdown.find(item => item.symbol === score.symbol)

    return {
      type: 'scatterpolar' as const,
      r: criteriaNames.map(name => (breakdown?.details[name]?.local_priority ?? 0) * 100),
      theta: criteriaNames,
      fill: 'toself' as const,
      name: score.symbol.replace('USDT', ''),
      line: { color: `hsl(${index * 60}, 70%, 50%)` },
      fillcolor: `hsla(${index * 60}, 70%, 50%, 0.3)`
    }
  })

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-[color:var(--text-primary)]">
        Trực quan hóa AHP
      </h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Criteria Weights Bar Chart */}
        <div className="glass-card p-4">
          <h4 className="font-semibold mb-3 text-xs text-[color:var(--text-secondary)]">
            Trọng số tiêu chí
          </h4>
          <Plot
            data={[
              {
                type: 'bar',
                x: criteriaNames,
                y: weights.map(w => w * 100),
                marker: {
                  color: 'rgba(16, 185, 129, 0.9)',
                },
                text: weights.map(w => `${(w * 100).toFixed(1)}%`),
                textposition: 'auto',
              },
            ]}
            layout={{
              margin: { t: 20, r: 20, b: 60, l: 40 },
              height: 300,
              xaxis: {
                tickangle: -45,
                tickfont: { color: '#9ca3af' },
              },
              yaxis: {
                title: { text: 'Trọng số (%)' },
                tickfont: { color: '#9ca3af' },
                gridcolor: 'rgba(148,163,184,0.25)',
              },
              paper_bgcolor: 'rgba(0,0,0,0)',
              plot_bgcolor: 'rgba(0,0,0,0)',
              font: { color: '#e5e7eb' },
              autosize: true
            }}
            config={{ displayModeBar: false }}
            className="w-full"
            useResizeHandler={true}
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* Coin Scores Bar Chart */}
        <div className="glass-card p-4">
          <h4 className="font-semibold mb-3 text-xs text-[color:var(--text-secondary)]">
            Điểm số AHP của các đồng coin
          </h4>
          <Plot
            data={[
              {
                type: 'bar',
                x: coinSymbols,
                y: coinScores,
                marker: {
                  color: 'rgba(16, 185, 129, 0.9)',
                },
                text: coinScores.map(score => `${score.toFixed(1)}%`),
                textposition: 'auto',
              },
            ]}
            layout={{
              margin: { t: 20, r: 20, b: 40, l: 40 },
              height: 300,
              xaxis: {
                tickfont: { color: '#9ca3af' },
              },
              yaxis: {
                title: { text:'Điểm AHP (%)'},
                tickfont: { color: '#9ca3af' },
                gridcolor: 'rgba(148,163,184,0.25)',
              },
              paper_bgcolor: 'rgba(0,0,0,0)',
              plot_bgcolor: 'rgba(0,0,0,0)',
              font: { color: '#e5e7eb' },
              autosize: true
            }}
            config={{ displayModeBar: false }}
            className="w-full"
            useResizeHandler={true}
            style={{ width: '100%', height: '100%' }}
          />
        </div>

        {/* Coin Comparison Radar Chart - Span both columns and centered */}
        <div className="glass-card p-4 lg:col-span-2 lg:max-w-4xl lg:mx-auto w-full">
          <h4 className="font-semibold mb-3 text-xs text-[color:var(--text-secondary)]">
            So sánh tiêu chí các đồng coin (top 5)
          </h4>
          <Plot
            data={radarData}
            layout={{
              polar: {
                radialaxis: {
                  visible: true,
                  range: [0, 100],
                  tickfont: { color: '#9ca3af' },
                },
                angularaxis: {
                  tickfont: { color: '#9ca3af' },
                },
              },
              showlegend: true,
              margin: { t: 40, r: 40, b: 40, l: 40 },
              height: 500,
              paper_bgcolor: 'rgba(0,0,0,0)',
              plot_bgcolor: 'rgba(0,0,0,0)',
              font: { color: '#e5e7eb' },
              legend: {
                font: { color: '#e5e7eb' },
                orientation: 'h',
                y: -0.2
              },
              autosize: true
            }}
            config={{ displayModeBar: false }}
            className="w-full"
            useResizeHandler={true}
            style={{ width: '100%', height: '100%' }}
          />
        </div>
      </div>
    </div>
  );
};