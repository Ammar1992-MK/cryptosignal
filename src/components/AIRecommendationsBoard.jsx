const ACTION_COLOR = {
  LONG: 'var(--green)',
  SHORT: 'var(--red)',
  NEUTRAL: 'var(--text2)',
};

function rankScore(signal) {
  if (!signal) return 0;
  const base = signal.signal === 'NEUTRAL' ? 0 : 20;
  return base + (signal.confidence || 0);
}

function recommendationText(signal) {
  if (!signal) return 'Waiting for AI...';
  if (signal.signal === 'LONG') return 'Open LONG setup';
  if (signal.signal === 'SHORT') return 'Open SHORT setup';
  return 'Stay sidelined';
}

export default function AIRecommendationsBoard({
  coins,
  signals,
  tickers,
  loading,
  onSelectCoin,
}) {
  const rows = coins
    .map((coin) => ({
      coin,
      signal: signals[coin.symbol],
      ticker: tickers[coin.symbol],
    }))
    .sort((a, b) => rankScore(b.signal) - rankScore(a.signal));

  const strongest = rows.find(
    (r) =>
      r.signal && r.signal.signal !== 'NEUTRAL' && r.signal.confidence >= 60,
  );

  return (
    <div
      style={{
        background: 'var(--bg2)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '12px 14px',
        marginBottom: 14,
      }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}>
        <div>
          <div style={{ color: 'var(--text)', fontSize: 13, fontWeight: 700 }}>
            AI Recommendations
          </div>
          <div style={{ color: 'var(--text2)', fontSize: 11 }}>
            Auto-ranked LONG/SHORT calls for all tracked coins
          </div>
        </div>
        {strongest && (
          <div
            style={{
              color: ACTION_COLOR[strongest.signal.signal],
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
            }}>
            Top: {strongest.coin.short} {strongest.signal.signal}
          </div>
        )}
      </div>

      {loading && (
        <div style={{ color: 'var(--text3)', fontSize: 12 }}>
          Building recommendations...
        </div>
      )}

      {!loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {rows.map(({ coin, signal, ticker }) => (
            <button
              key={coin.symbol}
              onClick={() => onSelectCoin(coin)}
              style={{
                width: '100%',
                textAlign: 'left',
                background: 'var(--bg3)',
                border: '1px solid var(--border)',
                borderRadius: 9,
                padding: '9px 10px',
                cursor: 'pointer',
              }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 3,
                }}>
                <div
                  style={{
                    color: 'var(--text)',
                    fontSize: 12,
                    fontWeight: 700,
                  }}>
                  {coin.short}
                  <span
                    style={{
                      color: 'var(--text3)',
                      marginLeft: 6,
                      fontSize: 10,
                      fontWeight: 500,
                    }}>
                    ${ticker?.price?.toFixed ? ticker.price.toFixed(2) : '—'}
                  </span>
                </div>
                <div
                  style={{
                    color: signal
                      ? ACTION_COLOR[signal.signal]
                      : 'var(--text3)',
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: 0.4,
                    textTransform: 'uppercase',
                  }}>
                  {signal
                    ? `${signal.signal} ${signal.confidence}%`
                    : 'Loading'}
                </div>
              </div>
              <div style={{ color: 'var(--text2)', fontSize: 11 }}>
                {recommendationText(signal)}
              </div>
              {signal?.factors?.[0] && (
                <div
                  style={{ color: 'var(--text3)', fontSize: 10, marginTop: 3 }}>
                  Why: {signal.factors[0]}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
