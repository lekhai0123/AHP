import React, { useEffect, useRef, useState } from 'react'
import { AhpMatrix } from './AhpMatrix'
import { AhpRanking } from './AhpRanking'
import { AhpCharts } from './AhpCharts'
import { AhpMatrixEditor } from './AhpMatrixEditor'
import { fetchAhpCriteria, calculateAhpScores } from '../api/client'
import styles from './AhpPanel.module.css'
import type {
  AhpCriteria,
  AhpCalculationResponse,
  AhpMatrixResult,
  MarketCoin
} from '../types'

interface AhpPanelProps {
  selectedCoins: MarketCoin[]
  onClose?: () => void
}

type MatrixMap = Record<string, number[][]>

const DEFAULT_CRITERIA_ORDER = [
  'Điểm kỹ thuật',
  'Vốn hóa thị trường',
  'Khối lượng 24h',
  'Độ biến động'
]

const DEFAULT_CRITERIA_MATRIX_BASE: Record<string, Record<string, number>> = {
  'Điểm kỹ thuật': {
    'Điểm kỹ thuật': 1,
    'Vốn hóa thị trường': 0.5,
    'Khối lượng 24h': 0.5,
    'Độ biến động': 3
  },
  'Vốn hóa thị trường': {
    'Điểm kỹ thuật': 2,
    'Vốn hóa thị trường': 1,
    'Khối lượng 24h': 2,
    'Độ biến động': 5
  },
  'Khối lượng 24h': {
    'Điểm kỹ thuật': 2,
    'Vốn hóa thị trường': 0.5,
    'Khối lượng 24h': 1,
    'Độ biến động': 4
  },
  'Độ biến động': {
    'Điểm kỹ thuật': 1 / 3,
    'Vốn hóa thị trường': 0.2,
    'Khối lượng 24h': 0.25,
    'Độ biến động': 1
  }
}

const DEFAULT_ALT_BASE: Record<string, Record<string, Record<string, number>>> = {
  'Điểm kỹ thuật': {
    BTCUSDT: { BTCUSDT: 1, ETHUSDT: 1, SOLUSDT: 2 },
    ETHUSDT: { BTCUSDT: 1, ETHUSDT: 1, SOLUSDT: 1 },
    SOLUSDT: { BTCUSDT: 0.5, ETHUSDT: 1, SOLUSDT: 1 }
  },
  'Vốn hóa thị trường': {
    BTCUSDT: { BTCUSDT: 1, ETHUSDT: 2, SOLUSDT: 3 },
    ETHUSDT: { BTCUSDT: 0.5, ETHUSDT: 1, SOLUSDT: 2 },
    SOLUSDT: { BTCUSDT: 1 / 3, ETHUSDT: 0.5, SOLUSDT: 1 }
  },
  'Khối lượng 24h': {
    BTCUSDT: { BTCUSDT: 1, ETHUSDT: 1, SOLUSDT: 2 },
    ETHUSDT: { BTCUSDT: 1, ETHUSDT: 1, SOLUSDT: 3 },
    SOLUSDT: { BTCUSDT: 0.5, ETHUSDT: 1 / 3, SOLUSDT: 1 }
  },
  'Độ biến động': {
    BTCUSDT: { BTCUSDT: 1, ETHUSDT: 2, SOLUSDT: 4 },
    ETHUSDT: { BTCUSDT: 0.5, ETHUSDT: 1, SOLUSDT: 1 },
    SOLUSDT: { BTCUSDT: 0.25, ETHUSDT: 1, SOLUSDT: 1 }
  }
}

const createIdentityMatrix = (size: number): number[][] =>
  Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => (i === j ? 1 : 1))
  )

const cloneMatrix = (matrix: number[][]) => matrix.map(row => [...row])

const normalizeReciprocalMatrix = (matrix: number[][]) => {
  const next = cloneMatrix(matrix)

  for (let i = 0; i < next.length; i += 1) {
    next[i][i] = 1
    for (let j = i + 1; j < next.length; j += 1) {
      next[j][i] = Number((1 / next[i][j]).toFixed(6))
    }
  }

  return next
}



