import React from 'react'
import type { AhpCoinScore, AhpCoinData, AhpCoinBreakdown, AhpCriteria } from '../types'
import styles from './AhpPanel.module.css'

interface AhpRankingProps {
  coinScores: AhpCoinScore[]
  coinData: AhpCoinData[]
  coinBreakdown: AhpCoinBreakdown[]
  criteria: AhpCriteria[]
}

export const AhpRanking: React.FC<AhpRankingProps> = ({
  coinScores,
  coinData,
  coinBreakdown,
  criteria
}) => {
  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return '🥇'
      case 2:
        return '🥈'
      case 3:
        return '🥉'
      default:
        return `#${rank}`
    }
  }

  const getScoreClass = (score: number) => {
    if (score >= 0.8) return styles.textEmerald
    if (score >= 0.6) return styles.textAmber
    return styles.textRose
  }

  const getCoinDataItem = (symbol: string) => {
    return coinData.find(c => c.symbol === symbol)
  }

  const getBreakdown = (symbol: string) => {
    return coinBreakdown.find(item => item.symbol === symbol)
  }

  const formatBillions = (value: number) => `$${(value / 1e9).toFixed(1)}B`
  const formatMillions = (value: number) => `$${(value / 1e6).toFixed(1)}M`
  const formatPercent = (value: number) => `${(value * 100).toFixed(2)}%`

  if (!coinScores.length) {
    return (
      <div className={styles.matrixCard}>
        <h3 className={styles.matrixTitle}>
          Bảng xếp hạng
        </h3>
        <p className={styles.statLabel}>Không có dữ liệu xếp hạng.</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Top recommendation */}
      <div className={styles.matrixCard}>
        <h4 className={styles.matrixTitle}>
          Đề xuất hàng đầu
        </h4>
        <p className={styles.statLabel}>
          Dựa trên phân tích AHP,&nbsp;
          <span className={styles.textPrimary} style={{ fontWeight: 600 }}>
            {coinScores[0]?.symbol.replace('USDT', '')}
          </span>
          &nbsp;đạt điểm cao nhất với&nbsp;
          <span className={`${styles.mono} ${styles.textEmerald}`}>
            {formatPercent(coinScores[0]?.score ?? 0)}
          </span>
          .
        </p>
      </div>

      {/* Main ranking table (simplified) */}
      <div className={styles.matrixCard}>
        <h3 className={styles.matrixTitle}>
          Bảng xếp hạng
        </h3>
        <div className={styles.tableContainer}>
          <table className={styles.ahpTable}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Hạng</th>
                <th style={{ textAlign: 'left' }}>Đồng coin</th>
                <th style={{ textAlign: 'right' }}>Tổng điểm AHP</th>
                <th style={{ textAlign: 'right' }}>Điểm kỹ thuật</th>
                <th style={{ textAlign: 'right' }}>Vốn hóa</th>
                <th style={{ textAlign: 'right' }}>Khối lượng 24h</th>
              </tr>
            </thead>
            <tbody>
              {coinScores.map(score => {
                const coinDataItem = getCoinDataItem(score.symbol)

                return (
                  <tr key={score.symbol}>
                    <td style={{ textAlign: 'left', fontWeight: 600 }}>
                      <span>{getRankIcon(score.rank)}</span>
                    </td>
                    <td className={styles.textPrimary} style={{ fontWeight: 600 }}>
                      {score.symbol.replace('USDT', '')}
                    </td>
                    <td
                      className={`${styles.mono} ${getScoreClass(score.score)}`}
                      style={{ textAlign: 'right', fontWeight: 600 }}
                    >
                      {formatPercent(score.score)}
                    </td>
                    <td className={styles.mono} style={{ textAlign: 'right' }}>
                      {coinDataItem ? coinDataItem.tech_score.toFixed(1) : 'N/A'}
                    </td>
                    <td className={styles.mono} style={{ textAlign: 'right' }}>
                      {coinDataItem ? formatBillions(coinDataItem.market_cap) : 'N/A'}
                    </td>
                    <td className={styles.mono} style={{ textAlign: 'right' }}>
                      {coinDataItem ? formatMillions(coinDataItem.volume_24h) : 'N/A'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Advanced breakdown in expandable section */}
      <details className={styles.accordion}>
        <summary className={styles.accordionSummary}>
          <div className="flex items-center justify-between gap-3 w-full">
            <div>
              <h4 className={styles.matrixTitle} style={{ marginBottom: 0 }}>
                Phân tích chi tiết
              </h4>
              <p className={styles.statLabel} style={{ marginTop: 4, fontSize: 11 }}>
                Ưu tiên địa phương theo từng tiêu chí và điểm trọng số được sử dụng để tính tổng điểm AHP.
              </p>
            </div>
            <span className={styles.badge} style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
              Mở rộng
            </span>
          </div>
        </summary>

        <div className={styles.content}>
          {/* Local priorities table */}
          <div className={styles.matrixCard} style={{ background: 'var(--bg-elevated)' }}>
            <h5 className={styles.matrixTitle} style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Trọng số phương án theo từng tiêu chí
            </h5>
            <div className={styles.tableContainer}>
              <table className={styles.ahpTable}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Đồng coin</th>
                    {criteria.map(criterion => (
                      <th
                        key={criterion.name}
                        style={{ textAlign: 'center' }}
                      >
                        {criterion.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {coinScores.map(score => {
                    const breakdown = getBreakdown(score.symbol)

                    return (
                      <tr key={score.symbol}>
                        <td className={styles.textPrimary} style={{ fontWeight: 500 }}>
                          {score.symbol.replace('USDT', '')}
                        </td>
                        {criteria.map(criterion => {
                          const localPriority =
                            breakdown?.details[criterion.name]?.local_priority ?? 0
                          return (
                            <td
                              key={criterion.name}
                              className={styles.mono}
                              style={{ textAlign: 'center' }}
                            >
                              {formatPercent(localPriority)}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Weighted scores table */}
          <div className={styles.matrixCard} style={{ background: 'var(--bg-elevated)' }}>
            <h5 className={styles.matrixTitle} style={{ fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Tổng điểm trọng số (Tiêu chí × Phương án)
            </h5>
            <div className={styles.tableContainer}>
              <table className={styles.ahpTable}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left' }}>Đồng coin</th>
                    {criteria.map(criterion => (
                      <th
                        key={criterion.name}
                        style={{ textAlign: 'center' }}
                      >
                        {criterion.name}
                      </th>
                    ))}
                    <th style={{ textAlign: 'center' }}>Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {coinScores.map(score => {
                    const breakdown = getBreakdown(score.symbol)

                    return (
                      <tr key={score.symbol}>
                        <td className={styles.textPrimary} style={{ fontWeight: 500 }}>
                          {score.symbol.replace('USDT', '')}
                        </td>

                        {criteria.map(criterion => {
                          const weightedScore =
                            breakdown?.details[criterion.name]?.weighted_score ?? 0
                          return (
                            <td
                              key={criterion.name}
                              className={`${styles.mono} ${styles.textEmerald}`}
                              style={{ textAlign: 'center' }}
                            >
                              {formatPercent(weightedScore)}
                            </td>
                          );
                        })}

                        <td className={`${styles.mono} ${styles.textPrimary}`} style={{ textAlign: 'center', fontWeight: 600 }}>
                          {formatPercent(score.score)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}