const TAG_COLORS = {
  crypto: 'var(--blue)',
  macro: 'var(--amber)',
  geo: 'var(--red)',
  fed: '#a78bfa',
  exchange: 'var(--green)',
};
const SENT_COLOR = {
  bullish: 'var(--green)',
  neutral: 'var(--text2)',
  bearish: 'var(--red)',
};
const TAG_LABELS = {
  crypto: 'Crypto',
  macro: 'Macro',
  geo: 'Global',
  fed: 'Fed',
  exchange: 'Exchange',
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (m < 1) return 'just now';
  if (h < 1) return `${m}m ago`;
  if (d < 1) return `${h}h ago`;
  return `${d}d ago`;
}

export default function NewsFeed({
  news,
  loading,
  aiLoading,
  filter,
  setFilter,
}) {
  const tags = ['all', 'crypto', 'macro', 'geo', 'fed'];

  const filtered =
    filter === 'all' ? news : news.filter((n) => n.tag === filter);

  return (
    <div>
      {/* Tag filter chips */}
      <div
        style={{
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          paddingBottom: 4,
          marginBottom: 14,
        }}>
        {tags.map((t) => (
          <button
            key={t}
            onClick={() => setFilter(t)}
            style={{
              padding: '5px 12px',
              borderRadius: 20,
              fontSize: 11,
              fontWeight: 600,
              whiteSpace: 'nowrap',
              background:
                filter === t ? TAG_COLORS[t] || 'var(--text)' : 'var(--bg3)',
              color:
                filter === t
                  ? t === 'all'
                    ? 'var(--bg)'
                    : '#080c14'
                  : 'var(--text2)',
              border: `1px solid ${filter === t ? 'transparent' : 'var(--border)'}`,
              transition: 'all 0.15s',
            }}>
            {TAG_LABELS[t] || 'All'}
          </button>
        ))}
      </div>

      {loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[...Array(5)].map((_, i) => (
            <div key={i} style={{ display: 'flex', gap: 10 }}>
              <div
                className="skeleton"
                style={{ width: 3, height: 52, borderRadius: 2, flexShrink: 0 }}
              />
              <div style={{ flex: 1 }}>
                <div
                  className="skeleton"
                  style={{ height: 14, marginBottom: 6 }}
                />
                <div
                  className="skeleton"
                  style={{ height: 10, width: '60%' }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && aiLoading && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            marginBottom: 10,
            color: 'var(--text2)',
            fontSize: 12,
          }}>
          <span
            className="spinning"
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              border: '2px solid var(--border2)',
              borderTopColor: 'var(--blue)',
              display: 'inline-block',
            }}
          />
          <span>AI is analyzing all fetched headlines...</span>
        </div>
      )}

      {!loading &&
        filtered.map((item, idx) => {
          const s = item.sentiment;
          const barColor = s
            ? SENT_COLOR[s.label] || 'var(--border2)'
            : 'var(--border)';
          return (
            <a
              key={item.id}
              href={item.link}
              target="_blank"
              rel="noreferrer"
              className="fade-up"
              style={{
                display: 'block',
                padding: '11px 0',
                borderBottom: '1px solid var(--border)',
                animationDelay: `${idx * 0.03}s`,
              }}>
              <div
                style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <div
                  style={{
                    width: 3,
                    minHeight: 42,
                    borderRadius: 2,
                    background: barColor,
                    flexShrink: 0,
                    marginTop: 2,
                  }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p
                    style={{
                      color: 'var(--text)',
                      fontSize: 13,
                      lineHeight: 1.5,
                      margin: '0 0 5px',
                      fontWeight: 500,
                    }}>
                    {item.title}
                  </p>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      flexWrap: 'wrap',
                    }}>
                    {/* Source tag */}
                    <span
                      style={{
                        color: TAG_COLORS[item.tag] || 'var(--text2)',
                        fontSize: 10,
                        fontWeight: 600,
                        background: `${TAG_COLORS[item.tag] || 'var(--text2)'}15`,
                        padding: '2px 6px',
                        borderRadius: 4,
                      }}>
                      {item.source}
                    </span>
                    <span style={{ color: 'var(--text3)', fontSize: 10 }}>
                      ·
                    </span>
                    <span style={{ color: 'var(--text3)', fontSize: 11 }}>
                      {timeAgo(item.date)}
                    </span>
                    {s && (
                      <>
                        <span style={{ color: 'var(--text3)', fontSize: 10 }}>
                          ·
                        </span>
                        <span
                          style={{
                            color: SENT_COLOR[s.label],
                            fontSize: 10,
                            fontWeight: 600,
                            textTransform: 'uppercase',
                            letterSpacing: 0.5,
                            background: `${SENT_COLOR[s.label]}15`,
                            padding: '2px 6px',
                            borderRadius: 4,
                          }}>
                          {s.label} {s.fallback ? '' : `${s.confidence}%`}
                        </span>
                      </>
                    )}
                    {!s && item.title && (
                      <span
                        style={{
                          color: 'var(--text3)',
                          fontSize: 10,
                          fontStyle: 'italic',
                        }}>
                        scoring…
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </a>
          );
        })}

      {!loading && filtered.length === 0 && (
        <p
          style={{
            color: 'var(--text3)',
            fontSize: 13,
            textAlign: 'center',
            padding: '30px 0',
          }}>
          No news for this filter yet.
        </p>
      )}
    </div>
  );
}
