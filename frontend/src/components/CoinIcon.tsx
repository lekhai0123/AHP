import React, { useEffect, useState } from 'react'

interface CoinIconProps {
  symbol: string
  className?: string
  size?: number
}

const COIN_ICON_MAP: Record<string, string> = {
  BTC: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/btc.png',
  ETH: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/eth.png',
  SOL: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/sol.png',
  BNB: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/bnb.png',
  XRP: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/xrp.png',
  ADA: 'https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/ada.png'
}

export const CoinIcon: React.FC<CoinIconProps> = ({ symbol, className, size = 32 }) => {
  const [error, setError] = useState(false)

  useEffect(() => {
    setError(false)
  }, [symbol])

  const baseSymbol = symbol.endsWith('USDT')
    ? symbol.slice(0, -4).toUpperCase()
    : symbol.toUpperCase()

  const iconUrl = COIN_ICON_MAP[baseSymbol] || `https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/${baseSymbol.toLowerCase()}.png`

  if (error || !iconUrl) {
    return (
      <div
        className={className}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--accent-blue-dim)',
          color: 'var(--accent-blue)',
          fontSize: size * 0.4,
          fontWeight: 700,
          border: '1px solid var(--accent-blue)'
        }}
      >
        {baseSymbol.slice(0, 2)}
      </div>
    )
  }

  return (
    <img
      src={iconUrl}
      alt={symbol}
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        objectFit: 'contain',
        background: 'rgba(255,255,255,0.05)',
        padding: size * 0.1
      }}
      onError={() => setError(true)}
    />
  )
}