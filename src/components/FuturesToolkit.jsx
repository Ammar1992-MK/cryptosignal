import { useEffect, useMemo, useState } from 'react';

const fmt = (n, d = 2) => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
};

function parsePrimaryTP(signal) {
  const raw = signal?.takeProfit || '';
  const first = raw.split('/')[0]?.replace(/[^0-9.]/g, '');
  const tp = parseFloat(first);
  return Number.isFinite(tp) ? tp : null;
}

export default function FuturesToolkit({ coin, ticker, signal, futuresMeta }) {
  const [side, setSide] = useState('LONG');
  const [accountSize, setAccountSize] = useState(1000);
  const [riskPct, setRiskPct] = useState(1);
  const [leverage, setLeverage] = useState(10);
  const [entry, setEntry] = useState('');
  const [stop, setStop] = useState('');

  useEffect(() => {
    if (!ticker?.price) return;
    const px = Number(ticker.price);
    setEntry(px.toFixed(2));
    const defaultStop = side === 'LONG' ? px * 0.99 : px * 1.01;
    setStop(defaultStop.toFixed(2));
  }, [ticker?.price, side]);

  const calc = useMemo(() => {
    const e = parseFloat(entry);
    const s = parseFloat(stop);
    if (!Number.isFinite(e) || !Number.isFinite(s) || e <= 0 || s <= 0) {
      return null;
    }

    const stopDistance = Math.abs(e - s);
    if (stopDistance <= 0) return null;

    const riskAmount = Math.max(
      0,
      Number(accountSize) * (Number(riskPct) / 100),
    );
    const qty = riskAmount / stopDistance;
    const notional = qty * e;
    const marginRequired = notional / Math.max(1, Number(leverage));

    const tp = parsePrimaryTP(signal);
    let rr = null;
    if (tp) {
      const rewardDistance = side === 'LONG' ? tp - e : e - tp;
      if (rewardDistance > 0) rr = rewardDistance / stopDistance;
    }

    // Rough isolated-mode estimate for quick sanity checks (not an exchange guarantee).
    const liq =
      side === 'LONG'
        ? e * (1 - 1 / Math.max(1, Number(leverage)) + 0.004)
        : e * (1 + 1 / Math.max(1, Number(leverage)) - 0.004);

    const liqBufferPct = Math.abs(((e - liq) / e) * 100);

    return {
      riskAmount,
      qty,
      notional,
      marginRequired,
      rr,
      liq,
      liqBufferPct,
      overMargin: marginRequired > Number(accountSize),
    };
  }, [entry, stop, accountSize, riskPct, leverage, signal, side]);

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
          marginBottom: 9,
        }}>
        <div>
          <div style={{ color: 'var(--text)', fontSize: 13, fontWeight: 700 }}>
            Futures Toolkit
          </div>
          <div style={{ color: 'var(--text2)', fontSize: 11 }}>
            Position sizing + funding context ({coin?.short || 'Pair'})
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 8,
          marginBottom: 10,
        }}>
        <div
          style={{
            background: 'var(--bg3)',
            borderRadius: 8,
            padding: '8px 9px',
          }}>
          <div style={{ color: 'var(--text3)', fontSize: 9, marginBottom: 3 }}>
            Funding (8h)
          </div>
          <div
            style={{
              color:
                (futuresMeta?.fundingRate || 0) >= 0
                  ? 'var(--green)'
                  : 'var(--red)',
              fontSize: 12,
              fontFamily: 'DM Mono, monospace',
              fontWeight: 600,
            }}>
            {futuresMeta
              ? `${(futuresMeta.fundingRate * 100).toFixed(4)}%`
              : '—'}
          </div>
        </div>
        <div
          style={{
            background: 'var(--bg3)',
            borderRadius: 8,
            padding: '8px 9px',
          }}>
          <div style={{ color: 'var(--text3)', fontSize: 9, marginBottom: 3 }}>
            Mark Price
          </div>
          <div
            style={{
              color: 'var(--text)',
              fontSize: 12,
              fontFamily: 'DM Mono, monospace',
            }}>
            {futuresMeta?.markPrice ? `$${fmt(futuresMeta.markPrice, 2)}` : '—'}
          </div>
        </div>
        <div
          style={{
            background: 'var(--bg3)',
            borderRadius: 8,
            padding: '8px 9px',
          }}>
          <div style={{ color: 'var(--text3)', fontSize: 9, marginBottom: 3 }}>
            Open Interest
          </div>
          <div
            style={{
              color: 'var(--text)',
              fontSize: 12,
              fontFamily: 'DM Mono, monospace',
            }}>
            {futuresMeta?.openInterest ? fmt(futuresMeta.openInterest, 0) : '—'}
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginBottom: 8,
        }}>
        <label style={{ color: 'var(--text2)', fontSize: 11 }}>
          Side
          <select
            value={side}
            onChange={(e) => setSide(e.target.value)}
            style={{
              width: '100%',
              marginTop: 3,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              borderRadius: 7,
              padding: '7px 8px',
              fontSize: 12,
            }}>
            <option value="LONG">LONG</option>
            <option value="SHORT">SHORT</option>
          </select>
        </label>
        <label style={{ color: 'var(--text2)', fontSize: 11 }}>
          Leverage
          <input
            value={leverage}
            type="number"
            min={1}
            max={125}
            onChange={(e) => setLeverage(Number(e.target.value) || 1)}
            style={{
              width: '100%',
              marginTop: 3,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              borderRadius: 7,
              padding: '7px 8px',
              fontSize: 12,
            }}
          />
        </label>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginBottom: 8,
        }}>
        <label style={{ color: 'var(--text2)', fontSize: 11 }}>
          Account (USDT)
          <input
            value={accountSize}
            type="number"
            min={1}
            onChange={(e) => setAccountSize(Number(e.target.value) || 0)}
            style={{
              width: '100%',
              marginTop: 3,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              borderRadius: 7,
              padding: '7px 8px',
              fontSize: 12,
            }}
          />
        </label>
        <label style={{ color: 'var(--text2)', fontSize: 11 }}>
          Risk % / trade
          <input
            value={riskPct}
            type="number"
            min={0.1}
            step={0.1}
            onChange={(e) => setRiskPct(Number(e.target.value) || 0)}
            style={{
              width: '100%',
              marginTop: 3,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              borderRadius: 7,
              padding: '7px 8px',
              fontSize: 12,
            }}
          />
        </label>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 8,
          marginBottom: 10,
        }}>
        <label style={{ color: 'var(--text2)', fontSize: 11 }}>
          Entry
          <input
            value={entry}
            type="number"
            min={0}
            onChange={(e) => setEntry(e.target.value)}
            style={{
              width: '100%',
              marginTop: 3,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              borderRadius: 7,
              padding: '7px 8px',
              fontSize: 12,
            }}
          />
        </label>
        <label style={{ color: 'var(--text2)', fontSize: 11 }}>
          Stop Loss
          <input
            value={stop}
            type="number"
            min={0}
            onChange={(e) => setStop(e.target.value)}
            style={{
              width: '100%',
              marginTop: 3,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              borderRadius: 7,
              padding: '7px 8px',
              fontSize: 12,
            }}
          />
        </label>
      </div>

      <div
        style={{
          background: 'var(--bg3)',
          borderRadius: 9,
          padding: '9px 10px',
        }}>
        {!calc && (
          <div style={{ color: 'var(--text3)', fontSize: 11 }}>
            Enter valid entry/stop values to calculate position size.
          </div>
        )}
        {calc && (
          <div
            style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            <div style={{ color: 'var(--text2)', fontSize: 11 }}>
              Max loss:{' '}
              <span
                style={{
                  color: 'var(--text)',
                  fontFamily: 'DM Mono, monospace',
                }}>
                ${fmt(calc.riskAmount, 2)}
              </span>
            </div>
            <div style={{ color: 'var(--text2)', fontSize: 11 }}>
              Position qty:{' '}
              <span
                style={{
                  color: 'var(--text)',
                  fontFamily: 'DM Mono, monospace',
                }}>
                {fmt(calc.qty, 4)}
              </span>
            </div>
            <div style={{ color: 'var(--text2)', fontSize: 11 }}>
              Notional:{' '}
              <span
                style={{
                  color: 'var(--text)',
                  fontFamily: 'DM Mono, monospace',
                }}>
                ${fmt(calc.notional, 2)}
              </span>
            </div>
            <div style={{ color: 'var(--text2)', fontSize: 11 }}>
              Margin needed:{' '}
              <span
                style={{
                  color: calc.overMargin ? 'var(--red)' : 'var(--text)',
                  fontFamily: 'DM Mono, monospace',
                }}>
                ${fmt(calc.marginRequired, 2)}
              </span>
            </div>
            <div style={{ color: 'var(--text2)', fontSize: 11 }}>
              R:R vs TP1:{' '}
              <span
                style={{
                  color: 'var(--text)',
                  fontFamily: 'DM Mono, monospace',
                }}>
                {calc.rr ? calc.rr.toFixed(2) : '—'}
              </span>
            </div>
            <div style={{ color: 'var(--text2)', fontSize: 11 }}>
              Liq buffer:{' '}
              <span
                style={{
                  color: calc.liqBufferPct < 5 ? 'var(--red)' : 'var(--text)',
                  fontFamily: 'DM Mono, monospace',
                }}>
                {fmt(calc.liqBufferPct, 2)}%
              </span>
            </div>
          </div>
        )}
      </div>

      <div style={{ color: 'var(--text3)', fontSize: 10, marginTop: 8 }}>
        Uses public free Binance + local math. Liquidation figure is an
        estimate; verify final values on Binance order form.
      </div>
    </div>
  );
}
