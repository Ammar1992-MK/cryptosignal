// ─── api.js ───────────────────────────────────────────────────────────────────
// All data sources. The only thing that needs a (free) token: HuggingFace.
// Binance & RSS news are completely public.

// ── BINANCE public REST (no key) ─────────────────────────────────────────────
const BINANCE = 'https://api.binance.com'
const BINANCE_FUTURES = 'https://fapi.binance.com'

export async function fetchTicker(symbol) {
  try {
    const res = await fetch(`${BINANCE}/api/v3/ticker/24hr?symbol=${symbol}`, { signal: AbortSignal.timeout(6000) })
    if (!res.ok) throw new Error()
    const d = await res.json()
    return {
      symbol,
      price:     parseFloat(d.lastPrice),
      change24h: parseFloat(d.priceChangePercent),
      high24h:   parseFloat(d.highPrice),
      low24h:    parseFloat(d.lowPrice),
      volume:    parseFloat(d.quoteVolume),
    }
  } catch {
    return null
  }
}

export async function fetchTickers(symbols) {
  const results = await Promise.all(symbols.map(fetchTicker))
  return Object.fromEntries(results.filter(Boolean).map(t => [t.symbol, t]))
}

export async function fetchKlines(symbol, interval = '1h', limit = 48) {
  try {
    const res = await fetch(
      `${BINANCE}/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`,
      { signal: AbortSignal.timeout(8000) }
    )
    if (!res.ok) throw new Error()
    const raw = await res.json()
    return raw.map(k => ({
      time:   k[0],
      open:   parseFloat(k[1]),
      high:   parseFloat(k[2]),
      low:    parseFloat(k[3]),
      close:  parseFloat(k[4]),
      volume: parseFloat(k[5]),
    }))
  } catch {
    return []
  }
}

export async function fetchFuturesMeta(symbol) {
  try {
    const [premiumRes, oiRes] = await Promise.all([
      fetch(`${BINANCE_FUTURES}/fapi/v1/premiumIndex?symbol=${symbol}`, {
        signal: AbortSignal.timeout(7000),
      }),
      fetch(`${BINANCE_FUTURES}/fapi/v1/openInterest?symbol=${symbol}`, {
        signal: AbortSignal.timeout(7000),
      }),
    ])

    if (!premiumRes.ok || !oiRes.ok) throw new Error('Futures endpoint failed')

    const premium = await premiumRes.json()
    const oi = await oiRes.json()

    return {
      symbol,
      markPrice: parseFloat(premium.markPrice),
      indexPrice: parseFloat(premium.indexPrice),
      fundingRate: parseFloat(premium.lastFundingRate),
      nextFundingTime: Number(premium.nextFundingTime),
      openInterest: parseFloat(oi.openInterest),
    }
  } catch {
    return null
  }
}

// ── NEWS: RSS feeds via CORS proxies (no key) ─────────────────────────────────
// Round-robin through proxies so we have fallback if one is down
const PROXY_BUILDERS = [
  u => `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(u)}`,
  u => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`,
  u => `https://corsproxy.io/?url=${encodeURIComponent(u)}`,
]

// Covering: crypto, macro/Fed, geopolitical (wars/sanctions), Binance
export const RSS_SOURCES = [
  { url: 'https://cointelegraph.com/rss',                         name: 'CoinTelegraph',  tag: 'crypto'  },
  { url: 'https://coindesk.com/arc/outboundfeeds/rss/',           name: 'CoinDesk',       tag: 'crypto'  },
  { url: 'https://decrypt.co/feed',                               name: 'Decrypt',        tag: 'crypto'  },
  { url: 'https://cryptopotato.com/feed/',                        name: 'CryptoPotato',   tag: 'crypto'  },
  { url: 'https://u.today/rss',                                   name: 'U.Today',        tag: 'crypto'  },
  { url: 'https://www.cnbc.com/id/100003114/device/rss/rss.html', name: 'CNBC Markets',   tag: 'macro'   },
  { url: 'https://feeds.bloomberg.com/markets/news.rss',          name: 'Bloomberg',      tag: 'macro'   },
  { url: 'https://www.marketwatch.com/rss/topstories',            name: 'MarketWatch',    tag: 'macro'   },
  { url: 'https://www.reutersagency.com/feed/?best-topics=business-finance&post_type=best', name: 'Reuters Finance', tag: 'macro' },
]

