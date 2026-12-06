# Gecko Pocket

> Gecko Pocket helps Seeker owners scan tokens and get price alerts from their phone, using CoinGecko data.

**CoinGecko API x Superteam Earn Long Tail hackathon** | Track: **Seeker Mobile Apps** (Android)  
**Built with:** CoinGecko API, Mobile Wallet Adapter, Jupiter, Expo and React Native

| | |
|---|---|
| Demo video (2 min) | [https://youtu.be/UlUzsQGsN40](https://youtu.be/UlUzsQGsN40) |
| Install | Android app. Build and install steps are in [Run it](#run-it) |
| Repo | [github.com/Prasannaverse13/gecko-pocket](https://github.com/Prasannaverse13/gecko-pocket) |

## Screenshots

<img src="docs/screens/scan.png" width="220"> <img src="docs/screens/stocks.png" width="220"> <img src="docs/screens/alerts.png" width="220">

Screens above come from the web preview with live CoinGecko data. Preview mode skips the wallet sign in and is off by default (`PREVIEW_MODE=1` on the server).

## What it does

- **Scan**: search a Solana token or paste a mint and see price, liquidity, safety and top holders.
- **Stocks**: tokenized stocks on Solana with their price.
- **Alerts**: set price alerts. The server checks CoinGecko every minute and sends a push notification through Expo.
- **Watchlist** saved per wallet.
- **Swap**: build a Jupiter swap on the server and sign it in your wallet app.
- **Account** screen with a **Disconnect wallet** button.

The phone app holds no API keys. A small proxy server (`server/`) holds the CoinGecko key and talks to CoinGecko and Jupiter.

## How Coingecko API is used

All calls run in `server/index.mjs`. The key never reaches the phone. The plan is chosen by `COINGECKO_API_PLAN` (pro, demo or keyless public).

| Endpoint | Used for |
|---|---|
| `/onchain/simple/networks/solana/token_price/{mints}` | prices for watchlist and alerts |
| `/onchain/networks/solana/tokens/multi/{mints}` | batch token data |
| `/onchain/search/pools` | token search |
| `/onchain/networks/solana/tokens/{mint}`, `/info` and `/top_holders` | scan screen: safety and holders |
| `/coins/markets` and `/coins/list` | tokenized stocks list |

The alert poller (`poll()` in `server/index.mjs`) runs every 60 seconds. CoinGecko attribution shows in the app.

## How Solana is used

- **Mobile Wallet Adapter** (`@solana-mobile/mobile-wallet-adapter-protocol-web3js`), the Solana Mobile standard for Seeker and Android wallets.
- **Sign in with Solana**: `src/auth.tsx` asks the server for a one time payload and the wallet signs it inside `authorize()` with `sign_in_payload`. The server verifies it (`/auth/nonce` and `/auth/verify`). Disconnect calls `deauthorize`.
- **Swaps**: `/swap/build` builds a Jupiter transaction. `src/swap.ts` signs and sends it with `signAndSendTransactions`.
- Token data is Solana mints and onchain pools.

## Architecture

```mermaid
flowchart LR
  P["Android phone app, Expo"] -->|"HTTPS"| SRV["Proxy server, server/index.mjs"]
  P -->|"Sign in with Solana: /auth/nonce, /auth/verify"| SRV
  P -->|"Mobile Wallet Adapter"| WA["Mobile Wallet Adapter wallet app"]
  SRV -->|"scan, stocks, search, prices"| CG["CoinGecko API"]
  SRV -->|"swap build"| J["Jupiter API"]
  SRV -->|"poll every 60s"| CG
  SRV -->|"push alert"| EX["Expo push service"]
  EX --> P
  WA -->|"sign and send"| S["Solana"]
```

## Integration details

| Integration | What it does here | Where in code |
|---|---|---|
| CoinGecko API | Scan, search, stocks, watchlist prices and alerts. Key stays on the server | `server/index.mjs` |
| Mobile Wallet Adapter | Sign in with Solana, sign swaps, deauthorize on disconnect | `src/auth.tsx`, `src/swap.ts` |
| Jupiter API | Server builds the swap transaction | `server/index.mjs` (`/swap/build`) |
| Expo notifications and push service | Price alert push messages | `src/push.ts`, `server/index.mjs` |
| Expo Router and Secure Store | App screens and token storage on the phone | `app/`, `package.json` |

## Proof it works
- Demo video with the real product running on live CoinGecko data: https://youtu.be/UlUzsQGsN40
- Screenshots above are taken from the running app. Data on screen comes from the CoinGecko API, with no mocked data in the main flow.
- No real signed transaction is shown yet. See Known limits.

## Judging criteria map

| Criterion | How this project meets it |
|---|---|
| Usefulness | A phone first token scanner with alerts for Solana Mobile owners. |
| Coingecko data at work | Scan, stocks, watchlist and alerts all come from CoinGecko. |
| Execution | A real server and a real Expo app. Steps below. |
| Solana integration | Mobile Wallet Adapter sign in and signing, Jupiter swaps. |
| Design and demo | Built for one hand use on a phone. Demo video link above. |

## What we built during the hackathon

This project was started on 1 Dec 2026 inside the hackathon window. All code in this repo was written from that date.

## Run it

Needs Node 20 or newer, Android Studio (SDK and JDK), an Android phone with USB debugging and a Solana wallet app such as Phantom or Solflare.

1. Start the server:

```bash
cd server
npm install
cp .env.example .env       # then fill in the values
npm start                  # http://localhost:8787
```

2. Start the app on a connected phone. Use your computer's LAN IP:

```bash
npm install
cp .env.example .env       # set EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8787
npm run android            # builds a dev client and installs it
npm start                  # starts the dev server
```

The Android emulator can use `http://10.0.2.2:8787`. Wallet signing needs a real wallet app on the phone.

## Environment variables

`.env.example` files have no real keys. Never commit `.env`.

App (`.env`):

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL of the proxy server |

Server (`server/.env`):

| Variable | Purpose |
|---|---|
| `COINGECKO_API_KEY` | CoinGecko API key |
| `COINGECKO_API_PLAN` | `pro` or `demo`. Empty means the public API |
| `SESSION_SECRET` | Long random string. `openssl rand -hex 32` |
| `PORT` | Default 8787 |
| `SIWS_DOMAIN` and `SIWS_URI` | Domain shown in the wallet sign in message |
| `JUPITER_API_URL` and `JUPITER_API_KEY` | Jupiter swap API. Key is optional |

## Known limits

- Android only. There is no iOS build.
- Not tested on a real Seeker.
- Push alerts need an Expo project id for production.
- The server keeps watchlists and alerts in a local file (`server/data`). Deploy it on a host with a persistent disk or move to a database.
- The sign in domain `geckopocket.app` is a placeholder. Set `SIWS_DOMAIN` and `SIWS_URI` to your real values.

## Data and license

Data provided by [CoinGecko API](https://www.coingecko.com/en/api). MIT license, see `LICENSE`.
