export interface MarketCoin {
  symbol: string
  price: number
  "24h_change": number
  volume: number
}

export interface Candle {
  time: string
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface CoinDetail {
  symbol: string
  latest_price: number
  "24h_change": number
  volume: number
  candlestick_data: Candle[]
}

export interface SignalResponse {
  symbol: string
  prediction: "BUY" | "HOLD"
  confidence: number
  entry_zone: [number, number]
  take_profit: number
  stop_loss: number
  trend: "BULLISH" | "BEARISH" | "SIDEWAYS"
  advice: string
}

export interface EquityCurve {
  timestamps: string[]
  portfolio_value: number[]
  market_value: number[]
}

export interface PriceSignals {
  timestamps: string[]
  close: number[]
  buy_timestamps: string[]
  buy_prices: number[]
  sell_timestamps: string[]
  sell_prices: number[]
}

export interface FeatureImportance {
  feature: string
  importance: number
}

export interface BacktestTrade {
  side: "LONG"
  entry_time: string
  exit_time: string
  entry_price: number
  exit_price: number
  pnl: number
  return_pct: number
}

export interface BacktestResult {
  total_return_pct: number
  sharpe_ratio: number
  max_drawdown_pct: number
  win_rate: number
  avg_win: number
  avg_loss: number
  profit_factor: number
  total_trades: number
  equity_curve: EquityCurve
  price_signals: PriceSignals
  returns_distribution: number[]
  confusion_matrix: number[][]
  feature_importance: FeatureImportance[]
  trades?: BacktestTrade[]
  classification_report?: Record<string, unknown>
}

export interface PriceUpdate {
  symbol: string
  price: number
  change: number
  volume: number
}

export interface AhpCriteria {
  name: string
  is_benefit: boolean
}

export interface AhpMatrixResult {
  matrix: number[][]
  normalized_matrix: number[][]
  weights: number[]
  lambda_max: number
  ci: number
  cr: number
  is_consistent: boolean
}

export interface AhpCoinData {
  symbol: string
  tech_score: number
  market_cap: number
  volume_24h: number
  volatility: number
}

export interface AhpCoinScore {
  symbol: string
  score: number
  rank: number
}

export interface AhpCoinBreakdownItem {
  local_priority: number
  criteria_weight: number
  weighted_score: number
}

export interface AhpCoinBreakdown {
  symbol: string
  details: Record<string, AhpCoinBreakdownItem>
}

export interface AhpCalculationResponse {
  criteria_result: AhpMatrixResult
  alternative_results: Record<string, AhpMatrixResult>
  coin_data: AhpCoinData[]
  coin_scores: AhpCoinScore[]
  coin_breakdown: AhpCoinBreakdown[]
}

export interface AhpProfileResponse {
  profile: string
  criteria_matrix: number[][]
  normalized_matrix: number[][]
  weights: number[]
  lambda_max: number
  ci: number
  cr: number
  is_consistent: boolean
}

export interface BacktestError {
  error: string
}

export type BacktestResponse = BacktestResult | BacktestError