async function proxyFetch(url) {
  // Try RSS2JSON first (more reliable for RSS feeds)
  try {
    const rss2jsonUrl = PROXY_BUILDERS[0](url)
    const res = await fetch(rss2jsonUrl, { signal: AbortSignal.timeout(8000) })
    if (res.ok) {
      const json = await res.json()
      // RSS2JSON returns JSON format, convert back to RSS-like structure
      if (json.status === 'ok' && json.items) {
        return convertRSS2JSONToXML(json)
      }
    }
  } catch { /* try other proxies */ }

  // Fallback to raw XML proxies
  for (const build of PROXY_BUILDERS.slice(1)) {
    try {
      const res = await fetch(build(url), { signal: AbortSignal.timeout(7000) })
      if (!res.ok) continue
      const text = await res.text()
      if (text && text.length > 100) return text
    } catch { /* try next */ }
  }
  return null
}

function convertRSS2JSONToXML(json) {
  // Convert RSS2JSON format to simple XML-like string for parseRSS
  const items = json.items.map(item => {
    const pubDate = item.pubDate || new Date().toISOString()
    const desc = (item.description || '').replace(/<[^>]+>/g, '').slice(0, 200)
    return `<item>
      <title>${escapeXml(item.title || '')}</title>
      <link>${escapeXml(item.link || '')}</link>
      <pubDate>${pubDate}</pubDate>
      <description>${escapeXml(desc)}</description>
    </item>`
  }).join('')
  return `<rss><channel>${items}</channel></rss>`
}

function escapeXml(str) {
  return str.replace(/[<>&'"]/g, c => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
  }[c]))
}

function parseRSS(xml, sourceName, tag) {
  try {
    const doc   = new DOMParser().parseFromString(xml, 'text/xml')
    const items = Array.from(doc.querySelectorAll('item')).slice(0, 8)
    return items.map(item => {
      const title = item.querySelector('title')?.textContent?.trim() ?? ''
      const link  = item.querySelector('link')?.textContent?.trim() ?? '#'
      const rawDate = item.querySelector('pubDate')?.textContent ?? ''
      const desc  = item.querySelector('description')?.textContent?.replace(/<[^>]+>/g,'')?.trim()?.slice(0,200) ?? ''
      return {
        id:        `${sourceName}-${Math.random().toString(36).slice(2)}`,
        title,
        link,
        date:      rawDate ? new Date(rawDate).toISOString() : new Date().toISOString(),
        source:    sourceName,
        tag,
        desc,
        sentiment: null,
      }
    }).filter(n => n.title.length > 10)
  } catch { return [] }
}