const buildDefaultCriteriaMatrix = (criteria: AhpCriteria[]) => {
  const size = criteria.length
  const matrix = createIdentityMatrix(size)

  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      const rowName = criteria[i].name
      const colName = criteria[j].name
      const value = DEFAULT_CRITERIA_MATRIX_BASE[rowName]?.[colName]

      if (typeof value === 'number') {
        matrix[i][j] = value
      }
    }
  }

  return normalizeReciprocalMatrix(matrix)
}

const buildDefaultAlternativeMatrix = (
  criterionName: string,
  selectedCoins: MarketCoin[]
) => {
  const symbols = selectedCoins.map(coin => coin.symbol)
  const size = symbols.length
  const matrix = createIdentityMatrix(size)
  const preset = DEFAULT_ALT_BASE[criterionName]

  for (let i = 0; i < size; i += 1) {
    for (let j = 0; j < size; j += 1) {
      const rowSymbol = symbols[i]
      const colSymbol = symbols[j]
      const value = preset?.[rowSymbol]?.[colSymbol]

      if (typeof value === 'number') {
        matrix[i][j] = value
      }
    }
  }

  return normalizeReciprocalMatrix(matrix)
}

const buildAlternativeMatrices = (
  criteria: AhpCriteria[],
  selectedCoins: MarketCoin[],
  previous?: MatrixMap,
  previousCoins?: string[]
) => {
  const next: MatrixMap = {}
  const currentSymbols = selectedCoins.map(coin => coin.symbol)

  criteria.forEach(criterion => {
    const oldMatrix = previous?.[criterion.name]

    if (!oldMatrix || !previousCoins || oldMatrix.length !== previousCoins.length) {
      next[criterion.name] = buildDefaultAlternativeMatrix(criterion.name, selectedCoins)
      return
    }

    const newMatrix = buildDefaultAlternativeMatrix(criterion.name, selectedCoins)

    currentSymbols.forEach((rowSymbol, newRow) => {
      currentSymbols.forEach((colSymbol, newCol) => {
        const oldRow = previousCoins.indexOf(rowSymbol)
        const oldCol = previousCoins.indexOf(colSymbol)

        if (oldRow !== -1 && oldCol !== -1) {
          newMatrix[newRow][newCol] = oldMatrix[oldRow][oldCol]
        }
      })
    })

    next[criterion.name] = normalizeReciprocalMatrix(newMatrix)
  })

  return next
}

const StatCard: React.FC<{
  label: string
  value: string
  valueClassName?: string
}> = ({ label, value, valueClassName }) => (
  <div className={styles.statItem}>
    <p className={styles.statLabel}>{label}</p>
    <p
      className={`${styles.statValue} ${valueClassName ?? ''}`}
    >
      {value}
    </p>
  </div>
)

const MatrixStats: React.FC<{
  title: string
  result: AhpMatrixResult
  isVertical?: boolean
}> = ({ title, result, isVertical = false }) => (
  <div className={styles.matrixCard}>
    <h4 className={styles.matrixTitle}>
      {title}
    </h4>
    <div className={styles.statGrid} style={isVertical ? { gridTemplateColumns: '1fr' } : {}}>
      <StatCard label="Lambda Max" value={result.lambda_max.toFixed(6)} />
      <StatCard label="CI" value={result.ci.toFixed(6)} />
      <StatCard label="CR" value={result.cr.toFixed(6)} />
      <StatCard
        label="Tính nhất quán"
        value={result.is_consistent ? 'Nhất quán' : 'Không nhất quán'}
        valueClassName={result.is_consistent ? styles.textEmerald : styles.textRose}
      />
    </div>
  </div>
)

