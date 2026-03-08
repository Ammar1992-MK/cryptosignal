const STYLES = {
  LONG: {
    color: 'var(--green)',
    bg: 'var(--green2)',
    border: 'var(--green2)',
    icon: '▲',
    label: 'LONG',
  },
  SHORT: {
    color: 'var(--red)',
    bg: 'var(--red2)',
    border: 'var(--red2)',
    icon: '▼',
    label: 'SHORT',
  },
  NEUTRAL: {
    color: 'var(--text2)',
    bg: 'var(--bg3)',
    border: 'var(--border)',
    icon: '◆',
    label: 'NEUTRAL',
  },
};
const RISK_COLOR = {
  LOW: 'var(--green)',
  MEDIUM: 'var(--amber)',
  HIGH: 'var(--red)',
};
const SENT_COLOR = {
  bullish: 'var(--green)',
  neutral: 'var(--text2)',
  bearish: 'var(--red)',
};

function Row({ label, value, mono, color }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '7px 0',
        borderBottom: '1px solid var(--border)',
      }}>
      <span style={{ color: 'var(--text2)', fontSize: 12 }}>{label}</span>
      <span
        style={{
          color: color || 'var(--text)',
          fontSize: 12,
          fontFamily: mono ? 'DM Mono, monospace' : 'inherit',
          fontWeight: mono ? 500 : 400,
        }}>
        {value}
      </span>
    </div>
  );
}

