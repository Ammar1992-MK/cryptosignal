import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from 'recharts';

const fmt = (v) => {
  if (v >= 1000) return `$${(v / 1000).toFixed(1)}k`;
  return `$${v.toFixed(2)}`;
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div
      style={{
        background: 'var(--bg2)',
        border: '1px solid var(--border2)',
        borderRadius: 8,
        padding: '8px 12px',
        fontSize: 12,
      }}>
      <div style={{ color: 'var(--text2)', marginBottom: 3 }}>
        {new Date(d.time).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}
      </div>
      <div style={{ color: 'var(--text)', fontFamily: 'DM Mono, monospace' }}>
        {fmt(d.close)}
      </div>
      {d.sma7 && (
        <div style={{ color: 'var(--blue)', fontSize: 11 }}>
          SMA7: {fmt(d.sma7)}
        </div>
      )}
      {d.sma20 && (
        <div style={{ color: 'var(--amber)', fontSize: 11 }}>
          SMA20: {fmt(d.sma20)}
        </div>
      )}
    </div>
  );
};

export default function PriceChart({ klines, color, signal }) {
  if (!klines || klines.length < 2) {
    return (
      <div
        style={{
          height: 160,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text3)',
          fontSize: 13,
        }}>
        Loading chart…
      </div>
    );
  }

  // Compute SMAs for overlay
  const closes = klines.map((k) => k.close);
  const data = klines.map((k, i) => {
    const sma7 =
      i >= 6 ? closes.slice(i - 6, i + 1).reduce((a, b) => a + b, 0) / 7 : null;
    const sma20 =
      i >= 19
        ? closes.slice(i - 19, i + 1).reduce((a, b) => a + b, 0) / 20
        : null;
    return { ...k, sma7, sma20 };
  });

  const prices = closes;
  const minP = Math.min(...prices) * 0.9995;
  const maxP = Math.max(...prices) * 1.0005;

  const areaColor =
    signal === 'LONG'
      ? 'var(--green)'
      : signal === 'SHORT'
        ? 'var(--red)'
        : color;
  const gradientId = `grad-${color.replace('#', '')}`;

  return (
    <div style={{ width: '100%', height: 170 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={areaColor} stopOpacity={0.18} />
              <stop offset="100%" stopColor={areaColor} stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="time"
            tickFormatter={(v) =>
              new Date(v).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            }
            interval={Math.floor(data.length / 4)}
            tick={{
              fill: 'var(--text3)',
              fontSize: 10,
              fontFamily: 'DM Mono, monospace',
            }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[minP, maxP]}
            tickFormatter={fmt}
            tick={{
              fill: 'var(--text3)',
              fontSize: 10,
              fontFamily: 'DM Mono, monospace',
            }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ stroke: 'var(--border)' }}
          />
          <Area
            type="monotone"
            dataKey="close"
            stroke={areaColor}
            strokeWidth={1.5}
            fill={`url(#${gradientId})`}
            dot={false}
            activeDot={{ r: 3, fill: areaColor, strokeWidth: 0 }}
          />
          <Area
            type="monotone"
            dataKey="sma7"
            stroke="var(--blue)"
            strokeWidth={1}
            strokeDasharray="3 3"
            fill="none"
            dot={false}
            activeDot={false}
          />
          <Area
            type="monotone"
            dataKey="sma20"
            stroke="var(--amber)"
            strokeWidth={1}
            strokeDasharray="3 3"
            fill="none"
            dot={false}
            activeDot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
      <div
        style={{
          display: 'flex',
          gap: 14,
          justifyContent: 'center',
          marginTop: -4,
        }}>
        {[
          ['Price', areaColor],
          ['SMA-7', 'var(--blue)'],
          ['SMA-20', 'var(--amber)'],
        ].map(([l, c]) => (
          <div
            key={l}
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div
              style={{ width: 18, height: 2, background: c, borderRadius: 1 }}
            />
            <span
              style={{
                color: 'var(--text3)',
                fontSize: 10,
                fontFamily: 'DM Mono, monospace',
              }}>
              {l}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
