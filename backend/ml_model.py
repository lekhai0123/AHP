import numpy as np
import pandas as pd
from joblib import load

from config import MODEL_PATH, FEATURES_LIST
from indicators import compute_signals


print("[ML] Loading model from {} ...".format(MODEL_PATH))
_model = load(MODEL_PATH)
print("[ML] Model loaded successfully.")


def _label(pred):
    return "BUY" if int(pred) == 1 else "HOLD"


def predict_signal(df):
    df_signals = compute_signals(df)
    if df_signals.empty:
        return {
            "prediction": "HOLD",
            "confidence": 0.0,
            "entry_zone": [0.0, 0.0],
            "take_profit": 0.0,
            "stop_loss": 0.0,
            "trend": "SIDEWAYS",
            "advice": "Không đủ dữ liệu để tạo tín hiệu.",
        }

    df_signals = df_signals.dropna(subset=FEATURES_LIST + ["close"])
    if df_signals.empty:
        return {
            "prediction": "HOLD",
            "confidence": 0.0,
            "entry_zone": [0.0, 0.0],
            "take_profit": 0.0,
            "stop_loss": 0.0,
            "trend": "SIDEWAYS",
            "advice": "Không đủ dữ liệu hợp lệ để tạo tín hiệu.",
        }

    last_row = df_signals[FEATURES_LIST].iloc[[-1]]

    raw_pred = int(_model.predict(last_row)[0])
    proba = _model.predict_proba(last_row)[0]

    classes = [int(x) for x in _model.classes_.tolist()]
    class_proba = dict(zip(classes, proba))
    confidence = float(class_proba.get(raw_pred, float(np.max(proba))))

    latest_close = float(df_signals["close"].iloc[-1])
    recent_std = float(df_signals["close"].tail(20).std())

    sma_50 = float(df_signals["SMA 50"].iloc[-1])
    sma_100 = float(df_signals["SMA 100"].iloc[-1])
    trend = "BULLISH" if sma_50 > sma_100 else "BEARISH" if sma_50 < sma_100 else "SIDEWAYS"

    support = float(df_signals["low"].tail(20).min())
    resistance = float(df_signals["high"].tail(20).max())

    entry_zone = [
        round(latest_close - 0.5 * recent_std, 2),
        round(latest_close + 0.5 * recent_std, 2),
    ]

    pred_label = _label(raw_pred)

    take_profit = round(resistance + recent_std, 2)
    stop_loss = round(support - 0.5 * recent_std, 2)

    if pred_label == "BUY":
        advice = f"Mô hình đang nghiêng về kịch bản tăng. Có thể cân nhắc mở vị thế mua quanh vùng {entry_zone[0]} - {entry_zone[1]}, chốt lời tham chiếu ở {take_profit} và dừng lỗ tại {stop_loss}."
    else:
        advice = f"Hiện chưa có tín hiệu mua đủ rõ ràng. Ưu tiên quan sát thêm. Hỗ trợ gần là {support} và kháng cự gần là {resistance}."

    return {
        "prediction": pred_label,
        "confidence": round(confidence, 4),
        "entry_zone": entry_zone,
        "take_profit": take_profit,
        "stop_loss": stop_loss,
        "trend": trend,
        "advice": advice,
    }