export const AhpPanel: React.FC<AhpPanelProps> = ({ selectedCoins, onClose }) => {
  const [criteria, setCriteria] = useState<AhpCriteria[]>([])
  const [pairwiseMatrix, setPairwiseMatrix] = useState<number[][]>([])
  const [alternativeMatrices, setAlternativeMatrices] = useState<MatrixMap>({})
  const [calculationResponse, setCalculationResponse] = useState<AhpCalculationResponse | null>(null)
  const [activeStep, setActiveStep] = useState<number>(1)
  const [activeCriterion, setActiveCriterion] = useState<string>('Điểm kỹ thuật')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const previousCoinSymbolsRef = useRef<string[]>([])

  useEffect(() => {
    void loadCriteria()
  }, [])

  useEffect(() => {
    if (criteria.length > 0) {
      setPairwiseMatrix(buildDefaultCriteriaMatrix(criteria))
      if (!activeCriterion) setActiveCriterion(criteria[0].name)
    }
  }, [criteria])

  useEffect(() => {
    if (criteria.length > 0 && selectedCoins.length >= 2) {
      setAlternativeMatrices(prev =>
        buildAlternativeMatrices(
          criteria,
          selectedCoins,
          prev,
          previousCoinSymbolsRef.current
        )
      )
      previousCoinSymbolsRef.current = selectedCoins.map(coin => coin.symbol)
    }
  }, [criteria, selectedCoins])

  const loadCriteria = async () => {
    try {
      const criteriaData = await fetchAhpCriteria()
      const orderedCriteria = [...criteriaData].sort(
        (a, b) =>
          DEFAULT_CRITERIA_ORDER.indexOf(a.name) - DEFAULT_CRITERIA_ORDER.indexOf(b.name)
      )
      setCriteria(orderedCriteria)
    } catch {
      setError('Không thể tải tiêu chí AHP')
    }
  }

  const updateCriteriaMatrix = (row: number, col: number, value: number) => {
    setPairwiseMatrix(prev => {
      const next = cloneMatrix(prev)
      next[row][col] = value
      next[col][row] = Number((1 / value).toFixed(6))
      return normalizeReciprocalMatrix(next)
    })
  }

  const updateAlternativeMatrix = (criterionName: string, row: number, col: number, value: number) => {
    setAlternativeMatrices(prev => {
      const current = prev[criterionName]
      if (!current) return prev
      const next = cloneMatrix(current)
      next[row][col] = value
      next[col][row] = Number((1 / value).toFixed(6))
      return {
        ...prev,
        [criterionName]: normalizeReciprocalMatrix(next)
      }
    })
  }

  const calculateScores = async () => {
    if (selectedCoins.length < 2 || criteria.length === 0 || pairwiseMatrix.length === 0) return

    setLoading(true)
    setError(null)

    try {
      const symbols = selectedCoins.map(coin => coin.symbol)
      const result = await calculateAhpScores(symbols, pairwiseMatrix, alternativeMatrices)
      setCalculationResponse(result)
      setActiveStep(3) // Switch to results view
    } catch (err: any) {
      setError(err.response?.data?.detail || err.message || 'Failed to calculate AHP scores')
    } finally {
      setLoading(false)
    }
  }

  if (selectedCoins.length < 2) {
    return (
      <div className={styles.panel} style={{ padding: 'var(--sp-6)' }}>
        <h2 className={styles.panelTitle} style={{ marginBottom: 8 }}>Phân tích AHP</h2>
        <p className={styles.statLabel}>
          Vui lòng chọn ít nhất 2 đồng coin để thực hiện phân tích AHP.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Top bar summary + actions */}
      <div
        className={styles.panelHeader}
        style={{ borderRadius: 'var(--r-xl)', border: '1px solid var(--border-subtle)' }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--text-muted)', marginBottom: 4 }}>
            Sàng lọc đa tiêu chí · AHP
          </p>
          <h2 className={styles.panelTitle}>
            Phân tích AHP
          </h2>
          <p className={styles.statLabel} style={{ marginTop: 4 }}>
            So sánh cặp các tiêu chí và phương án để xếp hạng các đồng coin đã chọn.
          </p>
        </div>

        <div className={styles.headerActions}>
          <div className={styles.coinTags}>
            {selectedCoins.map(coin => (
              <span key={coin.symbol} className={styles.coinTag}>
                <span className={styles.coinTagDot} style={{ background: 'var(--accent-blue)' }} />
                {coin.symbol.replace('USDT', '')}
              </span>
            ))}
          </div>

          <div className={styles.actionButtons} style={{ width: '100%' }}>
            <button
              onClick={calculateScores}
              disabled={loading || pairwiseMatrix.length === 0}
              className="btn-primary"
              style={{ fontSize: 13, height: 36, padding: '0 16px', flex: 1 }}
            >
              {loading ? 'Đang tính toán...' : 'Tính toán AHP'}
            </button>

            {onClose && (
              <button onClick={onClose} className={styles.closeBtn}>
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className={styles.errorBox}>
          {error}
        </div>
      )}

      {/* Stepper */}
      <div className={styles.stepperContainer} style={{ border: 'none', background: 'transparent', padding: 0 }}>
        <div className={styles.stepper}>
          {['Trọng số tiêu chí', 'So sánh phương án', 'Kết quả'].map((label, index) => {
            const step = index + 1
            const isActive = activeStep === step
            return (
              <button
                key={label}
                type="button"
                onClick={() => setActiveStep(step)}
                className={`${styles.stepButton} ${isActive ? styles.stepButtonActive : ''}`}
              >
                {step}. {label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className={styles.content} style={{ padding: 0 }}>
        {activeStep === 3 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {calculationResponse ? (
              <div className="space-y-6">
                <AhpRanking
                  coinScores={calculationResponse.coin_scores}
                  coinData={calculationResponse.coin_data}
                  coinBreakdown={calculationResponse.coin_breakdown}
                  criteria={criteria}
                />
                <AhpCharts ahpResult={calculationResponse} />
              </div>
            ) : (
              <div className={styles.matrixCard} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 'var(--sp-12)' }}>
                <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16, border: '1px solid var(--border-subtle)' }}>
                  <span style={{ fontSize: 24 }}>📊</span>
                </div>
                <h3 className={styles.matrixTitle}>Sẵn sàng phân tích</h3>
                <p className={styles.statLabel} style={{ textAlign: 'center', maxWidth: 320, marginTop: 8 }}>
                  Các ma trận so sánh cặp của bạn được khởi tạo với giá trị mặc định. Nhấp vào "Tính toán AHP" để xem xếp hạng.
                </p>
              </div>
            )}
          </div>
        )}

        {activeStep === 1 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <div className={styles.matrixCard}>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className={styles.matrixTitle}>Trọng số tiêu chí</h3>
                  <p className={styles.statLabel} style={{ marginTop: 4 }}>
                    Nhập trọng số cho tam giác trên. Thang đo từ 1/9 (ít quan trọng nhất) đến 9 (quan trọng nhất).
                  </p>
                </div>
                <button
                  onClick={() => setPairwiseMatrix(buildDefaultCriteriaMatrix(criteria))}
                  className="btn-secondary"
                  style={{ fontSize: 11, height: 28, padding: '0 12px' }}
                >
                  Đặt lại mặc định
                </button>
              </div>

              {pairwiseMatrix.length === criteria.length && (
                <AhpMatrixEditor
                  names={criteria.map(c => c.name)}
                  matrix={pairwiseMatrix}
                  onUpdate={updateCriteriaMatrix}
                />
              )}
            </div>

            {calculationResponse && (
              <div className="space-y-6">
                <MatrixStats
                  title="Tính nhất quán của ma trận tiêu chí"
                  result={calculationResponse.criteria_result}
                />
                <AhpMatrix
                  ahpResult={calculationResponse.criteria_result}
                  criteria={criteria}
                />
              </div>
            )}
          </div>
        )}

        {activeStep === 2 && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
            <div className={styles.matrixCard}>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className={styles.matrixTitle}>So sánh các phương án</h3>
                  <p className={styles.statLabel} style={{ marginTop: 4 }}>
                    So sánh các đồng coin dựa trên các tiêu chí cụ thể
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {criteria.map(c => (
                  <button
                    key={c.name}
                    onClick={() => setActiveCriterion(c.name)}
                    className={`${styles.stepButton} ${activeCriterion === c.name ? styles.stepButtonActive : ''}`}
                    style={{ fontSize: 11, padding: '4px 12px' }}
                  >
                    {c.name}
                  </button>
                ))}
              </div>

              <div className="space-y-6">
                {alternativeMatrices[activeCriterion]?.length === selectedCoins.length && (
                  <AhpMatrixEditor
                    names={selectedCoins.map(coin => coin.symbol)}
                    matrix={alternativeMatrices[activeCriterion]}
                    onUpdate={(row, col, value) => updateAlternativeMatrix(activeCriterion, row, col, value)}
                  />
                )}
              </div>
            </div>

            {calculationResponse?.alternative_results[activeCriterion] && (
              <MatrixStats
                title={`Tính nhất quán của ma trận: ${activeCriterion}`}
                result={calculationResponse.alternative_results[activeCriterion]}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}