export async function fetchAllNews() {
  const settled = await Promise.allSettled(
    RSS_SOURCES.map(async src => {
      const xml = await proxyFetch(src.url)
      if (!xml) {
        console.warn(`Failed to fetch news from ${src.name}`)
        return []
      }
      return parseRSS(xml, src.name, src.tag)
    })
  )

  const all = settled
    .filter(r => r.status === 'fulfilled')
    .flatMap(r => r.value)

  // Deduplicate by first 40 chars of title
  const seen = new Set()
  return all
    .filter(n => {
      const key = n.title.slice(0, 40).toLowerCase()
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 50)
}

// ── SENTIMENT ANALYSIS via HuggingFace Inference API ──────────────────────────
// Model: cardiffnlp/twitter-roberta-base-sentiment-latest
// RoBERTa model trained on 124M tweets - excellent for news/social sentiment
// More reliable and widely used than specialized crypto models
// Labels: negative, neutral, positive
// Get your FREE token at: https://huggingface.co/settings/tokens
const HF_MODEL = 'https://router.huggingface.co/hf-inference/models/cardiffnlp/twitter-roberta-base-sentiment-latest'
const HF_TRANSLATION = 'https://router.huggingface.co/hf-inference/models/Helsinki-NLP/opus-mt-en-ar'
const LABEL_MAP = { negative: 'bearish', neutral: 'neutral', positive: 'bullish' }

export async function classifyWithCryptoBERT(text, hfToken) {
  console.log('🎯 classifyWithCryptoBERT called')
  console.log('   Text:', text?.slice(0, 50))
  console.log('   Token:', hfToken ? '✅ Present' : '❌ Missing')
  
  if (!hfToken) {
    const error = 'NO_TOKEN: HuggingFace token is missing'
    console.error('❌', error)
    throw new Error(error)
  }
  
  try {
    console.log('🤖 Calling RoBERTa sentiment model...')
    const res = await fetch(HF_MODEL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: text.slice(0, 256) }),
      signal: AbortSignal.timeout(12000),
    })
    
    console.log('📊 RoBERTa status:', res.status)
    
    if (res.status === 503) {
      console.log('⏳ Model loading, waiting 5s...')
      await new Promise(r => setTimeout(r, 5000))
      const retry = await fetch(HF_MODEL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${hfToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ inputs: text.slice(0, 256) }),
        signal: AbortSignal.timeout(12000),
      })
      if (!retry.ok) {
        const errorText = await retry.text()
        const error = `MODEL_ERROR: Retry failed with status ${retry.status}: ${errorText}`
        console.error('❌', error)
        throw new Error(error)
      }
      const data = await retry.json()
      console.log('✅ RoBERTa response:', data)
      return parseBERTResponse(data)
    }
    
    if (!res.ok) {
      const errorText = await res.text()
      const error = `API_ERROR: Status ${res.status}: ${errorText}`
      console.error('❌', error)
      throw new Error(error)
    }
    
    const data = await res.json()
    console.log('✅ RoBERTa response:', data)
    return parseBERTResponse(data)
  } catch (err) {
    console.error('❌ RoBERTa exception:', err.message || err)
    throw err
  }
}

export async function classifyBatchWithCryptoBERT(texts, hfToken) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  if (!hfToken) {
    throw new Error('NO_TOKEN: HuggingFace token is missing');
  }

  const payload = texts.map((t) => (t || '').slice(0, 256));

  const runRequest = async () => {
    const res = await fetch(HF_MODEL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: payload }),
      signal: AbortSignal.timeout(15000),
    });
    return res;
  };

  try {
    let res = await runRequest();

    if (res.status === 503) {
      await new Promise((r) => setTimeout(r, 4000));
      res = await runRequest();
    }

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`API_ERROR: Status ${res.status}: ${errorText}`);
    }

    const data = await res.json();

    // Batch response: [[{label,score}...], [{label,score}...], ...]
    if (Array.isArray(data) && Array.isArray(data[0])) {
      return data.map((row) => parseBERTResponse(row));
    }

    // Some deployments return a single prediction shape.
    const parsed = parseBERTResponse(data);
    return payload.map(() => parsed);
  } catch (err) {
    throw err;
  }
}

function parseBERTResponse(data) {
  const scores = Array.isArray(data[0]) ? data[0] : data
  if (!Array.isArray(scores) || scores.length === 0) return { label: 'neutral', confidence: 50, scores: [] }
  const top = scores.reduce((a, b) => a.score > b.score ? a : b)
  return {
    label:      LABEL_MAP[top.label] ?? 'neutral',
    confidence: Math.round(top.score * 100),
    scores:     scores.map(s => ({ label: LABEL_MAP[s.label] ?? s.label, pct: Math.round(s.score * 100) })),
  }
}

// Keyword fallback when HF token is missing or rate-limited
const BULL_KW = ['surge','rally','soar','bullish','breakout','record','ath','etf approved','adoption',
  'institutional','inflows','upgrade','growth','gains','recover','rebound','halving',
  'rate cut','dovish','stimulus','positive','optimistic','risk-on','tether mint']
