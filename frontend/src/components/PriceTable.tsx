import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { MarketCoin } from "../types";
import type { PriceMap } from "../hooks/useWebSocket";
import { CoinIcon } from "./CoinIcon";
import styles from "./PriceTable.module.css";

interface Props {
  coins: MarketCoin[];
  prices: PriceMap;
  onCoinSelect?: (selectedCoins: MarketCoin[]) => void;
}

function formatVolume(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
  return `$${v.toLocaleString()}`;
}

const PriceTable: React.FC<Props> = ({ coins, prices, onCoinSelect }) => {
  const navigate = useNavigate();
  const [selectedCoins, setSelectedCoins] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (onCoinSelect) {
      const selected = coins.filter(coin => selectedCoins.has(coin.symbol));
      onCoinSelect(selected);
    }
  }, [selectedCoins, coins, onCoinSelect]);

  const allSymbols = useMemo(() => coins.map(coin => coin.symbol), [coins]);

  const allSelected = coins.length > 0 && allSymbols.every(symbol => selectedCoins.has(symbol));
  const someSelected = allSymbols.some(symbol => selectedCoins.has(symbol));

  const toggleCoinSelection = (symbol: string) => {
    setSelectedCoins(prev => {
      const next = new Set(prev);
      if (next.has(symbol)) {
        next.delete(symbol);
      } else {
        next.add(symbol);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    setSelectedCoins(prev => {
      const isAllSelected = coins.length > 0 && allSymbols.every(symbol => prev.has(symbol));
      if (isAllSelected) {
        return new Set();
      }
      return new Set(allSymbols);
    });
  };

  const isSelected = (symbol: string) => selectedCoins.has(symbol);

  return (
    <div className={styles.section}>
      <div className={styles.tableWrapper}>
        <table>
          <thead>
            <tr>
              <th style={{ width: 44, textAlign: 'center' }}>#</th>

              {onCoinSelect && (
                <th style={{ width: 44, textAlign: 'center' }}>
                  <div
                    style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    onClick={e => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={input => {
                        if (input) input.indeterminate = !allSelected && someSelected;
                      }}
                      onChange={toggleSelectAll}
                      className={styles.checkbox}
                    />
                  </div>
                </th>
              )}

              <th>Đồng coin</th>
              <th style={{ textAlign: 'right' }}>Giá</th>
              <th style={{ textAlign: 'right' }}>Thay đổi 24h</th>
              <th style={{ textAlign: 'right' }}>Khối lượng (24h)</th>
            </tr>
          </thead>

          <tbody>
            {coins.map((coin, idx) => {
              const live = prices[coin.symbol];
              const price = live?.price ?? coin.price;
              const change = live?.change ?? coin["24h_change"];
              const volume = live?.volume ?? coin.volume;
              const isPos = change >= 0;

              return (
                <tr
                  key={coin.symbol}
                  onClick={() => navigate(`/coin/${coin.symbol}`)}
                  className={`${styles.row} ${isSelected(coin.symbol) ? styles.selectedRow : ""}`}
                >
                  <td className={styles.rankCell} style={{ textAlign: 'center' }}>
                    {idx + 1}
                  </td>

                  {onCoinSelect && (
                    <td style={{ textAlign: 'center' }}>
                      <div
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                        onClick={e => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected(coin.symbol)}
                          onChange={() => toggleCoinSelection(coin.symbol)}
                          className={styles.checkbox}
                        />
                      </div>
                    </td>
                  )}

                  <td>
                    <div className={styles.coinCell}>
                      <CoinIcon 
                        symbol={coin.symbol} 
                        className={styles.coinLogo} 
                        size={32}
                      />
                      <div>
                        <p className={styles.coinName}>
                          {coin.symbol.replace("USDT", "")}
                        </p>
                        <p className={styles.coinSymbol}>
                          {coin.symbol}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className={styles.priceCell}>
                    ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </td>

                  <td className={styles.changeCell}>
                    <span
                      className={`${styles.changeBadge} ${isPos ? styles.changeUp : styles.changeDown}`}
                    >
                      {isPos ? "▲" : "▼"} {Math.abs(change).toFixed(2)}%
                    </span>
                  </td>

                  <td className={styles.volumeCell}>
                    {formatVolume(volume)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default PriceTable;