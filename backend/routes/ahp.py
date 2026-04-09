from fastapi import APIRouter, HTTPException
from typing import List, Dict, Any
from pydantic import BaseModel

from ahp_model import (
    compute_ahp,
    get_coin_data,
    calculate_ahp_scores,
    validate_criteria_matrix,
    validate_alternative_matrices,
    CRITERIA
)
from binance_client import fetch_market_data

router = APIRouter()

class AhpProfileRequest(BaseModel):
    profile: str

class AhpCalculateRequest(BaseModel):
    symbols: List[str]
    criteria_matrix: List[List[float]]
    alternative_matrices: Dict[str, List[List[float]]]

@router.get("/ahp/criteria")
async def get_criteria():
    return {
        "criteria": [
            {"name": c.name, "is_benefit": c.is_benefit}
            for c in CRITERIA
        ]
    }

@router.post("/ahp/calculate")
async def calculate_ahp(request: AhpCalculateRequest):
    try:
        if len(request.symbols) < 2:
            raise ValueError("At least 2 symbols are required")

        validate_criteria_matrix(request.criteria_matrix)
        validate_alternative_matrices(request.symbols, request.alternative_matrices)

        criteria_result = compute_ahp(request.criteria_matrix)

        alternative_results = {}
        for criterion_name, matrix in request.alternative_matrices.items():
            alternative_results[criterion_name] = compute_ahp(matrix)

        market_data = {}
        for symbol in request.symbols:
            try:
                data = await fetch_market_data(symbol)
                market_data.update(data)
            except Exception:
                pass

        coins = get_coin_data(request.symbols, market_data)
        score_result = calculate_ahp_scores(
            request.symbols,
            criteria_result,
            alternative_results
        )

        return {
            "criteria_result": {
                "matrix": criteria_result.matrix.tolist(),
                "normalized_matrix": criteria_result.normalized_matrix.tolist(),
                "weights": [float(x) for x in criteria_result.weights.tolist()],
                "lambda_max": float(criteria_result.lambda_max),
                "ci": float(criteria_result.ci),
                "cr": float(criteria_result.cr),
                "is_consistent": bool(criteria_result.is_consistent)
            },
            "alternative_results": {
                criterion_name: {
                    "matrix": result.matrix.tolist(),
                    "normalized_matrix": result.normalized_matrix.tolist(),
                    "weights": [float(x) for x in result.weights.tolist()],
                    "lambda_max": float(result.lambda_max),
                    "ci": float(result.ci),
                    "cr": float(result.cr),
                    "is_consistent": bool(result.is_consistent)
                }
                for criterion_name, result in alternative_results.items()
            },
            "coin_data": [
                {
                    "symbol": coin.symbol,
                    "tech_score": float(coin.tech_score),
                    "market_cap": float(coin.market_cap),
                    "volume_24h": float(coin.volume_24h),
                    "volatility": float(coin.volatility)
                }
                for coin in coins
            ],
            "coin_scores": score_result["coin_scores"],
            "coin_breakdown": score_result["coin_breakdown"]
        }
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))