const BEAR_KW = ['crash','dump','plunge','bearish','ban','hack','stolen','lawsuit','sec action',
  'restrict','outflows','liquidation','fear','panic','war','conflict','sanction',
  'inflation','rate hike','hawkish','recession','default','bankruptcy','exploit','scam']

function fallbackSentiment(text) {
  const lower = text.toLowerCase()
  let bull = 0, bear = 0
  BULL_KW.forEach(w => { if (lower.includes(w)) bull++ })
  BEAR_KW.forEach(w => { if (lower.includes(w)) bear++ })
  if (bull > bear) return { label: 'bullish', confidence: Math.min(88, 54 + (bull-bear)*7), scores: [], fallback: true }
  if (bear > bull) return { label: 'bearish', confidence: Math.min(88, 54 + (bear-bull)*7), scores: [], fallback: true }
  return { label: 'neutral', confidence: 50, scores: [], fallback: true }
}

// ── AI EXPLANATION GENERATOR ──────────────────────────────────────────────────
// Generate smart English explanations then translate to Arabic using proven model
export async function generateArabicExplanation(signalData, hfToken) {
  if (!hfToken) return generateFallbackExplanation(signalData)

  try {
    // Generate dynamic English explanation based on signal data
    const englishText = generateSmartExplanation(signalData)
    
    console.log('Generated English explanation:', englishText)
    console.log('Translating to Arabic...')
    
    // Translate to Arabic using Helsinki-NLP (proven to work)
    const arabicText = await translateToArabic(englishText, hfToken)
    if (arabicText) {
      console.log('✓ Translation successful')
      return arabicText
    }
    
    console.warn('Translation failed, using fallback')
    return generateFallbackExplanation(signalData)
  } catch (err) {
    console.error('AI explanation error:', err)
    return generateFallbackExplanation(signalData)
  }
}

function generateSmartExplanation(signalData) {
  const { signal, confidence, riskLevel, technicals, sentiment, factors } = signalData
  const { rsi, sma7, sma20 } = technicals
  const { bull, bear, total } = sentiment
  
  let parts = []
  
  // Opening statement
  if (signal === 'LONG') {
    parts.push(confidence > 70 
      ? `Strong buy signal detected with ${confidence}% confidence.`
      : `Buy signal identified with ${confidence}% confidence.`)
  } else if (signal === 'SHORT') {
    parts.push(confidence > 70
      ? `Strong sell signal detected with ${confidence}% confidence.`
      : `Sell signal identified with ${confidence}% confidence.`)
  } else {
    parts.push(`Neutral market conditions with ${confidence}% confidence. Market shows mixed signals.`)
  }
  
  // Sentiment details
  if (total > 0) {
    if (bull > bear * 1.5) {
      parts.push(`News sentiment is strongly bullish with ${bull} positive articles versus ${bear} negative.`)
    } else if (bear > bull * 1.5) {
      parts.push(`News sentiment is strongly bearish with ${bear} negative articles versus ${bull} positive.`)
    } else if (bull > bear) {
      parts.push(`News sentiment leans bullish (${bull} vs ${bear} articles).`)
    } else if (bear > bull) {
      parts.push(`News sentiment leans bearish (${bear} vs ${bull} articles).`)
    } else {
      parts.push(`News sentiment is evenly mixed.`)
    }
  }
  
  // Technical indicators
  const price = parseFloat(sma7)
  if (rsi > 70) {
    parts.push(`RSI at ${rsi} indicates overbought conditions, suggesting potential pullback.`)
  } else if (rsi < 30) {
    parts.push(`RSI at ${rsi} shows oversold levels, indicating possible bounce.`)
  } else if (rsi > 55) {
    parts.push(`RSI at ${rsi} confirms bullish momentum.`)
  } else if (rsi < 45) {
    parts.push(`RSI at ${rsi} reflects bearish pressure.`)
  }
  
  // Risk warning
  if (riskLevel === 'HIGH') {
    parts.push('High risk level - use tight stop losses.')
  } else if (riskLevel === 'MEDIUM') {
    parts.push('Moderate risk - standard position sizing recommended.')
  }
  
  return parts.join(' ')
}

