import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  fetchTickers,
  fetchKlines,
  fetchAllNews,
  classifyBatchWithCryptoBERT,
  computeSignal,
  generateArabicExplanation,
} from './api.js';
import PriceChart from './components/PriceChart.jsx';
import SignalCard from './components/SignalCard.jsx';
import NewsFeed from './components/NewsFeed.jsx';
import SignalHistory from './components/SignalHistory.jsx';
import AIRecommendationsBoard from './components/AIRecommendationsBoard.jsx';

// ── Coin config ────────────────────────────────────────────────────────────────
const COINS = [
  {
    symbol: 'BTCUSDT',
    base: 'BTC',
    name: 'Bitcoin',
    color: '#f7931a',
    short: 'BTC',
  },
  {
    symbol: 'ETHUSDT',
    base: 'ETH',
    name: 'Ethereum',
    color: '#627eea',
    short: 'ETH',
  },
  {
    symbol: 'BNBUSDT',
    base: 'BNB',
    name: 'BNB',
    color: '#f3ba2f',
    short: 'BNB',
  },
  {
    symbol: 'ADAUSDT',
    base: 'ADA',
    name: 'Cardano',
    color: '#0033ad',
    short: 'ADA',
  },
  {
    symbol: 'XRPUSDT',
    base: 'XRP',
    name: 'Ripple',
    color: '#23292f',
    short: 'XRP',
  },
];

const REFRESH_MS = 60 * 60 * 1000; // 1 hour
const MAX_SCORING_ARTICLES = 24;
const SENTIMENT_CACHE_KEY = 'cs_sentiment_cache_v1';

const fmt = (n) => {
  if (!n && n !== 0) return '—';
  if (n >= 1000)
    return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
};

// ── HF Token setup modal ───────────────────────────────────────────────────────
function TokenModal({ onSave }) {
  const [val, setVal] = useState('');
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.88)',
        zIndex: 200,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
      <div
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--border2)',
          borderRadius: 16,
          padding: 28,
          maxWidth: 420,
          width: '100%',
        }}>
        <div style={{ fontSize: 28, marginBottom: 10 }}>🤗</div>
        <h2
          style={{
            color: 'var(--text)',
            fontSize: 18,
            fontWeight: 600,
            marginBottom: 8,
          }}>
          Add your HuggingFace Token
        </h2>
        <p
          style={{
            color: 'var(--text2)',
            fontSize: 13,
            lineHeight: 1.7,
            marginBottom: 6,
          }}>
          The app uses{' '}
          <strong style={{ color: 'var(--text)' }}>CryptoBERT</strong> — a model
          fine-tuned on 3.2M crypto posts — to score each headline as Bullish /
          Neutral / Bearish.
        </p>
        <p
          style={{
            color: 'var(--text2)',
            fontSize: 13,
            lineHeight: 1.7,
            marginBottom: 18,
          }}>
          To use it you need a{' '}
          <strong style={{ color: 'var(--text)' }}>
            free HuggingFace account
          </strong>{' '}
          (no credit card):
        </p>
        <ol
          style={{
            color: 'var(--text2)',
            fontSize: 13,
            lineHeight: 1.9,
            paddingLeft: 20,
            marginBottom: 20,
          }}>
          <li>
            Go to{' '}
            <a
              href="https://huggingface.co/join"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--blue)' }}>
              huggingface.co/join
            </a>{' '}
            → sign up free
          </li>
          <li>
            Go to{' '}
            <a
              href="https://huggingface.co/settings/tokens"
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--blue)' }}>
              Settings → Access Tokens
            </a>
          </li>
          <li>
            Click <strong style={{ color: 'var(--text)' }}>New token</strong> →
            type "read" → Create
          </li>
          <li>Copy & paste it below</li>
        </ol>
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="hf_xxxxxxxxxxxxxxxxxxxxxxxx"
          style={{
            width: '100%',
            background: 'var(--bg3)',
            border: '1px solid var(--border2)',
            borderRadius: 8,
            padding: '10px 14px',
            color: 'var(--text)',
            fontSize: 13,
            fontFamily: 'DM Mono, monospace',
            marginBottom: 12,
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            onClick={() => val.trim() && onSave(val.trim())}
            disabled={!val.trim()}
            style={{
              flex: 1,
              background: val.trim() ? 'var(--blue)' : 'var(--bg4)',
              color: val.trim() ? '#000' : 'var(--text3)',
              border: 'none',
              borderRadius: 9,
              padding: '11px',
              fontWeight: 600,
              fontSize: 13,
              cursor: val.trim() ? 'pointer' : 'not-allowed',
            }}>
            Save Token & Start
          </button>
          <button
            onClick={() => onSave('')}
            style={{
              flex: 1,
              background: 'var(--bg3)',
              color: 'var(--text2)',
              border: '1px solid var(--border)',
              borderRadius: 9,
              padding: '11px',
              fontSize: 13,
              cursor: 'pointer',
            }}>
            Skip (keyword fallback)
          </button>
        </div>
        <p
          style={{
            color: 'var(--text3)',
            fontSize: 11,
            marginTop: 12,
            textAlign: 'center',
          }}>
          Token is stored only in your browser's localStorage. Never sent
          anywhere except HuggingFace.
        </p>
      </div>
    </div>
  );
}

