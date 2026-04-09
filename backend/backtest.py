import numpy as np
import pandas as pd
from sklearn.metrics import confusion_matrix, classification_report

from config import FEATURES_LIST, INITIAL_CAPITAL
from indicators import compute_signals


def _annualization_factor(interval: str) -> float:
    mapping = {
        "1m": 365 * 24 * 60,
        "5m": 365 * 24 * 12,
        "15m": 365 * 24 * 4,
        "1h": 365 * 24,
        "1d": 365,
    }
    return float(mapping.get(interval, 365 * 24))


def _extract_long_only_trades(df: pd.DataFrame):
    trades = []
    buy_entries_idx = []
    sell_exits_idx = []

    in_position = False
    entry_time = None
    entry_price = None

    for ts, row in df.iterrows():
        position = int(row["position"])
        price = float(row["close"])

        if not in_position and position == 1:
            in_position = True
            entry_time = ts
            entry_price = price
            buy_entries_idx.append(ts)
        elif in_position and position == 0:
            pnl = price - entry_price
            ret = pnl / entry_price if entry_price else 0.0
            trades.append({
                "side": "LONG",
                "entry_time": entry_time,
                "exit_time": ts,
                "entry_price": entry_price,
                "exit_price": price,
                "pnl": pnl,
                "return_pct": ret * 100,
            })
            sell_exits_idx.append(ts)
            in_position = False
            entry_time = None
            entry_price = None

    return trades, buy_entries_idx, sell_exits_idx


def run_backtest(raw_df, interval="1h"):
    df = compute_signals(raw_df).copy()
    if df.empty or len(df) < 30:
        return {"error": "Not enough data for backtest"}

    from ml_model import _model

    missing_features = [f for f in FEATURES_LIST if f not in df.columns]
    if missing_features:
        return {"error": f"Missing features: {missing_features}"}

    df = df.sort_index()
    df = df.dropna(subset=FEATURES_LIST + ["close"])
    if df.empty or len(df) < 30:
        return {"error": "Not enough clean data after feature preparation"}

    df["prediction"] = _model.predict(df[FEATURES_LIST]).astype(int)
    df["position"] = df["prediction"].clip(0, 1)
    df["position_prev"] = df["position"].shift(1).fillna(0).astype(int)

    df["market_returns"] = df["close"].pct_change().fillna(0.0)
    df["strategy_returns"] = df["market_returns"] * df["position_prev"]
    df["portfolio_value"] = INITIAL_CAPITAL * (1 + df["strategy_returns"]).cumprod()
    df["cum_market_returns"] = INITIAL_CAPITAL * (1 + df["market_returns"]).cumprod()

    rolling_max = df["portfolio_value"].cummax()
    df["drawdown"] = (df["portfolio_value"] - rolling_max) / rolling_max

    ann_factor = _annualization_factor(interval)
    mean_ret = float(df["strategy_returns"].mean())
    std_ret = float(df["strategy_returns"].std())
    sharpe = (mean_ret / std_ret) * np.sqrt(ann_factor) if std_ret > 0 else 0.0
    max_drawdown = float(df["drawdown"].min())
    total_return = float((df["portfolio_value"].iloc[-1] / INITIAL_CAPITAL - 1) * 100)

    trades, buy_entries_idx, sell_exits_idx = _extract_long_only_trades(df)

    closed_trades = pd.DataFrame(trades)
    if not closed_trades.empty:
        win_trades = closed_trades[closed_trades["pnl"] > 0]["pnl"]
        loss_trades = closed_trades[closed_trades["pnl"] < 0]["pnl"]

        total_trades = int(len(closed_trades))
        win_rate = float((len(win_trades) / total_trades) * 100) if total_trades > 0 else 0.0
        avg_win = float(win_trades.mean()) if not win_trades.empty else 0.0
        avg_loss = float(loss_trades.mean()) if not loss_trades.empty else 0.0
        profit_factor = float(win_trades.sum() / abs(loss_trades.sum())) if not loss_trades.empty and loss_trades.sum() != 0 else 0.0
    else:
        total_trades = 0
        win_rate = 0.0
        avg_win = 0.0
        avg_loss = 0.0
        profit_factor = 0.0

    actual_trend = np.where(df["close"].shift(-1) > df["close"], 1, 0)
    pred_series = df["prediction"].iloc[:-1].astype(int)
    actual_series = actual_trend[:-1]

    cm = confusion_matrix(actual_series, pred_series).tolist()
    report = classification_report(actual_series, pred_series, output_dict=True, zero_division=0)

    importances = getattr(_model, "feature_importances_", np.zeros(len(FEATURES_LIST))).tolist()
    feature_importance = [
        {"feature": feat, "importance": round(float(imp), 4)}
        for feat, imp in zip(FEATURES_LIST, importances)
    ]
    feature_importance.sort(key=lambda x: x["importance"])

    timestamps = df.index.strftime("%Y-%m-%dT%H:%M:%S").tolist()

    buy_entries = df.loc[buy_entries_idx] if len(buy_entries_idx) > 0 else df.iloc[0:0]
    sell_exits = df.loc[sell_exits_idx] if len(sell_exits_idx) > 0 else df.iloc[0:0]

    return {
        "total_return_pct": round(total_return, 2),
        "sharpe_ratio": round(float(sharpe), 4),
        "max_drawdown_pct": round(max_drawdown * 100, 2),
        "win_rate": round(win_rate, 2),
        "avg_win": round(avg_win, 2),
        "avg_loss": round(avg_loss, 2),
        "profit_factor": round(profit_factor, 4),
        "total_trades": total_trades,
        "equity_curve": {
            "timestamps": timestamps,
            "portfolio_value": df["portfolio_value"].round(2).tolist(),
            "market_value": df["cum_market_returns"].round(2).tolist(),
        },
        "price_signals": {
            "timestamps": timestamps,
            "close": df["close"].round(6).tolist(),
            "buy_timestamps": buy_entries.index.strftime("%Y-%m-%dT%H:%M:%S").tolist(),
            "buy_prices": buy_entries["close"].round(6).tolist(),
            "sell_timestamps": sell_exits.index.strftime("%Y-%m-%dT%H:%M:%S").tolist(),
            "sell_prices": sell_exits["close"].round(6).tolist(),
        },
        "returns_distribution": df["strategy_returns"].dropna().round(8).tolist(),
        "confusion_matrix": cm,
        "classification_report": report,
        "feature_importance": feature_importance,
        "trades": [
            {
                "side": t["side"],
                "entry_time": pd.Timestamp(t["entry_time"]).strftime("%Y-%m-%dT%H:%M:%S"),
                "exit_time": pd.Timestamp(t["exit_time"]).strftime("%Y-%m-%dT%H:%M:%S"),
                "entry_price": round(float(t["entry_price"]), 6),
                "exit_price": round(float(t["exit_price"]), 6),
                "pnl": round(float(t["pnl"]), 6),
                "return_pct": round(float(t["return_pct"]), 4),
            }
            for t in trades
        ],
    }