async function translateToArabic(text, hfToken) {
  try {
    const res = await fetch(HF_TRANSLATION, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hfToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ inputs: text }),
      signal: AbortSignal.timeout(10000),
    })

    if (res.status === 503) {
      await new Promise(r => setTimeout(r, 2500))
      const retry = await fetch(HF_TRANSLATION, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: text }),
        signal: AbortSignal.timeout(10000),
      })
      if (!retry.ok) return null
      const retryData = await retry.json()
      if (Array.isArray(retryData) && retryData[0]?.translation_text) {
        return retryData[0].translation_text
      }
      return null
    }

    if (!res.ok) return null
    
    const data = await res.json()
    if (Array.isArray(data) && data[0]?.translation_text) {
      return data[0].translation_text
    }
    return null
  } catch {
    return null
  }
}

function generateFallbackExplanation(signalData) {
  const { signal, confidence } = signalData
  
  // Simple Arabic fallback without AI
  const templates = {
    LONG: [
      `إشارة شراء بثقة ${confidence}٪. السوق يظهر زخماً صعودياً بناءً على التحليل الفني ومعنويات الأخبار.`,
      `توصية بالشراء مع ${confidence}٪ ثقة. المؤشرات الفنية وتحليل المشاعر يدعمان الاتجاه الصاعد.`,
    ],
    SHORT: [
      `إشارة بيع بثقة ${confidence}٪. السوق يظهر ضغط هبوطي بناءً على التحليل الفني ومعنويات الأخبار.`,
      `توصية بالبيع مع ${confidence}٪ ثقة. المؤشرات تشير إلى احتمال انخفاض الأسعار.`,
    ],
    NEUTRAL: [
      `السوق في حالة حيادية بثقة ${confidence}٪. الإشارات متضاربة والأفضل الانتظار لفرصة أوضح.`,
      `لا توجد إشارة واضحة حالياً (${confidence}٪). السوق غير محدد الاتجاه والحذر مطلوب.`,
      `وضع محايد بثقة ${confidence}٪. التحليل الفني والمعنويات لا تظهر اتجاهاً قوياً في أي اتجاه.`,
    ],
  }

  const options = templates[signal] || templates.NEUTRAL
  return options[Math.floor(Math.random() * options.length)]
}

