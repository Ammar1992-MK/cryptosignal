export default function SignalHistory({ history, coin }) {
  if (!history || history.length === 0) {
    return (
      <div
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '16px',
          marginBottom: 14,
          textAlign: 'center',
        }}>
        <p style={{ color: 'var(--text3)', fontSize: 12, margin: 0 }}>
          No signal history yet. Check back after the first refresh.
        </p>
      </div>
    );
  }

  const sortedHistory = [...history].sort((a, b) => b.timestamp - a.timestamp);
  const latestSignal = sortedHistory[0];

  // Group by hour for mini chart
  const hourlyData = {};
  sortedHistory.forEach((s) => {
    const hourKey = Math.floor(s.timestamp / (60 * 60 * 1000));
    if (!hourlyData[hourKey]) {
      hourlyData[hourKey] = [];
    }
    hourlyData[hourKey].push(s);
  });

  const hoursAgo = Object.keys(hourlyData)
    .map(Number)
    .sort((a, b) => b - a)
    .slice(0, 24);

  return (
    <div
      style={{
        background: 'var(--bg2)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '14px 16px',
        marginBottom: 14,
      }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
        }}>
        <p
          style={{
            color: 'var(--text3)',
            fontSize: 10,
            textTransform: 'uppercase',
            letterSpacing: 1,
            margin: 0,
          }}>
          📊 24h Signal History
        </p>
        <span style={{ color: 'var(--text3)', fontSize: 10 }}>
          {sortedHistory.length} updates
        </span>
      </div>

      {/* Mini timeline chart */}
      <div
        style={{
          display: 'flex',
          gap: 2,
          height: 40,
          alignItems: 'flex-end',
          marginBottom: 12,
          padding: '0 2px',
        }}>
        {hoursAgo.reverse().map((hourKey) => {
          const signals = hourlyData[hourKey];
          const avgSignal = signals[0]; // Use most recent in hour
          const color =
            avgSignal.signal === 'LONG'
              ? 'var(--green)'
              : avgSignal.signal === 'SHORT'
                ? 'var(--red)'
                : 'var(--text3)';
          const height = Math.max(10, (avgSignal.confidence / 100) * 40);

          return (
            <div
              key={hourKey}
              style={{
                flex: 1,
                background: color,
                height: `${height}px`,
                borderRadius: 2,
                opacity: 0.7,
                transition: 'opacity 0.2s',
              }}
              title={`${new Date(hourKey * 60 * 60 * 1000).toLocaleTimeString()}: ${avgSignal.signal} (${avgSignal.confidence}%)`}
            />
          );
        })}
      </div>

      {/* Recent changes */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {sortedHistory.slice(0, 3).map((sig, idx) => {
          const timeAgo = Math.floor(
            (Date.now() - sig.timestamp) / (60 * 1000),
          );
          const hours = Math.floor(timeAgo / 60);
          const minutes = timeAgo % 60;
          const timeStr =
            hours > 0 ? `${hours}h ${minutes}m ago` : `${minutes}m ago`;

          const color =
            sig.signal === 'LONG'
              ? 'var(--green)'
              : sig.signal === 'SHORT'
                ? 'var(--red)'
                : 'var(--text2)';

          return (
            <div
              key={sig.timestamp}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 8px',
                background: idx === 0 ? 'var(--bg3)' : 'transparent',
                borderRadius: 6,
                border: idx === 0 ? '1px solid var(--border)' : 'none',
              }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: color,
                  }}
                />
                <span
                  style={{
                    color: 'var(--text)',
                    fontSize: 11,
                    fontWeight: idx === 0 ? 600 : 400,
                    fontFamily: 'DM Mono, monospace',
                  }}>
                  {sig.signal}
                </span>
                <span style={{ color: 'var(--text3)', fontSize: 10 }}>
                  {sig.confidence}%
                </span>
              </div>
              <span style={{ color: 'var(--text3)', fontSize: 10 }}>
                {timeStr}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
