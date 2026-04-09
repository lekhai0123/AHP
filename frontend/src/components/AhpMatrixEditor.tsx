import React from 'react'
import styles from './AhpPanel.module.css'

interface AhpMatrixEditorProps {
  names: string[]
  matrix: number[][]
  onUpdate: (row: number, col: number, value: number) => void
}

const AHP_VALUES = [
  { label: '9', value: 9 },
  { label: '8', value: 8 },
  { label: '7', value: 7 },
  { label: '6', value: 6 },
  { label: '5', value: 5 },
  { label: '4', value: 4 },
  { label: '3', value: 3 },
  { label: '2', value: 2 },
  { label: '1', value: 1 },
  { label: '1/2', value: 1 / 2 },
  { label: '1/3', value: 1 / 3 },
  { label: '1/4', value: 1 / 4 },
  { label: '1/5', value: 1 / 5 },
  { label: '1/6', value: 1 / 6 },
  { label: '1/7', value: 1 / 7 },
  { label: '1/8', value: 1 / 8 },
  { label: '1/9', value: 1 / 9 },
]

export const AhpMatrixEditor: React.FC<AhpMatrixEditorProps> = ({
  names,
  matrix,
  onUpdate
}) => {
  const formatValue = (val: number) => {
    if (val === 1) return '1'
    if (val < 1) {
      const denom = Math.round(1 / val)
      return `1/${denom}`
    }
    return val.toString()
  }

  return (
    <div className={styles.matrixTableWrapper}>
      <table className={styles.matrixTable}>
        <thead>
          <tr>
            <th className={styles.matrixHeaderCell}>Tiêu chí / Đồng coin</th>
            {names.map(name => (
              <th key={name}>{name.replace('USDT', '')}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {names.map((name1, i) => (
            <tr key={name1}>
              <td className={styles.matrixHeaderCell}>{name1.replace('USDT', '')}</td>
              {names.map((_, j) => {
                const value = matrix[i]?.[j] ?? 1

                if (i === j) {
                  return (
                    <td key={j} className={styles.matrixDiagonal}>
                      1
                    </td>
                  )
                }

                if (i < j) {
                  return (
                    <td key={j} className={styles.matrixInputCell}>
                      <select
                        className={styles.matrixSelect}
                        value={value}
                        onChange={(e) => onUpdate(i, j, parseFloat(e.target.value))}
                      >
                        {AHP_VALUES.map((opt) => (
                          <option key={opt.label} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  )
                }

                // Lower triangle (i > j) - Readonly reciprocal
                return (
                  <td key={j} className={styles.matrixReadonly}>
                    {formatValue(value)}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