// ── SIGNAL ENGINE — combines CryptoBERT + technicals ─────────────────────────
export function computeSignal(coin, ticker, klines, scoredNews) {
  if (!ticker) return null

  // — Sentiment aggregation —
  const relevant = scoredNews.filter(n =>
    n.title.toLowerCase().includes(coin.base.toLowerCase()) ||
    n.title.toLowerCase().includes(coin.name.toLowerCase()) ||
    n.tag === 'macro' || n.tag === 'fed' || n.tag === 'geo'
  )
  const withSent  = relevant.filter(n => n.sentiment)
  const bullCount = withSent.filter(n => n.sentiment.label === 'bullish').length
  const bearCount = withSent.filter(n => n.sentiment.label === 'bearish').length
  const avgConf   = withSent.length
    ? Math.round(withSent.reduce((a,n) => a + (n.sentiment.confidence||50), 0) / withSent.length)
    : 50

  // — Technical indicators from klines —
  const closes = klines.map(k => k.close)
  const last   = closes.at(-1) ?? ticker.price
  const sma7   = closes.length >= 7  ? closes.slice(-7).reduce((a,b)=>a+b,0)/7  : last
  const sma20  = closes.length >= 20 ? closes.slice(-20).reduce((a,b)=>a+b,0)/20 : last

  // RSI-14
  let rsi = 50
  if (closes.length >= 15) {
    const diffs  = closes.slice(-15).map((c,i,a) => i===0?0:c-a[i-1]).slice(1)
    const gains  = diffs.map(d=>d>0?d:0)
    const losses = diffs.map(d=>d<0?Math.abs(d):0)
    const ag = gains.reduce((a,b)=>a+b,0)/14
    const al = losses.reduce((a,b)=>a+b,0)/14
    rsi = al === 0 ? 100 : Math.round(100 - 100/(1+ag/al))
  }

  // — Score each dimension 0–1 (0=bearish, 0.5=neutral, 1=bullish) —
  const sentScore = withSent.length === 0 ? 0.5 : bullCount / (bullCount + bearCount + 0.001)
  const trendScore = last > sma7 && sma7 > sma20 ? 0.85
                   : last < sma7 && sma7 < sma20 ? 0.15 : 0.5
  const rsiScore   = rsi > 70 ? 0.2 : rsi < 30 ? 0.8 : 0.5
  const volScore   = ticker.change24h > 3 ? 0.75 : ticker.change24h < -3 ? 0.25 : 0.5

  // Weighted composite (sentiment 40%, trend 30%, rsi 20%, vol 10%)
  const composite = sentScore*0.40 + trendScore*0.30 + rsiScore*0.20 + volScore*0.10

  // — Determine signal —
  let signal, confidence
  if (composite >= 0.62) {
    signal     = 'LONG'
    confidence = Math.round(50 + (composite - 0.5) * 160)
  } else if (composite <= 0.38) {
    signal     = 'SHORT'
    confidence = Math.round(50 + (0.5 - composite) * 160)
  } else {
    signal     = 'NEUTRAL'
    confidence = Math.round(40 + Math.abs(composite - 0.5) * 60)
  }
  confidence = Math.min(94, Math.max(40, confidence))

  // — Build signal reasons —
  const factors = []
  if (bullCount > bearCount) factors.push(`${bullCount} bullish vs ${bearCount} bearish headlines`)
  else if (bearCount > bullCount) factors.push(`${bearCount} bearish vs ${bullCount} bullish headlines`)
  if (last > sma7 && sma7 > sma20) factors.push('Price above SMA-7 & SMA-20 (uptrend)')
  else if (last < sma7 && sma7 < sma20) factors.push('Price below SMA-7 & SMA-20 (downtrend)')
  if (rsi > 65) factors.push(`RSI ${rsi} — approaching overbought`)
  else if (rsi < 35) factors.push(`RSI ${rsi} — approaching oversold`)
  if (Math.abs(ticker.change24h) > 3) factors.push(`Strong 24h move: ${ticker.change24h > 0 ? '+' : ''}${ticker.change24h.toFixed(1)}%`)

  // — Levels —
  const p    = last
  const atr  = klines.length >= 14
    ? klines.slice(-14).reduce((a,k) => a + (k.high-k.low), 0) / 14
    : p * 0.02

  const entryLow  = signal === 'LONG' ? (p - atr*0.3).toFixed(2) : (p + atr*0.3).toFixed(2)
  const entryHigh = signal === 'LONG' ? p.toFixed(2)              : (p - atr*0.3).toFixed(2)
  const stopLoss  = signal === 'LONG' ? (p - atr*1.5).toFixed(2) : (p + atr*1.5).toFixed(2)
  const tp1       = signal === 'LONG' ? (p + atr*2.0).toFixed(2) : (p - atr*2.0).toFixed(2)
  const tp2       = signal === 'LONG' ? (p + atr*3.5).toFixed(2) : (p - atr*3.5).toFixed(2)

  const riskLevel = confidence > 75 ? 'MEDIUM' : confidence > 60 ? 'MEDIUM' : 'HIGH'

  return {
    signal,
    confidence,
    riskLevel,
    factors: factors.slice(0, 4),
    entryZone:  `$${entryLow} – $${entryHigh}`,
    stopLoss:   `$${stopLoss}`,
    takeProfit: `$${tp1} / $${tp2}`,
    technicals: { rsi, sma7: sma7.toFixed(2), sma20: sma20.toFixed(2) },
    sentiment:  { bull: bullCount, bear: bearCount, avgConf, total: withSent.length },
    composite:  Math.round(composite * 100),
    generatedAt: new Date().toISOString(),
    // AI explanation will be added separately to avoid blocking signal computation
  }
}