// ── Disclaimer modal ───────────────────────────────────────────────────────────
function Disclaimer({ onAccept }) {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0,0,0,0.92)',
        zIndex: 300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}>
      <div
        style={{
          background: 'var(--bg2)',
          border: '1px solid var(--amber2)',
          borderRadius: 16,
          padding: 28,
          maxWidth: 400,
          width: '100%',
        }}>
        <div style={{ fontSize: 28, marginBottom: 10 }}>⚠️</div>
        <h2
          style={{
            color: 'var(--amber)',
            fontSize: 17,
            fontWeight: 600,
            marginBottom: 12,
          }}>
          Trading Disclaimer
        </h2>
        <p
          style={{
            color: 'var(--text2)',
            fontSize: 13,
            lineHeight: 1.75,
            marginBottom: 20,
          }}>
          CryptoSignal provides{' '}
          <strong style={{ color: 'var(--text)' }}>
            AI-generated analysis for informational purposes only
          </strong>
          . It is{' '}
          <strong style={{ color: 'var(--red)' }}>NOT financial advice</strong>.
          Crypto futures trading carries extreme risk of loss. Signals are based
          on news sentiment and basic technical indicators — they are not
          guarantees. Always do your own research. Never risk more than you can
          afford to lose.
        </p>
        <button
          onClick={onAccept}
          style={{
            width: '100%',
            background: 'var(--amber)',
            color: '#000',
            border: 'none',
            borderRadius: 9,
            padding: '12px',
            fontWeight: 700,
            fontSize: 13,
            cursor: 'pointer',
          }}>
          I understand — Continue
        </button>
      </div>
    </div>
  );
}