export default function SignalCard({
  signal,
  coin,
  loading,
  explanation,
  explanationLoading,
}) {
  if (loading)
    return (
      <div>
        {/* Skeleton for main signal banner */}
        <div
          style={{
            background: 'var(--bg2)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '16px 18px',
            marginBottom: 14,
          }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}>
            <div style={{ flex: 1 }}>
              <div
                className="skeleton"
                style={{
                  height: 24,
                  width: 120,
                  marginBottom: 8,
                  borderRadius: 6,
                }}
              />
              <div
                className="skeleton"
                style={{ height: 12, width: 180, borderRadius: 4 }}
              />
            </div>
            <div style={{ textAlign: 'right' }}>
              <div
                className="skeleton"
                style={{
                  height: 28,
                  width: 60,
                  marginBottom: 4,
                  borderRadius: 6,
                }}
              />
              <div
                className="skeleton"
                style={{ height: 10, width: 50, borderRadius: 4 }}
              />
            </div>
          </div>
          <div
            className="skeleton"
            style={{ height: 3, marginBottom: 14, borderRadius: 2 }}
          />
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: 8,
            }}>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                style={{
                  background: 'var(--bg3)',
                  borderRadius: 8,
                  padding: '8px 10px',
                }}>
                <div
                  className="skeleton"
                  style={{
                    height: 9,
                    width: 50,
                    marginBottom: 5,
                    borderRadius: 3,
                  }}
                />
                <div
                  className="skeleton"
                  style={{ height: 11, width: '80%', borderRadius: 4 }}
                />
              </div>
            ))}
          </div>
        </div>
        {/* Skeleton for sections */}
        {[1, 2].map((i) => (
          <div
            key={i}
            style={{
              background: 'var(--bg2)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '12px 16px',
              marginBottom: 10,
            }}>
            <div
              className="skeleton"
              style={{
                height: 10,
                width: 100,
                marginBottom: 8,
                borderRadius: 4,
              }}
            />
            <div
              className="skeleton"
              style={{ height: 12, marginBottom: 6, borderRadius: 4 }}
            />
            <div
              className="skeleton"
              style={{ height: 12, marginBottom: 6, borderRadius: 4 }}
            />
            <div className="skeleton" style={{ height: 12, borderRadius: 4 }} />
          </div>
        ))}
      </div>
    );
  if (!signal) return null;

  const ss = STYLES[signal.signal] || STYLES.NEUTRAL;
  const rc = RISK_COLOR[signal.riskLevel] || '#8892a4';

  return (
    <div className="fade-up">
      {/* Main signal banner */}
      <div
        style={{
          background: ss.bg,
          border: `1px solid ${ss.border}`,
          borderRadius: 12,
          padding: '16px 18px',
          marginBottom: 14,
        }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 12,
          }}>
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 4,
              }}>
              <span
                style={{
                  color: ss.color,
                  fontSize: 22,
                  fontWeight: 700,
                  fontFamily: 'DM Mono, monospace',
                  letterSpacing: 1,
                }}>
                {ss.icon} {ss.label}
              </span>
              <span
                style={{
                  background: `${rc}18`,
                  color: rc,
                  fontSize: 10,
                  fontWeight: 600,
                  padding: '2px 8px',
                  borderRadius: 20,
                  letterSpacing: 0.8,
                }}>
                {signal.riskLevel} RISK
              </span>
            </div>
            <p style={{ color: 'var(--text3)', fontSize: 11, margin: 0 }}>
              {coin.symbol}/USDT · Generated{' '}
              {new Date(signal.generatedAt).toLocaleTimeString()}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                color: 'var(--text)',
                fontSize: 28,
                fontWeight: 700,
                fontFamily: 'DM Mono, monospace',
                lineHeight: 1,
              }}>
              {signal.confidence}
              <span style={{ fontSize: 16 }}>%</span>
            </div>
            <div style={{ color: 'var(--text3)', fontSize: 10, marginTop: 2 }}>
              confidence
            </div>
          </div>
        </div>

        {/* Confidence bar */}
        <div
          style={{
            height: 3,
            background: 'var(--border)',
            borderRadius: 2,
            marginBottom: 14,
          }}>
          <div
            style={{
              height: '100%',
              width: `${signal.confidence}%`,
              background: `linear-gradient(90deg,${ss.color}88,${ss.color})`,
              borderRadius: 2,
              transition: 'width 1s ease',
            }}
          />
        </div>

        {/* Levels grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr 1fr',
            gap: 8,
          }}>
          {[
            ['Entry Zone', signal.entryZone, 'var(--text2)'],
            ['Stop Loss', signal.stopLoss, 'var(--red)'],
            ['Take Profit', signal.takeProfit, 'var(--green)'],
          ].map(([l, v, c]) => (
            <div
              key={l}
              style={{
                background: 'var(--bg)',
                borderRadius: 8,
                padding: '8px 10px',
              }}>
              <div
                style={{
                  color: 'var(--text3)',
                  fontSize: 9,
                  textTransform: 'uppercase',
                  letterSpacing: 0.8,
                  marginBottom: 3,
                }}>
                {l}
              </div>
              <div
                style={{
                  color: c,
                  fontSize: 11,
                  fontFamily: 'DM Mono, monospace',
                  fontWeight: 500,
                  wordBreak: 'break-all',
                  lineHeight: 1.4,
                }}>
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Arabic Explanation */}
      {(explanationLoading || explanation) && (
        <div
          style={{
            background: 'var(--bg2)',
            border: `1px solid ${ss.border}`,
            borderRadius: 14,
            padding: '18px 20px',
            marginBottom: 12,
            direction: 'rtl',
            textAlign: 'right',
            fontFamily: 'system-ui, -apple-system, sans-serif',
          }}>
          <div
            style={{
              color: 'var(--text2)',
              fontSize: 12,
              marginBottom: 10,
              fontWeight: 700,
              letterSpacing: 0.2,
            }}>
            🤖 التفسير الذكي للإشارة
          </div>
          <div
            style={{
              color: 'var(--text)',
              fontSize: 16,
              lineHeight: 1.9,
              fontWeight: 500,
            }}>
            {explanationLoading ? (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: 'var(--text2)',
                  fontSize: 13,
                  direction: 'ltr',
                }}>
                <span
                  className="spinning"
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: '50%',
                    border: '2px solid var(--border2)',
                    borderTopColor: 'var(--blue)',
                    display: 'inline-block',
                  }}
                />
                <span>Translating AI explanation to Arabic...</span>
              </div>
            ) : (
              explanation
            )}
          </div>
        </div>
      )}

      {/* Technicals */}
      <div
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '12px 16px',
          marginBottom: 10,
        }}>
        <p
          style={{
            color: 'var(--text3)',
            fontSize: 10,
            textTransform: 'uppercase',
            letterSpacing: 1,
            marginBottom: 8,
          }}>
          Technical Indicators
        </p>
        <Row
          label="RSI-14"
          value={signal.technicals.rsi}
          mono
          color={
            signal.technicals.rsi > 70
              ? 'var(--red)'
              : signal.technicals.rsi < 30
                ? 'var(--green)'
                : 'var(--text)'
          }
        />
        <Row label="SMA-7" value={`$${signal.technicals.sma7}`} mono />
        <Row label="SMA-20" value={`$${signal.technicals.sma20}`} mono />
      </div>

      {/* Sentiment */}
      <div
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '12px 16px',
          marginBottom: 10,
        }}>
        <p
          style={{
            color: 'var(--text3)',
            fontSize: 10,
            textTransform: 'uppercase',
            letterSpacing: 1,
            marginBottom: 8,
          }}>
          RoBERTa Sentiment · {signal.sentiment.total} articles
        </p>
        <div
          style={{
            display: 'flex',
            height: 6,
            borderRadius: 3,
            overflow: 'hidden',
            gap: 2,
            marginBottom: 8,
          }}>
          {[
            [signal.sentiment.bull, 'var(--green)'],
            [
              signal.sentiment.total -
                signal.sentiment.bull -
                signal.sentiment.bear,
              'var(--text2)',
            ],
            [signal.sentiment.bear, 'var(--red)'],
          ]
            .filter(([n]) => n > 0)
            .map(([n, c], i) => (
              <div
                key={i}
                style={{ flex: n, background: c, borderRadius: 3 }}
              />
            ))}
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {[
            ['Bullish', signal.sentiment.bull, 'var(--green)'],
            ['Bearish', signal.sentiment.bear, 'var(--red)'],
          ].map(([l, n, c]) => (
            <div
              key={l}
              style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <div
                style={{ width: 8, height: 8, borderRadius: 2, background: c }}
              />
              <span style={{ color: 'var(--text2)', fontSize: 11 }}>
                {l}: {n}
              </span>
            </div>
          ))}
          <span
            style={{ color: 'var(--text3)', fontSize: 11, marginLeft: 'auto' }}>
            Avg confidence: {signal.sentiment.avgConf}%
          </span>
        </div>
      </div>

      {/* Key factors */}
      {signal.factors.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {signal.factors.map((f, i) => (
            <span
              key={i}
              style={{
                background: 'var(--bg2)',
                color: 'var(--text2)',
                fontSize: 11,
                padding: '5px 10px',
                borderRadius: 20,
                border: '1px solid var(--border)',
              }}>
              {f}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
