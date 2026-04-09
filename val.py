import pandas as pd
import numpy as np
import plotly.graph_objects as go
from plotly.subplots import make_subplots
from joblib import load
import crypto_stream
import talib as ta
from sklearn.metrics import classification_report, confusion_matrix
import plotly.express as px

# 1. Cấu hình & Load Model
MODEL_PATH = 'random_forest_model_2.joblib'
model = load(MODEL_PATH)
features_list = ['crossover_sma_signal', 'crossover_ema_signal', 'bollinger_signal', 'rsi_signal', 'stoch_signal', 'macd_signal']

def get_signals_logic(stock_df):
    df = stock_df.copy()
    # SMA/EMA Crossover
    df['SMA 50'] = ta.SMA(df['close'], 50); df['SMA 100'] = ta.SMA(df['close'], 100)
    df['crossover_sma_signal'] = np.where(df['SMA 50'] > df['SMA 100'], 1.0, 0.0) + np.where(df['SMA 50'] < df['SMA 100'], -1.0, 0.0)
    df['EMA 50'] = ta.EMA(df['close'], 50); df['EMA 100'] = ta.EMA(df['close'], 100)
    df['crossover_ema_signal'] = np.where(df['EMA 50'] > df['EMA 100'], 1.0, 0.0) + np.where(df['EMA 50'] < df['EMA 100'], -1.0, 0.0)
    # Bollinger & RSI
    df['upper_band'], _, df['lower_band'] = ta.BBANDS(df['close'], timeperiod=20)
    df['bollinger_signal'] = np.where(df['close'] < df['lower_band'], 1.0, 0.0) + np.where(df['close'] > df['upper_band'], -1.0, 0.0)
    df['RSI'] = ta.RSI(df['close'], 20)
    df['rsi_signal'] = np.where(df['RSI'] < 30, 1.0, 0.0) + np.where(df['RSI'] > 70, -1.0, 0.0)
    # Stochastic & MACD
    slowk, slowd = ta.STOCH(df['high'], df['low'], df['close'], fastk_period=14, slowk_period=3, slowd_period=3)
    df['stoch_signal'] = np.where((slowk > slowd) & (slowd < 20), 1.0, 0.0)
    macd, signal, _ = ta.MACD(df['close'], fastperiod=14, slowperiod=30, signalperiod=11)
    df['macd_signal'] = np.where(signal < macd, 1.0, -1.0)
    return df.dropna()

# 2. Xử lý dữ liệu
raw_df = crypto_stream.fetch_historical_data(crypto='BTC/USD', interval='1h', limit=500)
df = get_signals_logic(raw_df)

# 3. Dự đoán & ML Metrics
df['prediction'] = model.predict(df[features_list])
df['entry_exit'] = df['prediction'].diff()

actual_trend = np.where(df['close'].shift(-1) > df['close'], 1, 0)
print("\n--- ML METRICS (Accuracy, Precision, Recall) ---")
print(classification_report(actual_trend[:-1], df['prediction'].iloc[:-1]))

# 4. Tính toán Portfolio Metrics (Backtesting)
def run_backtest(df, initial_capital=10000):
    df['market_returns'] = df['close'].pct_change()
    df['strategy_returns'] = df['market_returns'] * df['prediction'].shift(1)
    df['portfolio_value'] = initial_capital * (1 + df['strategy_returns'].fillna(0)).cumprod()
    
    # Tính Sharpe & Drawdown
    sharpe = (df['strategy_returns'].mean() / df['strategy_returns'].std()) * np.sqrt(365 * 24)
    rolling_max = df['portfolio_value'].cummax()
    df['drawdown'] = (df['portfolio_value'] - rolling_max) / rolling_max
    
    print(f"\n--- PORTFOLIO METRICS ---")
    print(f"Lợi nhuận cuối cùng: {((df['portfolio_value'].iloc[-1]/initial_capital)-1)*100:.2f}%")
    print(f"Sharpe Ratio: {sharpe:.2f}")
    print(f"Max Drawdown: {df['drawdown'].min()*100:.2f}%")
    return df

