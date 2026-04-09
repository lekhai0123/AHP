## Plan: Integrate AHP Module into Crypto Trading Website

**TL;DR** - Add a comprehensive AHP (Analytic Hierarchy Process) module to the existing crypto trading website for comparing and ranking cryptocurrencies based on criteria like Tech Score, Market Cap, Volume 24h, and Volatility. The module will include user-configurable pairwise comparisons, matrix visualizations, consistency checks, coin scoring, and rankings, integrated seamlessly without breaking existing functionality.

**Steps**
1. **Phase 1: Backend AHP Engine Setup** - Create AHP calculation logic in a new `ahp_model.py` file, including pairwise matrix generation, normalization, weight calculation, consistency checks, and coin scoring. Add mock data for Tech Score and compute Volatility from existing price data. *Parallel with Phase 2*
2. **Phase 2: Backend API Integration** - Create new route file `routes/ahp.py` with endpoints for AHP calculations, criteria management, and weight updates. Extend `config.py` with AHP constants and profiles. Update `main.py` to include the AHP router. Extend `binance_client.py` to fetch Market Cap data if needed (or use mock). *Depends on Phase 1*
3. **Phase 3: Frontend Types and API Client** - Update `types/index.ts` with AHP-related interfaces (AhpCriteria, AhpMatrix, AhpScore). Add AHP fetch functions to `api/client.ts`. *Parallel with Phase 1-2*
4. **Phase 4: Frontend AHP Components** - Create new components: `AhpPanel.tsx` for main AHP UI, `AhpMatrix.tsx` for criteria matrix display, `AhpRanking.tsx` for results, `AhpCharts.tsx` for visualizations (bar, radar, heatmap). Implement sliders for pairwise comparisons and profile presets. *Depends on Phase 3*
5. **Phase 5: Integrate into Pages** - Add AHP panel to `CoinDetail.tsx` and extend `Dashboard.tsx` to show AHP scores in the price table. Update `useWebSocket.ts` to handle AHP updates if real-time scoring is added. *Depends on Phase 4*
6. **Phase 6: Testing and Validation** - Run unit tests for AHP calculations, integrate with backtest to compare AHP vs ML signals, and perform end-to-end demo with mock data. Ensure no breaking changes to existing routes. *Depends on Phase 5*

**Relevant files**
- `backend/ahp_model.py` — New file for AHP computation logic
- `backend/routes/ahp.py` — New file for AHP API endpoints
- `backend/config.py` — Modify to add AHP profiles and constants
- `backend/main.py` — Modify to include AHP router
- `backend/binance_client.py` — Modify to fetch additional data like Market Cap
- `frontend/src/types/index.ts` — Modify to add AHP types
- `frontend/src/api/client.ts` — Modify to add AHP API functions
- `frontend/src/components/AhpPanel.tsx` — New component for AHP UI
- `frontend/src/components/AhpMatrix.tsx` — New component for matrix display
- `frontend/src/components/AhpRanking.tsx` — New component for ranking results
- `frontend/src/components/AhpCharts.tsx` — New component for charts
- `frontend/src/pages/CoinDetail.tsx` — Modify to add AHP panel
- `frontend/src/pages/Dashboard.tsx` — Modify to show AHP scores

**Verification**
1. Unit tests for AHP matrix calculations, normalization, and consistency checks in `backend/ahp_model.py`.
2. API tests for new AHP endpoints, ensuring they return correct data without affecting existing routes.
3. Frontend integration tests: Load AHP panel in CoinDetail, verify sliders update matrices and rankings in real-time.
4. Backtest comparison: Run historical backtests comparing AHP rankings vs ML signals vs buy-and-hold, using `backtest.py`.
5. End-to-end demo: Select 3-10 coins, adjust profiles/sliders, view matrices, check CR, and see updated rankings with charts.
6. Performance check: Ensure AHP calculations don't slow down real-time price updates via WebSocket.

**Decisions**
- Mock Tech Score data initially (random values 0-100) for demo, with option to integrate real API later.
- Volatility as cost criterion (lower is better) for conservative profile; configurable per profile.
- Use 3 preset profiles: Conservative (high Market Cap/Volume, low Volatility), Balanced (even weights), Aggressive (high Tech Score/Volume, accept higher Volatility).
- Render formulas using KaTeX in a collapsible panel for clarity.
- Keep AHP optional: if backend fails, UI shows fallback message without breaking existing features.
- Extend existing data structures without modifying core interfaces; add optional fields.

**Further Considerations**
1. Data source for Market Cap: Use CoinGecko API or mock if Binance doesn't provide directly.
2. Real-time updates: Decide if AHP scores update live with prices or on-demand only.
3. User persistence: Store user AHP preferences in localStorage or backend session.