// ── Main app ───────────────────────────────────────────────────────────────────
export default function App() {
  // Check for environment variable first
  const envToken = import.meta.env.VITE_HF_TOKEN || '';

  const [theme, setTheme] = useState(
    () => localStorage.getItem('cs_theme') || 'dark',
  );
  const [accepted, setAccepted] = useState(
    () => !!localStorage.getItem('cs_accepted'),
  );
  const [showTokenModal, setShowTokenModal] = useState(() => {
    // Skip modal if we have env token or saved token
    if (envToken) return false;
    return !localStorage.getItem('cs_hf_token_set');
  });
  const [hfToken, setHfToken] = useState(() => {
    // Use env token first, fallback to localStorage
    if (envToken) return envToken;
    return localStorage.getItem('cs_hf_token') || '';
  });

  const [activeCoin, setActiveCoin] = useState(COINS[0]);
  const [tickers, setTickers] = useState({});
  const [klines, setKlines] = useState({}); // symbol → kline[]
  const [news, setNews] = useState([]);
  const [signals, setSignals] = useState({}); // symbol → signal
  const [explanations, setExplanations] = useState({}); // symbol → Arabic explanation
  const [newsLoading, setNewsLoading] = useState(true);
  const [aiScoringLoading, setAiScoringLoading] = useState(false);
  const [signalLoading, setSignalLoading] = useState(false);
  const [translationLoading, setTranslationLoading] = useState({});
  const [lastRefresh, setLastRefresh] = useState(null);
  const [newsFilter, setNewsFilter] = useState('all');
  const [activeTab, setActiveTab] = useState('signal'); // 'signal' | 'news'
  const [countdown, setCountdown] = useState('—');
  const [lastManualRefresh, setLastManualRefresh] = useState(null);
  const [refreshCooldown, setRefreshCooldown] = useState(0);
  const [signalHistory, setSignalHistory] = useState(() => {
    const saved = localStorage.getItem('cs_signal_history');
    return saved ? JSON.parse(saved) : {};
  });
  const [apiError, setApiError] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof Notification !== 'undefined' ? Notification.permission : 'denied',
  );

  const refreshTimer = useRef(null);
  const scoringAbort = useRef(null);
  const countdownTimer = useRef(null);
  const cooldownTimer = useRef(null);
  const isLoadingRef = useRef(false);
  const explanationInFlight = useRef({});
  const sentimentCacheRef = useRef({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SENTIMENT_CACHE_KEY);
      sentimentCacheRef.current = saved ? JSON.parse(saved) : {};
    } catch {
      sentimentCacheRef.current = {};
    }
  }, []);

  // — Save token ——
  const handleSaveToken = useCallback((token) => {
    setHfToken(token);
    localStorage.setItem('cs_hf_token', token);
    localStorage.setItem('cs_hf_token_set', '1');
    setShowTokenModal(false);
  }, []);

  // — Toggle theme ——
  const toggleTheme = useCallback(() => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('cs_theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
  }, [theme]);

  // — Request notification permission ——
  const requestNotificationPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission === 'granted') return;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
  }, []);

  // — Send notification ——
  const sendNotification = useCallback((title, body, coin) => {
    if (
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    )
      return;
    try {
      new Notification(title, {
        body,
        icon: '/favicon.ico',
        badge: '/favicon.ico',
        tag: `crypto-signal-${coin}`,
      });
    } catch (err) {
      console.error('Notification error:', err);
    }
  }, []);

  // — Save signal to history ——
  const saveSignalToHistory = useCallback((symbol, signal) => {
    if (!signal) return;
    const now = Date.now();
    const historyKey = symbol;
    setSignalHistory((prev) => {
      const history = prev[historyKey] || [];
      // Add new signal
      const newHistory = [...history, { ...signal, timestamp: now }];
      // Keep only last 24 hours
      const oneDayAgo = now - 24 * 60 * 60 * 1000;
      const filtered = newHistory.filter((s) => s.timestamp > oneDayAgo);
      const updated = { ...prev, [historyKey]: filtered };
      localStorage.setItem('cs_signal_history', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // — Check for signal changes and notify ——
  const checkSignalChange = useCallback(
    (symbol, newSignal) => {
      // Use localStorage directly to avoid dependency on signalHistory state
      const saved = localStorage.getItem('cs_signal_history');
      const history = saved ? JSON.parse(saved)[symbol] || [] : [];
      if (history.length === 0) return;
      const lastSignal = history[history.length - 1];
      if (
        lastSignal.signal !== newSignal.signal &&
        (newSignal.signal === 'LONG' || newSignal.signal === 'SHORT') &&
        (lastSignal.signal === 'LONG' || lastSignal.signal === 'SHORT')
      ) {
        const coin = COINS.find((c) => c.symbol === symbol);
        sendNotification(
          `${coin?.short || symbol} Signal Changed!`,
          `New signal: ${newSignal.signal} (${newSignal.confidence}% confidence)`,
          symbol,
        );
      }
    },
    [sendNotification],
  );

  // — Generate Arabic AI explanation for a single coin (deduped) —
  const generateExplanationForCoin = useCallback(
    async (symbol, signal, token) => {
      if (!signal || !token) return;
      const key = `${symbol}:${signal.generatedAt || ''}`;
      if (explanationInFlight.current[key]) return;
      explanationInFlight.current[key] = true;
      setTranslationLoading((prev) => ({ ...prev, [symbol]: true }));
      try {
        const arabicText = await generateArabicExplanation(signal, token);
        setExplanations((prev) => ({ ...prev, [symbol]: arabicText }));
      } catch (err) {
        console.warn(`Failed to generate explanation for ${symbol}:`, err);
      } finally {
        setTranslationLoading((prev) => ({ ...prev, [symbol]: false }));
        delete explanationInFlight.current[key];
      }
    },
    [],
  );

  // — Apply theme on mount ——
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // — Request notification permission on mount ——
  useEffect(() => {
    if (
      accepted &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      requestNotificationPermission();
    }
  }, [accepted, requestNotificationPermission]);

  // — Cooldown timer for manual refresh ——
  useEffect(() => {
    if (!lastManualRefresh) {
      setRefreshCooldown(0);
      return;
    }
    const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes
    const updateCooldown = () => {
      const elapsed = Date.now() - lastManualRefresh;
      const remaining = Math.max(0, COOLDOWN_MS - elapsed);
      setRefreshCooldown(remaining);
      if (remaining === 0 && cooldownTimer.current) {
        clearInterval(cooldownTimer.current);
      }
    };
    updateCooldown();
    cooldownTimer.current = setInterval(updateCooldown, 1000);
    return () => {
      if (cooldownTimer.current) {
        clearInterval(cooldownTimer.current);
      }
    };
  }, [lastManualRefresh]);

  // — Countdown timer that updates every second ——
  useEffect(() => {
    const updateCountdown = () => {
      if (!lastRefresh) {
        setCountdown('—');
        return;
      }
      const countdownMs = REFRESH_MS - (Date.now() - lastRefresh.getTime());
      if (countdownMs <= 0) {
        setCountdown('refreshing...');
      } else {
        const minutes = Math.floor(countdownMs / 60000);
        const seconds = Math.floor((countdownMs % 60000) / 1000);
        setCountdown(`${minutes}m ${seconds}s`);
      }
    };

    updateCountdown(); // Initial update
    countdownTimer.current = setInterval(updateCountdown, 1000);

    return () => {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
      }
    };
  }, [lastRefresh]);

  // — Score all news headlines with CryptoBERT in one batched call ——
  const scoreNews = useCallback(async (articles, token) => {
    console.log(
      '📰 Starting news sentiment scoring for',
      articles.length,
      'articles',
    );
    console.log('🧠 Max AI-scored articles this run:', MAX_SCORING_ARTICLES);
    console.log('🔑 Token available:', token ? 'YES' : 'NO');
    scoringAbort.current = true;
    const scored = [...articles].map((a) => ({
      ...a,
      sentiment: a.sentiment || null,
    }));
    const cache = sentimentCacheRef.current || {};

    const makeCacheKey = (title) =>
      (title || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 180);

    const toScore = [];

    for (let i = 0; i < scored.length; i++) {
      const key = makeCacheKey(scored[i].title);
      if (cache[key]) {
        scored[i].sentiment = cache[key];
        continue;
      }

      if (toScore.length < MAX_SCORING_ARTICLES) {
        toScore.push({ index: i, key, title: scored[i].title });
      }
    }

    let aiCalls = 0;
    if (toScore.length > 0 && scoringAbort.current !== false) {
      setAiScoringLoading(true);
      try {
        const batchResults = await classifyBatchWithCryptoBERT(
          toScore.map((a) => a.title),
          token,
        );

        toScore.forEach((item, idx) => {
          const sent = batchResults[idx] || {
            label: 'neutral',
            confidence: 50,
            scores: [],
            error: true,
          };
          cache[item.key] = sent;
          scored[item.index] = { ...scored[item.index], sentiment: sent };
        });
        aiCalls = toScore.length;
      } catch (err) {
        console.error('❌ Batched sentiment call failed, using neutral:', err);
        toScore.forEach((item) => {
          const sent = {
            label: 'neutral',
            confidence: 50,
            scores: [],
            error: true,
          };
          cache[item.key] = sent;
          scored[item.index] = { ...scored[item.index], sentiment: sent };
        });
        aiCalls = toScore.length;
      } finally {
        setAiScoringLoading(false);
      }
    }

    // Persist cache with bounded size
    try {
      const entries = Object.entries(cache);
      const trimmed = entries.slice(-400);
      const nextCache = Object.fromEntries(trimmed);
      sentimentCacheRef.current = nextCache;
      localStorage.setItem(SENTIMENT_CACHE_KEY, JSON.stringify(nextCache));
    } catch {
      // ignore cache write failures
    }

    setNews([...scored]);
    console.log('📉 AI calls made this run:', aiCalls);
    console.log('✅ Finished scoring all articles');
    return scored;
  }, []);

  // — Main data load ——
  const loadAll = useCallback(
    async (token, isManual = false) => {
      if (isLoadingRef.current) return;
      isLoadingRef.current = true;
      try {
        setApiError(null);
        scoringAbort.current = true; // allow new scoring run

        // 1. Prices
        const symbols = COINS.map((c) => c.symbol);
        const tickerMap = await fetchTickers(symbols);
        setTickers(tickerMap);

        // 2. Klines for active coin (background: others too)
        const klineResults = await Promise.all(
          COINS.map((c) => fetchKlines(c.symbol, '1h', 48)),
        );
        const klineMap = Object.fromEntries(
          COINS.map((c, i) => [c.symbol, klineResults[i]]),
        );
        setKlines(klineMap);

        // 3. News (limit to 100 most recent for performance)
        setNewsLoading(true);
        const articles = await fetchAllNews();
        const limitedArticles = articles.slice(0, 100);
        setNews(limitedArticles);
        setNewsLoading(false);
        setLastRefresh(new Date());

        // 4. Score news with CryptoBERT after all articles are fetched
        console.warn('▶️ Starting AI sentiment scoring...');
        const scoredArticles = await scoreNews(limitedArticles, token);
        console.warn('✅ AI sentiment scoring finished.');

        // 5. Compute signals for all coins
        const newSignals = {};
        for (const coin of COINS) {
          const signal = computeSignal(
            coin,
            tickerMap[coin.symbol],
            klineMap[coin.symbol] || [],
            scoredArticles,
          );
          newSignals[coin.symbol] = signal;

          // Check for signal changes and notify
          checkSignalChange(coin.symbol, signal);

          // Save to history
          saveSignalToHistory(coin.symbol, signal);
        }
        setSignals(newSignals);

        // 6. Generate Arabic AI explanation only for active coin (non-blocking)
        const activeSignal = newSignals[activeCoin.symbol];
        generateExplanationForCoin(activeCoin.symbol, activeSignal, token);

        if (isManual) {
          setLastManualRefresh(Date.now());
        }
      } catch (error) {
        console.error('Data load error:', error);
        setApiError(error.message || 'Failed to load data. Please refresh.');
      } finally {
        setAiScoringLoading(false);
        isLoadingRef.current = false;
      }
    },
    [
      scoreNews,
      checkSignalChange,
      saveSignalToHistory,
      activeCoin.symbol,
      generateExplanationForCoin,
    ],
  );

  // — Initial load ——
  useEffect(() => {
    if (accepted && !showTokenModal) {
      loadAll(hfToken);
      refreshTimer.current = setInterval(() => loadAll(hfToken), REFRESH_MS);
    }
    return () => clearInterval(refreshTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accepted, showTokenModal, hfToken]);

  // — Recompute signal when switching coin ——
  useEffect(() => {
    if (!accepted || !tickers[activeCoin.symbol]) return;
    setSignalLoading(true);
    const sig = computeSignal(
      activeCoin,
      tickers[activeCoin.symbol],
      klines[activeCoin.symbol] || [],
      news,
    );
    setSignals((prev) => ({ ...prev, [activeCoin.symbol]: sig }));
    setSignalLoading(false);
  }, [activeCoin.symbol]);

  useEffect(() => {
    const sig = signals[activeCoin.symbol];
    if (!accepted || !sig) return;
    if (explanations[activeCoin.symbol]) return;
    generateExplanationForCoin(activeCoin.symbol, sig, hfToken);
  }, [
    activeCoin.symbol,
    signals,
    explanations,
    accepted,
    hfToken,
    generateExplanationForCoin,
  ]);

  const ticker = tickers[activeCoin.symbol];
  const signal = signals[activeCoin.symbol];
  const coinKlines = klines[activeCoin.symbol] || [];

  const globalPulse = useMemo(() => {
    const scored = news.filter((n) => n.sentiment);
    if (!scored.length) {
      return { mood: 'Neutral', bullPct: 50, bearPct: 50, count: 0 };
    }
    const bull = scored.filter((n) => n.sentiment.label === 'bullish').length;
    const bear = scored.filter((n) => n.sentiment.label === 'bearish').length;
    const totalDirectional = Math.max(1, bull + bear);
    const bullPct = Math.round((bull / totalDirectional) * 100);
    const bearPct = 100 - bullPct;

    let mood = 'Neutral';
    if (bullPct >= 62) mood = 'Risk-On';
    else if (bearPct >= 62) mood = 'Risk-Off';

    return { mood, bullPct, bearPct, count: scored.length };
  }, [news]);

  return (
    <>
      {/* Modals */}
      {!accepted && (
        <Disclaimer
          onAccept={() => {
            setAccepted(true);
            localStorage.setItem('cs_accepted', '1');
          }}
        />
      )}
      {accepted && showTokenModal && <TokenModal onSave={handleSaveToken} />}

      {/* App shell */}
      <div
        style={{
          minHeight: '100dvh',
          background: 'var(--bg)',
          maxWidth: 640,
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
        }}>
        {/* Header */}
        <header
          style={{
            background: 'var(--bg)',
            borderBottom: '1px solid var(--border)',
            padding: '12px 16px',
            position: 'sticky',
            top: 0,
            zIndex: 50,
            backdropFilter: 'blur(16px)',
          }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: 'linear-gradient(135deg,#f7931a,#627eea)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 15,
                  fontWeight: 700,
                }}>
                ₿
              </div>
              <div>
                <div
                  style={{
                    color: 'var(--text)',
                    fontSize: 14,
                    fontWeight: 700,
                    fontFamily: 'DM Mono, monospace',
                    letterSpacing: 0.5,
                  }}>
                  CRYPTOSIGNAL
                </div>
                <div
                  style={{
                    color: 'var(--text3)',
                    fontSize: 9,
                    letterSpacing: 1.5,
                    textTransform: 'uppercase',
                  }}>
                  AI Trading Intelligence
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              {apiError && (
                <span
                  style={{
                    color: 'var(--red)',
                    fontSize: 9,
                    fontWeight: 600,
                    maxWidth: 120,
                  }}>
                  {apiError}
                </span>
              )}
              {lastRefresh && (
                <span
                  style={{
                    color: 'var(--text3)',
                    fontSize: 10,
                    fontFamily: 'DM Mono, monospace',
                  }}>
                  next {countdown}
                </span>
              )}
              <button
                onClick={toggleTheme}
                style={{
                  background: 'var(--bg3)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  color: 'var(--text2)',
                  fontSize: 15,
                  display: 'flex',
                  alignItems: 'center',
                }}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>
                {theme === 'dark' ? '☀️' : '🌙'}
              </button>
              <button
                onClick={() => loadAll(hfToken, true)}
                disabled={refreshCooldown > 0}
                style={{
                  background: refreshCooldown > 0 ? 'var(--bg4)' : 'var(--bg3)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  color: refreshCooldown > 0 ? 'var(--text3)' : 'var(--text2)',
                  fontSize: 11,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  cursor: refreshCooldown > 0 ? 'not-allowed' : 'pointer',
                  opacity: refreshCooldown > 0 ? 0.6 : 1,
                }}>
                <span style={{ fontSize: 13 }}>↻</span>
                {refreshCooldown > 0
                  ? `${Math.floor(refreshCooldown / 60000)}:${String(Math.floor((refreshCooldown % 60000) / 1000)).padStart(2, '0')}`
                  : 'Refresh'}
              </button>
              <button
                onClick={() => setShowTokenModal(true)}
                style={{
                  background: 'rgba(77,159,255,0.1)',
                  border: '1px solid rgba(77,159,255,0.2)',
                  borderRadius: 8,
                  padding: '6px 10px',
                  color: 'var(--blue)',
                  fontSize: 11,
                }}>
                🤗 Token
              </button>
            </div>
          </div>

          {/* Coin tabs */}
          <div style={{ display: 'flex', gap: 6 }}>
            {COINS.map((coin) => {
              const t = tickers[coin.symbol];
              const up = (t?.change24h ?? 0) >= 0;
              const sig = signals[coin.symbol];
              return (
                <button
                  key={coin.symbol}
                  onClick={() => setActiveCoin(coin)}
                  style={{
                    flex: 1,
                    padding: '8px 4px',
                    borderRadius: 9,
                    background:
                      activeCoin.symbol === coin.symbol
                        ? `${coin.color}14`
                        : 'var(--bg3)',
                    border: `1px solid ${activeCoin.symbol === coin.symbol ? coin.color + '44' : 'var(--border)'}`,
                    transition: 'all 0.15s',
                    cursor: 'pointer',
                  }}>
                  <div
                    style={{
                      color:
                        activeCoin.symbol === coin.symbol
                          ? coin.color
                          : 'var(--text2)',
                      fontSize: 11,
                      fontWeight: 700,
                      fontFamily: 'DM Mono, monospace',
                      marginBottom: 2,
                    }}>
                    {coin.short}
                  </div>
                  <div
                    style={{
                      color: 'var(--text)',
                      fontSize: 12,
                      fontFamily: 'DM Mono, monospace',
                      marginBottom: 2,
                    }}>
                    {fmt(t?.price)}
                  </div>
                  <div
                    style={{
                      color: up ? 'var(--green)' : 'var(--red)',
                      fontSize: 10,
                    }}>
                    {up ? '▲' : '▼'} {Math.abs(t?.change24h ?? 0).toFixed(2)}%
                  </div>
                  {sig && (
                    <div
                      style={{
                        marginTop: 4,
                        fontSize: 9,
                        fontWeight: 700,
                        letterSpacing: 0.5,
                        color:
                          sig.signal === 'LONG'
                            ? 'var(--green)'
                            : sig.signal === 'SHORT'
                              ? 'var(--red)'
                              : 'var(--text2)',
                      }}>
                      {sig.signal}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Global pulse strip */}
          <div
            style={{
              marginTop: 10,
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '8px 10px',
            }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}>
              <span
                style={{
                  color: 'var(--text2)',
                  fontSize: 10,
                  letterSpacing: 0.8,
                  textTransform: 'uppercase',
                }}>
                Global Pulse
              </span>
              <span
                style={{
                  color:
                    globalPulse.mood === 'Risk-On'
                      ? 'var(--green)'
                      : globalPulse.mood === 'Risk-Off'
                        ? 'var(--red)'
                        : 'var(--text2)',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: 0.6,
                  textTransform: 'uppercase',
                }}>
                {globalPulse.mood} · {globalPulse.count} scored
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                height: 6,
                borderRadius: 999,
                overflow: 'hidden',
                background: 'var(--bg4)',
              }}>
              <div
                style={{
                  width: `${globalPulse.bullPct}%`,
                  background: 'linear-gradient(90deg,var(--green),#2fd9ac)',
                }}
              />
              <div
                style={{
                  width: `${globalPulse.bearPct}%`,
                  background: 'linear-gradient(90deg,#f26a7c,var(--red))',
                }}
              />
            </div>
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, padding: '14px 14px 80px', overflowY: 'auto' }}>
          {/* Chart */}
          <div
            style={{
              background: 'var(--bg2)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '14px 14px 8px',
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
                <span
                  style={{
                    color: activeCoin.color,
                    fontSize: 13,
                    fontWeight: 700,
                    fontFamily: 'DM Mono, monospace',
                  }}>
                  {activeCoin.base}/USDT
                </span>
                <span
                  style={{
                    color: 'var(--text3)',
                    fontSize: 11,
                    marginLeft: 8,
                  }}>
                  1h · 48 candles
                </span>
              </div>
              {ticker && (
                <div style={{ textAlign: 'right' }}>
                  <div
                    style={{
                      color: 'var(--text)',
                      fontSize: 16,
                      fontFamily: 'DM Mono, monospace',
                      fontWeight: 600,
                    }}>
                    {fmt(ticker.price)}
                  </div>
                  <div
                    style={{
                      color:
                        ticker.change24h >= 0 ? 'var(--green)' : 'var(--red)',
                      fontSize: 11,
                    }}>
                    {ticker.change24h >= 0 ? '+' : ''}
                    {ticker.change24h?.toFixed(2)}% 24h
                  </div>
                </div>
              )}
            </div>
            <PriceChart
              klines={coinKlines}
              color={activeCoin.color}
              signal={signal?.signal}
            />
            {/* Mini stats */}
            {ticker && (
              <div
                style={{
                  display: 'flex',
                  gap: 0,
                  marginTop: 10,
                  borderTop: '1px solid var(--border)',
                  paddingTop: 10,
                }}>
                {[
                  ['24h High', fmt(ticker.high24h), 'var(--text)'],
                  ['24h Low', fmt(ticker.low24h), 'var(--text)'],
                  [
                    'Volume',
                    `$${(ticker.volume / 1e6).toFixed(0)}M`,
                    'var(--text2)',
                  ],
                ].map(([l, v, c]) => (
                  <div key={l} style={{ flex: 1, textAlign: 'center' }}>
                    <div
                      style={{
                        color: 'var(--text3)',
                        fontSize: 9,
                        textTransform: 'uppercase',
                        letterSpacing: 0.8,
                        marginBottom: 2,
                      }}>
                      {l}
                    </div>
                    <div
                      style={{
                        color: c,
                        fontSize: 12,
                        fontFamily: 'DM Mono, monospace',
                      }}>
                      {v}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Signal / News tab switcher */}
          <div
            style={{
              display: 'flex',
              gap: 0,
              marginBottom: 14,
              background: 'var(--bg3)',
              borderRadius: 10,
              padding: 3,
            }}>
            {[
              ['signal', '⚡ Signal'],
              ['news', '📰 News'],
            ].map(([t, l]) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                style={{
                  flex: 1,
                  padding: '8px',
                  borderRadius: 8,
                  fontSize: 13,
                  fontWeight: 600,
                  background: activeTab === t ? 'var(--bg4)' : 'transparent',
                  color: activeTab === t ? 'var(--text)' : 'var(--text3)',
                  border:
                    activeTab === t
                      ? '1px solid var(--border)'
                      : '1px solid transparent',
                  transition: 'all 0.15s',
                }}>
                {l}
              </button>
            ))}
          </div>

          {/* Signal tab */}
          {activeTab === 'signal' && (
            <div>
              {!hfToken && (
                <div
                  style={{
                    background: 'rgba(77,159,255,0.08)',
                    border: '1px solid rgba(77,159,255,0.2)',
                    borderRadius: 10,
                    padding: '10px 14px',
                    marginBottom: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}>
                  <div>
                    <div
                      style={{
                        color: 'var(--blue)',
                        fontSize: 12,
                        fontWeight: 600,
                        marginBottom: 2,
                      }}>
                      Using keyword fallback
                    </div>
                    <div style={{ color: 'var(--text2)', fontSize: 11 }}>
                      Add a HuggingFace token to use CryptoBERT AI model
                    </div>
                  </div>
                  <button
                    onClick={() => setShowTokenModal(true)}
                    style={{
                      background: 'var(--blue)',
                      color: '#000',
                      border: 'none',
                      borderRadius: 7,
                      padding: '6px 12px',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}>
                    Add Token
                  </button>
                </div>
              )}
              {notificationPermission !== 'granted' &&
                typeof Notification !== 'undefined' && (
                  <div
                    style={{
                      background: 'rgba(245,166,35,0.08)',
                      border: '1px solid rgba(245,166,35,0.2)',
                      borderRadius: 10,
                      padding: '10px 14px',
                      marginBottom: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}>
                    <div>
                      <div
                        style={{
                          color: 'var(--amber)',
                          fontSize: 12,
                          fontWeight: 600,
                          marginBottom: 2,
                        }}>
                        🔔 Enable Notifications
                      </div>
                      <div style={{ color: 'var(--text2)', fontSize: 11 }}>
                        Get alerted when signals change
                      </div>
                    </div>
                    <button
                      onClick={requestNotificationPermission}
                      style={{
                        background: 'var(--amber)',
                        color: '#000',
                        border: 'none',
                        borderRadius: 7,
                        padding: '6px 12px',
                        fontSize: 11,
                        fontWeight: 600,
                        cursor: 'pointer',
                        flexShrink: 0,
                      }}>
                      Enable
                    </button>
                  </div>
                )}

              <AIRecommendationsBoard
                coins={COINS}
                signals={signals}
                tickers={tickers}
                loading={newsLoading || signalLoading || aiScoringLoading}
                onSelectCoin={setActiveCoin}
              />

              <SignalHistory
                history={signalHistory[activeCoin.symbol] || []}
                coin={activeCoin}
              />
              <SignalCard
                signal={signal}
                coin={activeCoin}
                loading={newsLoading || signalLoading || aiScoringLoading}
                explanation={explanations[activeCoin.symbol]}
                explanationLoading={!!translationLoading[activeCoin.symbol]}
              />
            </div>
          )}

          {/* News tab */}
          {activeTab === 'news' && (
            <NewsFeed
              news={news}
              loading={newsLoading}
              aiLoading={aiScoringLoading}
              filter={newsFilter}
              setFilter={setNewsFilter}
            />
          )}
        </main>

        {/* Bottom nav bar */}
        <nav
          style={{
            position: 'fixed',
            bottom: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            width: '100%',
            maxWidth: 640,
            background: 'var(--bg)',
            borderTop: '1px solid var(--border)',
            display: 'flex',
            padding: '8px 0 max(8px, env(safe-area-inset-bottom))',
            backdropFilter: 'blur(20px)',
            zIndex: 40,
          }}>
          {[
            ['signal', '⚡', 'Signal'],
            ['news', '📰', 'News'],
          ].map(([t, icon, label]) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '4px 0',
              }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background:
                    activeTab === t ? 'rgba(77,159,255,0.12)' : 'transparent',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  transition: 'all 0.15s',
                }}>
                {icon}
              </div>
              <span
                style={{
                  fontSize: 10,
                  color: activeTab === t ? 'var(--blue)' : 'var(--text3)',
                  fontWeight: activeTab === t ? 600 : 400,
                }}>
                {label}
              </span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