df = run_backtest(df)

# 5. TRỰC QUAN HÓA TẤT CẢ (Vẽ 3 biểu đồ)
# --- A. CONFUSION MATRIX (Ma trận nhầm lẫn) ---
cm = confusion_matrix(actual_trend[:-1], df['prediction'].iloc[:-1])
# tạo heatmap
fig_cm = go.Figure(data=go.Heatmap(
    z=cm,
    x=['Đoán Giảm','Đoán Tăng'],
    y=['Thực tế Giảm','Thực tế Tăng'],
    colorscale='Blues',
    showscale=True
))

# tạo text cho từng ô
annotations = []
for i in range(len(cm)):
    for j in range(len(cm[0])):
        annotations.append(
            dict(
                x=['Đoán Giảm','Đoán Tăng'][j],
                y=['Thực tế Giảm','Thực tế Tăng'][i],
                text=str(cm[i][j]),
                showarrow=False,
                font=dict(size=14, color="black")
            )
        )

# update layout
fig_cm.update_layout(
    title="Confusion Matrix",
    annotations=annotations,
    height=400
)

fig_cm.show()
# --- B. STRATEGY VS MARKET (So sánh hiệu quả) ---
df['cum_market_returns'] = (1 + df['market_returns'].fillna(0)).cumprod() * 10000
fig_comp = go.Figure()
fig_comp.add_trace(go.Scatter(x=df.index, y=df['portfolio_value'], name='Chiến thuật Model 2', line=dict(color='green', width=2)))
fig_comp.add_trace(go.Scatter(x=df.index, y=df['cum_market_returns'], name='Mua & Nắm giữ (BTC)', line=dict(color='gray', dash='dash')))
fig_comp.update_layout(title="Model 2 vs Thị trường (Vốn 10,000$)", yaxis_title="Giá trị tài sản ($)")
fig_comp.show()
fig_dist = px.histogram(df, x="strategy_returns", nbins=50, 
                         title="Phân phối lợi nhuận mỗi giờ (Risk Profile)",
                         labels={'strategy_returns': 'Lợi nhuận theo nến'},
                         color_discrete_sequence=['indianred'])
fig_dist.add_vline(x=0, line_dash="dash", line_color="black")
fig_dist.show()
# --- D. TRADE STATISTICS ---
trades = df[df['entry_exit'] != 0].copy()
trades['pnl'] = trades['portfolio_value'].diff()
win_rate = (trades['pnl'] > 0).sum() / len(trades) * 100
avg_win = trades[trades['pnl'] > 0]['pnl'].mean()
avg_loss = trades[trades['pnl'] < 0]['pnl'].mean()
profit_factor = abs(trades[trades['pnl'] > 0]['pnl'].sum() / trades[trades['pnl'] < 0]['pnl'].sum())

print(f"\n--- THỐNG KÊ CHI TIẾT GIAO DỊCH ---")
print(f"Tổng số lệnh: {len(trades)}")
print(f"Tỷ lệ thắng (Win Rate): {win_rate:.2f}%")
print(f"Lợi nhuận trung bình/lệnh thắng: ${avg_win:.2f}")
print(f"Thua lỗ trung bình/lệnh thua: ${avg_loss:.2f}")
print(f"Hệ số lợi nhuận (Profit Factor): {profit_factor:.2f}")
# --- BIỂU ĐỒ 1: ML PERFORMANCE (Dùng Annotations để tránh lỗi texttemplate) ---
report = classification_report(actual_trend[:-1], df['prediction'].iloc[:-1], output_dict=True)

# Lấy dữ liệu cho lớp 0 và 1
z_data = [
    [report['0']['precision'], report['0']['recall'], report['0']['f1-score']],
    [report['1']['precision'], report['1']['recall'], report['1']['f1-score']]
]
x_labels = ['Precision', 'Recall', 'F1-Score']
y_labels = ['Dự báo Giảm (0)', 'Dự báo Tăng (1)']

