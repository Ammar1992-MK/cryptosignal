# ₿ CryptoSignal — AI Trading Intelligence

AI-powered crypto signal app for BTC/USDT, ETH/USDT, BNB/USDT.
Uses **CryptoBERT** (fine-tuned on 3.2M crypto posts) + Binance live data + multi-source news.

---

## What it does

- **Live prices & charts** from Binance public API (no key needed)
- **News feed** from CoinTelegraph, CoinDesk, Decrypt, Bitcoin Magazine, Reuters, CNBC, Fed Reserve RSS
- **CryptoBERT AI** scores each headline as Bullish / Neutral / Bearish
- **LONG / SHORT / NEUTRAL signal** with confidence %, entry zone, stop loss, take profit
- **Technical indicators**: RSI-14, SMA-7, SMA-20
- Refreshes automatically every hour
- Mobile-first responsive design

---

## Zero-backend. No database. No server costs.

| Service        | Key needed?   | Cost |
| -------------- | ------------- | ---- |
| Binance API    | ❌ No         | Free |
| RSS News       | ❌ No         | Free |
| HuggingFace    | ✅ Free token | Free |
| Vercel hosting | ❌ No         | Free |

---

## Step 1 — Get your free HuggingFace token (2 minutes)

1. Go to **https://huggingface.co/join** → sign up (just email, no card)
2. Go to **https://huggingface.co/settings/tokens**
3. Click **New token** → name it anything → Role: **Read** → Create
4. Copy the token (starts with `hf_...`)

### Option A: Environment Variable (Recommended for Development)

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Open `.env` and replace `your_token_here` with your actual token:
   ```
   VITE_HF_TOKEN=hf_xxxxxxxxxxxxxxxxxxxxxxxx
   ```
3. Restart the dev server - the app will use your token automatically!

### Option B: Manual Entry (Browser-based)

Paste the token into the app on first launch. It's stored only in your browser's localStorage.

> **No token?** The app still works using keyword-based fallback sentiment — just less accurate.

---

## Step 2 — Deploy to Vercel (5 minutes)

### Option A — GitHub + Vercel (recommended)

1. **Create a GitHub repo** at https://github.com/new
   - Name it `cryptosignal`, make it private or public

2. **Push this code:**

   ```bash
   cd cryptosignal
   git init
   git add .
   git commit -m "initial"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/cryptosignal.git
   git push -u origin main
   ```

3. **Deploy on Vercel:**
   - Go to https://vercel.com → Sign up free (use GitHub login)
   - Click **Add New Project** → Import your `cryptosignal` repo
   - Framework: **Vite** (auto-detected)
   - Click **Deploy**
   - Done! You get a URL like `https://cryptosignal-xyz.vercel.app`

4. **Share the URL** with your friend — you both open it on mobile 📱

### Option B — Vercel CLI (no GitHub needed)

```bash
cd cryptosignal
npm install
npx vercel login
npx vercel --prod
```

---

## Step 3 — Run locally (optional)

```bash
cd cryptosignal
npm install
npm run dev
# Open http://localhost:5173
```

---

## Project structure

```
cryptosignal/
├── src/
│   ├── api.js                  # All data fetching (Binance, RSS, CryptoBERT)
│   ├── App.jsx                 # Main app, layout, state management
│   ├── components/
│   │   ├── PriceChart.jsx      # Recharts area chart with SMA overlays
│   │   ├── SignalCard.jsx      # LONG/SHORT/NEUTRAL signal display
│   │   └── NewsFeed.jsx        # News list with sentiment badges
│   ├── index.css               # Global dark theme
│   └── main.jsx                # React entry point
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## How the signal works

```
Signal = weighted combination of:

  CryptoBERT sentiment (40%)  ← AI scores headlines Bullish/Bearish/Neutral
  Price vs SMA-7/SMA-20 (30%) ← Trend direction
  RSI-14 (20%)                ← Overbought/oversold
  24h price change (10%)      ← Momentum

→ composite > 0.62 = LONG
→ composite < 0.38 = SHORT
→ otherwise        = NEUTRAL
```

---

## Disclaimer

This tool is for **informational purposes only** and does NOT constitute financial advice.
Crypto futures trading carries extreme risk of loss. Always do your own research.
