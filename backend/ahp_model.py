import numpy as np
import random
from typing import List, Dict, Tuple, Any
from dataclasses import dataclass

@dataclass
class AhpCriteria:
    name: str
    is_benefit: bool

@dataclass
class AhpResult:
    matrix: np.ndarray
    normalized_matrix: np.ndarray
    weights: np.ndarray
    lambda_max: float
    ci: float
    cr: float
    is_consistent: bool

@dataclass
class CoinData:
    symbol: str
    tech_score: float
    market_cap: float
    volume_24h: float
    volatility: float

CRITERIA = [
    AhpCriteria("Điểm kỹ thuật", True),
    AhpCriteria("Vốn hóa thị trường", True),
    AhpCriteria("Khối lượng 24h", True),
    AhpCriteria("Độ biến động", False),
]

RI_VALUES = {
    1: 0,
    2: 0,
    3: 0.58,
    4: 0.90,
    5: 1.12,
    6: 1.24,
    7: 1.32,
    8: 1.41,
    9: 1.45,
    10: 1.49
}

def validate_pairwise_matrix(matrix: np.ndarray) -> None:
    if matrix.ndim != 2:
        raise ValueError("Pairwise matrix must be 2-dimensional")

    rows, cols = matrix.shape
    if rows != cols:
        raise ValueError("Pairwise matrix must be square")

    if np.any(matrix <= 0):
        raise ValueError("All matrix values must be greater than 0")

    for i in range(rows):
        if not np.isclose(matrix[i, i], 1.0, atol=1e-6):
            raise ValueError("Diagonal values must be 1")

    for i in range(rows):
        for j in range(rows):
            if i != j and not np.isclose(matrix[i, j] * matrix[j, i], 1.0, atol=1e-3):
                raise ValueError("Matrix must satisfy reciprocal rule")

def normalize_matrix(matrix: np.ndarray) -> np.ndarray:
    col_sums = matrix.sum(axis=0)
    return matrix / col_sums

def calculate_weights(normalized_matrix: np.ndarray) -> np.ndarray:
    return normalized_matrix.mean(axis=1)

def calculate_consistency(matrix: np.ndarray, weights: np.ndarray) -> Tuple[float, float, float, bool]:
    n = len(weights)
    weighted_sum = matrix @ weights
    lambda_vector = weighted_sum / weights
    lambda_max = float(np.mean(lambda_vector))
    ci = float((lambda_max - n) / (n - 1)) if n > 1 else 0.0
    ri = RI_VALUES.get(n, 1.49)
    cr = float(ci / ri) if ri > 0 else 0.0
    is_consistent = cr < 0.1
    return lambda_max, ci, cr, is_consistent

def compute_ahp(matrix_data: List[List[float]]) -> AhpResult:
    matrix = np.array(matrix_data, dtype=float)
    validate_pairwise_matrix(matrix)
    normalized = normalize_matrix(matrix)
    weights = calculate_weights(normalized)
    lambda_max, ci, cr, is_consistent = calculate_consistency(matrix, weights)

    return AhpResult(
        matrix=matrix,
        normalized_matrix=normalized,
        weights=weights,
        lambda_max=lambda_max,
        ci=ci,
        cr=cr,
        is_consistent=is_consistent
    )

def validate_criteria_matrix(matrix_data: List[List[float]]) -> None:
    matrix = np.array(matrix_data, dtype=float)
    if matrix.shape != (len(CRITERIA), len(CRITERIA)):
        raise ValueError(f"criteria_matrix must be {len(CRITERIA)}x{len(CRITERIA)}")
    validate_pairwise_matrix(matrix)

def validate_alternative_matrices(
    symbols: List[str],
    alternative_matrices: Dict[str, List[List[float]]]
) -> None:
    n = len(symbols)
    criteria_names = {c.name for c in CRITERIA}

    for criterion in criteria_names:
        if criterion not in alternative_matrices:
            raise ValueError(f"Missing alternative matrix for criterion: {criterion}")

        matrix = np.array(alternative_matrices[criterion], dtype=float)
        if matrix.shape != (n, n):
            raise ValueError(f"Alternative matrix for {criterion} must be {n}x{n}")

        validate_pairwise_matrix(matrix)

def mock_tech_score(symbol: str) -> float:
    random.seed(hash(symbol))
    return random.uniform(20, 95)

def mock_market_cap(symbol: str) -> float:
    caps = {
        "BTCUSDT": 1_200_000_000_000,
        "ETHUSDT": 400_000_000_000,
        "BNBUSDT": 80_000_000_000,
        "SOLUSDT": 50_000_000_000,
        "XRPUSDT": 30_000_000_000,
        "ADAUSDT": 20_000_000_000,
        "DOTUSDT": 15_000_000_000,
        "LINKUSDT": 10_000_000_000,
        "LTCUSDT": 8_000_000_000,
        "BCHUSDT": 7_000_000_000,
    }
    return caps.get(symbol, random.uniform(1_000_000_000, 100_000_000_000))

def compute_volatility(symbol: str, price_change: float) -> float:
    return abs(price_change)

def get_coin_data(symbols: List[str], market_data: Dict[str, Any]) -> List[CoinData]:
    coins = []
    for symbol in symbols:
        data = market_data.get(symbol, {})
        coins.append(
            CoinData(
                symbol=symbol,
                tech_score=mock_tech_score(symbol),
                market_cap=mock_market_cap(symbol),
                volume_24h=float(data.get("volume", 0)),
                volatility=float(compute_volatility(symbol, data.get("24h_change", 0)))
            )
        )
    return coins

def calculate_ahp_scores(
    symbols: List[str],
    criteria_result: AhpResult,
    alternative_results: Dict[str, AhpResult]
) -> Dict[str, Any]:
    criteria_names = [c.name for c in CRITERIA]
    criteria_weights = criteria_result.weights

    coin_breakdown = []
    coin_scores = []

    for coin_index, symbol in enumerate(symbols):
        total_score = 0.0
        breakdown = {}

        for criteria_index, criterion_name in enumerate(criteria_names):
            local_priority = float(alternative_results[criterion_name].weights[coin_index])
            criteria_weight = float(criteria_weights[criteria_index])
            weighted_score = local_priority * criteria_weight
            total_score += weighted_score

            breakdown[criterion_name] = {
                "local_priority": local_priority,
                "criteria_weight": criteria_weight,
                "weighted_score": weighted_score
            }

        coin_breakdown.append({
            "symbol": symbol,
            "details": breakdown
        })

        coin_scores.append({
            "symbol": symbol,
            "score": float(total_score)
        })

    coin_scores.sort(key=lambda x: x["score"], reverse=True)

    for idx, item in enumerate(coin_scores):
        item["rank"] = idx + 1

    return {
        "coin_scores": coin_scores,
        "coin_breakdown": coin_breakdown
    }