# Khởi tạo Heatmap cơ bản
fig_ml = go.Figure(data=go.Heatmap(
    z=z_data,
    x=x_labels,
    y=y_labels,
    colorscale='RdYlGn',
    showscale=True
))

# Thêm con số vào từng ô bằng Annotations (Cách này chạy được trên mọi phiên bản)
annotations = []
for y_idx, row in enumerate(z_data):
    for x_idx, val in enumerate(row):
        annotations.append(
            dict(
                x=x_labels[x_idx],
                y=y_labels[y_idx],
                text=f"{val:.2f}",
                ax=0, ay=0,
                showarrow=False,
                font=dict(color='black', size=14)
            )
        )

fig_ml.update_layout(
    title="ML Performance: Độ chính xác dự báo xu hướng",
    annotations=annotations,
    height=400
)
fig_ml.show()
# A. Biểu đồ Backtesting & Tín hiệu (Kết hợp nến và Equity Curve)
fig = make_subplots(rows=2, cols=1, shared_xaxes=True, vertical_spacing=0.1, 
                    subplot_titles=("Giá & Tín hiệu giao dịch", "Đường cong tăng trưởng tài sản (Equity Curve)"))

# Subplot 1: Price & Signals
fig.add_trace(go.Scatter(x=df.index, y=df['close'], name='BTC Price', line=dict(color='gray')), row=1, col=1)
buys = df[df['entry_exit'] > 0]
sells = df[df['entry_exit'] < 0]
fig.add_trace(go.Scatter(x=buys.index, y=buys['close'], mode='markers', name='BUY', marker=dict(color='green', symbol='triangle-up', size=12)), row=1, col=1)
fig.add_trace(go.Scatter(x=sells.index, y=sells['close'], mode='markers', name='SELL', marker=dict(color='red', symbol='triangle-down', size=12)), row=1, col=1)

# Subplot 2: Portfolio Value
fig.add_trace(go.Scatter(x=df.index, y=df['portfolio_value'], name='Số dư tài khoản ($)', fill='tozeroy', line=dict(color='blue')), row=2, col=1)
fig.show()

# B. Biểu đồ Drawdown (Trực quan hóa rủi ro)
fig_dd = go.Figure()
fig_dd.add_trace(go.Scatter(x=df.index, y=df['drawdown'] * 100, fill='tozeroy', name='Drawdown %', line=dict(color='red')))
fig_dd.update_layout(title="Biểu đồ sụt giảm tài sản (Max Drawdown Over Time)", yaxis_title="Phần trăm sụt giảm (%)")
fig_dd.show()

# C. Feature Importance (Cái bạn đã làm)
importances = model.feature_importances_
feat_df = pd.DataFrame({'Feature': features_list, 'Importance': importances}).sort_values(by='Importance')
fig_imp = go.Figure(go.Bar(x=feat_df['Importance'], y=feat_df['Feature'], orientation='h', marker_color='teal'))
fig_imp.update_layout(title="Tầm quan trọng của các chỉ số kỹ thuật")
fig_imp.show()
# --- BỔ SUNG: TRADE METRIC TABLE (Danh sách chi tiết các lệnh) ---
# Lọc ra các điểm có phát sinh giao dịch
trades = df[df['entry_exit'] != 0].copy()

if len(trades) > 0:
    # Tính toán Profit/Loss cho từng nến giao dịch (đơn giản hóa)
    trades['Trade_Type'] = np.where(trades['entry_exit'] > 0, 'BUY', 'SELL')
    trades['Profit_Loss_USD'] = trades['portfolio_value'].diff()
    
    print("\n" + "="*50)
    print("TRADE METRIC TABLE (Danh sách giao dịch chi tiết)")
    print("="*50)
    # Hiển thị các cột quan trọng nhất
    display_cols = ['close', 'Trade_Type', 'portfolio_value', 'Profit_Loss_USD']
    print(trades[display_cols].tail(10)) # In 10 lệnh gần nhất
    print("="*50)
else:
    print("\nKhông có lệnh giao dịch nào được thực hiện trong khoảng thời gian này.")
print("Hoàn tất trực quan hóa toàn bộ hệ thống!")