import axios from "axios"
import type {
  MarketCoin,
  CoinDetail,
  SignalResponse,
  AhpCriteria,
  AhpMatrixResult,
  AhpCalculationResponse,
  AhpProfileResponse,
  BacktestResponse
} from "../types"

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000"

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
})

export async function fetchMarket(): Promise<MarketCoin[]> {
  const { data } = await api.get<MarketCoin[]>("/api/market")
  return data
}

export async function fetchCoinDetail(
  symbol: string,
  interval = "1h",
  limit = 200
): Promise<CoinDetail> {
  const { data } = await api.get<CoinDetail>(`/api/coin/${symbol}`, {
    params: { interval, limit },
  })
  return data
}

export async function fetchSignal(symbol: string): Promise<SignalResponse> {
  const { data } = await api.get<SignalResponse>(`/api/signal/${symbol}`)
  return data
}

export async function fetchBacktest(
  symbol: string,
  interval: string,
  limit: number
): Promise<BacktestResponse> {
  const { data } = await api.get<BacktestResponse>("/api/backtest", {
    params: { symbol, interval, limit },
  })
  return data
}

export async function fetchAhpCriteria(): Promise<AhpCriteria[]> {
  const { data } = await api.get<{ criteria: AhpCriteria[] }>("/api/ahp/criteria")
  return data.criteria
}

export async function calculateAhpWeights(weights: number[]): Promise<AhpMatrixResult> {
  const { data } = await api.post<AhpMatrixResult>("/api/ahp/weights", { weights })
  return data
}

export async function calculateAhpProfile(profile: string): Promise<AhpProfileResponse> {
  const { data } = await api.post<AhpProfileResponse>("/api/ahp/profile", { profile })
  return data
}

export async function calculateAhpScores(
  symbols: string[],
  criteriaMatrix: number[][],
  alternativeMatrices: Record<string, number[][]>
): Promise<AhpCalculationResponse> {
  const { data } = await api.post<AhpCalculationResponse>("/api/ahp/calculate", {
    symbols,
    criteria_matrix: criteriaMatrix,
    alternative_matrices: alternativeMatrices,
  })
  return data
}