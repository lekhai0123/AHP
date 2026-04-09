# CryptoView Dashboard — Setup & Run Guide

## Prerequisites
- **Conda environment `crypto`** (Python 3.7 + scikit-learn 0.23.1 + TA-Lib 0.4.19)
- **Node.js** (v16+)

## Quick Start

### 1. Backend
```bash
cd backend
conda env create -f environment.yml
conda activate crypto
python -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

### 2. Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```

### 3. Open browser
Navigate to **http://localhost:5173/**

## Project Structure
```
c:\Project\AHP\trading\
├── random_forest_model_2.joblib   # ML model (original)
├── README.md                      # Setup & run guide
├── val.py                         # Original backtest script
├── backend/
│   ├── ahp_model.py               # AHP calculation logic
│   ├── backtest.py                # Backtest engine
│   ├── binance_client.py          # Async Binance REST client
│   ├── config.py                  # Constants & paths
│   ├── environment.yml            # Conda environment definition
│   ├── indicators.py              # TA-Lib technical indicators
│   ├── main.py                    # FastAPI entry point
│   ├── ml_model.py                # Model loader & prediction
│   ├── test_ws.json               # WebSocket test payload
│   ├── websocket_manager.py       # WebSocket connection manager
│   └── routes/
│       ├── __init__.py
│       ├── ahp.py                 # AHP API endpoints
│       ├── backtest_route.py      # GET /api/backtest
│       ├── coin.py                # GET /api/coin/{symbol}
│       ├── market.py              # GET /api/market
│       ├── signal.py              # GET /api/signal/{symbol}
│       └── ...
├── design-system/
│   └── ahp-trading/
│       ├── MASTER.md
│       └── pages/
├── frontend/
│   ├── design-system-output.md
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   ├── README.md
│   ├── tsconfig.app.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   ├── vite.config.ts
│   ├── public/
│   └── src/
│       ├── App.css
│       ├── App.tsx                # React Router
│       ├── index.css
│       ├── main.tsx
│       ├── api/
│       │   └── client.ts          # Axios API client
│       ├── assets/
│       ├── components/
│       │   ├── AhpCharts.tsx
│       │   ├── AhpMatrix.tsx
│       │   ├── AhpMatrixEditor.tsx
│       │   ├── AhpPanel.module.css
│       │   ├── AhpPanel.tsx
│       │   ├── AhpRanking.tsx
│       │   ├── BacktestCharts.module.css
│       │   ├── BacktestCharts.tsx
│       │   ├── BacktestPanel.module.css
│       │   ├── BacktestPanel.tsx
│       │   ├── CandlestickChart.tsx
│       │   ├── CoinIcon.tsx
│       │   ├── PriceTable.module.css
│       │   ├── PriceTable.tsx
│       │   ├── SignalPanel.module.css
│       │   ├── SignalPanel.tsx
│       │   └── layout/
│       ├── context/
│       ├── hooks/
│       │   ├── useTheme.ts
│       │   └── useWebSocket.ts    # Realtime price hook
│       ├── pages/
│       │   ├── CoinDetail.module.css
│       │   ├── CoinDetail.tsx     # Coin detail page
│       │   ├── Dashboard.module.css
│       │   └── Dashboard.tsx      # Main dashboard
│       ├── styles/
│       │   ├── global.css
│       │   └── variables.css
│       └── types/
│           └── index.ts           # TypeScript interfaces
```
