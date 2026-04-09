import React from 'react'
import type { AhpCriteria, AhpMatrixResult } from '../types'
import styles from './AhpPanel.module.css'

interface AhpMatrixProps {
  ahpResult: AhpMatrixResult
  criteria: AhpCriteria[]
}

const formatValue = (value: number) => {
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(4).replace(/\.?0+$/, '')
}

export const AhpMatrix: React.FC<AhpMatrixProps> = ({ ahpResult, criteria }) => {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <div className={`${styles.matrixCard} xl:col-span-2`}>
        <h3 className={styles.matrixTitle}>
          Ma trận tiêu chí
        </h3>

        <div className={styles.tableContainer}>
          <table className={styles.ahpTable}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>
                  Criteria
                </th>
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
              {criteria.map((rowCriterion, rowIndex) => (
                <tr key={rowCriterion.name}>
                  <td className={styles.textPrimary} style={{ fontWeight: 500 }}>
                    {rowCriterion.name}
                  </td>
                  {criteria.map((_, colIndex) => (
                    <td
                      key={`${rowIndex}-${colIndex}`}
                      className={styles.mono}
                      style={{ textAlign: 'center' }}
                    >
                      {formatValue(ahpResult.matrix[rowIndex][colIndex])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.matrixCard}>
        <h3 className={styles.matrixTitle}>
          Ma trận chuẩn hóa
        </h3>

        <div className={styles.tableContainer}>
          <table className={styles.ahpTable}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>
                  Criteria
                </th>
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
              {criteria.map((rowCriterion, rowIndex) => (
                <tr key={rowCriterion.name}>
                  <td className={styles.textPrimary} style={{ fontWeight: 500 }}>
                    {rowCriterion.name}
                  </td>
                  {criteria.map((_, colIndex) => (
                    <td
                      key={`${rowIndex}-${colIndex}`}
                      className={`${styles.mono} ${styles.textEmerald}`}
                      style={{ textAlign: 'center' }}
                    >
                      {formatValue(ahpResult.normalized_matrix[rowIndex][colIndex])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.matrixCard}>
        <h3 className={styles.matrixTitle}>
          Trọng số tiêu chí
        </h3>

        <div className={styles.tableContainer}>
          <table className={styles.ahpTable}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Tiêu chí</th>
                <th style={{ textAlign: 'right' }}>Trọng số</th>
              </tr>
            </thead>
            <tbody>
              {criteria.map((criterion, index) => (
                <tr key={criterion.name}>
                  <td className={styles.textPrimary} style={{ fontWeight: 500 }}>
                    {criterion.name}
                  </td>
                  <td className={`${styles.mono} ${styles.textEmerald}`} style={{ textAlign: 'right', fontWeight: 600 }}>
                    {(ahpResult.weights[index] * 100).toFixed(2)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}