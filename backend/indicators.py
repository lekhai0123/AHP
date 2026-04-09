"""
indicators.py - Technical indicator computation (using TA-Lib, matching val.py exactly).

Computes the exact same 6 features used to train the ML model:
  - crossover_sma_signal
  - crossover_ema_signal
  - bollinger_signal
  - rsi_signal
  - stoch_signal
  - macd_signal
"""
import pandas as pd
import numpy as np
import talib as ta


def compute_signals(df):
    """
    Compute all 6 technical indicator signals from OHLCV data.

    Args:
        df: DataFrame with columns [open, high, low, close, volume]

    Returns:
        DataFrame with signal columns appended (NaN rows dropped).
    """
    df = df.copy()

    # ── 1. SMA Crossover (50 vs 100) ──────────────────────────────────────
    df['SMA 50']  = ta.SMA(df['close'], 50)
    df['SMA 100'] = ta.SMA(df['close'], 100)
    df['crossover_sma_signal'] = (
        np.where(df['SMA 50'] > df['SMA 100'],  1.0, 0.0) +
        np.where(df['SMA 50'] < df['SMA 100'], -1.0, 0.0)
    )

    # ── 2. EMA Crossover (50 vs 100) ──────────────────────────────────────
    df['EMA 50']  = ta.EMA(df['close'], 50)
    df['EMA 100'] = ta.EMA(df['close'], 100)
    df['crossover_ema_signal'] = (
        np.where(df['EMA 50'] > df['EMA 100'],  1.0, 0.0) +
        np.where(df['EMA 50'] < df['EMA 100'], -1.0, 0.0)
    )

    # ── 3. Bollinger Bands (20-period) ────────────────────────────────────
    df['upper_band'], _, df['lower_band'] = ta.BBANDS(df['close'], timeperiod=20)
    df['bollinger_signal'] = (
        np.where(df['close'] < df['lower_band'],  1.0, 0.0) +
        np.where(df['close'] > df['upper_band'], -1.0, 0.0)
    )

    # ── 4. RSI (20-period) ────────────────────────────────────────────────
    df['RSI'] = ta.RSI(df['close'], 20)
    df['rsi_signal'] = (
        np.where(df['RSI'] < 30,  1.0, 0.0) +
        np.where(df['RSI'] > 70, -1.0, 0.0)
    )

    # ── 5. Stochastic (14,3,3) ────────────────────────────────────────────
    slowk, slowd = ta.STOCH(df['high'], df['low'], df['close'],
                            fastk_period=14, slowk_period=3, slowd_period=3)
    df['stoch_signal'] = np.where((slowk > slowd) & (slowd < 20), 1.0, 0.0)

    # ── 6. MACD (14, 30, 11) ──────────────────────────────────────────────
    macd, signal, _ = ta.MACD(df['close'], fastperiod=14, slowperiod=30, signalperiod=11)
    df['macd_signal'] = np.where(signal < macd, 1.0, -1.0)

    return df.dropna()
