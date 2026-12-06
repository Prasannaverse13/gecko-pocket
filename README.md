# Gecko Pocket

> Gecko Pocket helps Seeker owners scan tokens and get price alerts from their phone, using CoinGecko data.

**CoinGecko API x Superteam Earn Long Tail hackathon** | Track: **Seeker Mobile Apps** (Android)  
**Built with:** CoinGecko API, Mobile Wallet Adapter, Jupiter, Expo and React Native

| | |
|---|---|
| Demo video (2 min) | [https://youtu.be/UlUzsQGsN40](https://youtu.be/UlUzsQGsN40) |
| Download the APK | APK_RELEASE_URL (placeholder: GitHub release link, filled after the build below) |
| Install | Android only. Download the APK, allow install from this source, open it. Build steps are in [Build the APK](#build-the-apk) |
| Repo | [github.com/Prasannaverse13/gecko-pocket](https://github.com/Prasannaverse13/gecko-pocket) |

## Screenshots

<img src="docs/screens/scan.png" width="220"> <img src="docs/screens/stocks.png" width="220"> <img src="docs/screens/alerts.png" width="220">

Screens above were captured from a web preview with live CoinGecko data, before the web platform was removed from `app.json`. They are being retaken from the APK on a phone. Preview mode skips the wallet sign in and is off by default (`PREVIEW_MODE=1` on the server, never set it in production).

## What it does

- **Scan**: search a Solana token or paste a mint and see price, liquidity, safety and top holders.
- **Stocks**: tokenized stocks on Solana with their price.
- **Alerts**: set price alerts. The server checks CoinGecko every minute and sends a push notification through Expo.
- **Watchlist** saved per wallet.
- **QR scan (phone only)**: the Scan tab opens the camera, reads a QR code of a token mint or wallet address (a bare address, a `solana:` link, or a Solscan or Blink link) and opens the scan screen for it. A wallet address is not a token, so the scan says CoinGecko has no token for it.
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

## How Solana Mobile is used

- **Starts from the official template.** The project scaffolding comes from `npx solana-mobile@latest create` (template `expo-web3js-minimal`): `index.js`, `polyfill.js`, `metro.config.js`, prettier and eslint config, icon assets and the `app.json` layout. The screens, server and wallet code were moved into it. We kept our own Mobile Wallet Adapter code instead of the template's `@wallet-ui` example screens, because sign in needs a server verified SIWS payload.
- **Native Android only**: Expo and React Native, no WebView, no web platform (`"platforms": ["android"]` in `app.json`). The CoinGecko key is not in the APK: it lives on the proxy server, and the app only holds the server URL.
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

- Demo video with the real product running on live CoinGecko data: https://youtu.be/UlUzsQGsN40. Checked on 6 Dec 2026.
- Installable APK: APK_RELEASE_URL (placeholder, filled after the EAS build and GitHub release below).
- Typecheck passes and the Android JS bundle builds (`npx expo export --platform android`). Checked on 6 Dec 2026.
- QR parser tested on 6 Dec 2026 with a bare address, a `solana:` link, a Solscan link and a Blink link (all returned the mint) and with junk text (returned nothing). The camera screen itself was **not** run on a phone.
- Mobile Wallet Adapter connect and sign were **not** re run on a device for this change. See Known limits.
- Screenshots above were taken from a web preview with live CoinGecko data.

## Judging criteria map

| Criterion | How this project meets it |
|---|---|
| Usefulness | A phone first token scanner with alerts for Solana Mobile owners. |
| Coingecko data at work | Scan, stocks, watchlist and alerts all come from CoinGecko. |
| Execution | A real server and a real Expo app. Steps below. |
| Solana integration | Mobile Wallet Adapter sign in and signing, Jupiter swaps. |
| Design and demo | Built for one hand use on a phone. Demo video link above. |

## What we built during the hackathon

Built during the event window (1 to 15 Dec 2026), published to GitHub on 6 Dec 2026.

## Deploy the server on Render (free tier)

1. Push this repo to GitHub.
2. In Render choose New, Blueprint, pick the repo. It reads `render.yaml` (service `gecko-pocket-api`, root `server/`, health check `/health`).
3. Set `COINGECKO_API_KEY` and `COINGECKO_API_PLAN` when asked. `SESSION_SECRET` is generated. Do not set `PREVIEW_MODE`.
4. When it is live, open `https://gecko-pocket-api.onrender.com/health`. It should return `{"ok":true,...}`.
5. If Render gave a different URL (the name was taken), change it in three places: `PROD_URL` in `src/config.ts`, `EXPO_PUBLIC_API_URL` in `eas.json`, and `SIWS_DOMAIN` and `SIWS_URI` in the Render environment.

## Build the APK

Needs a free Expo account. The preview profile in `eas.json` builds an installable APK (`buildType: apk`) and points the app at the Render URL.

```bash
npm install
npm install -g eas-cli
eas login
eas init                                     # links the project, writes the project id
eas build -p android --profile preview       # cloud build, prints a link to the .apk
curl -L -o gecko-pocket.apk "<apk link from the build page>"
```

Publish it as a GitHub release (needs the GitHub CLI, `gh auth login`):

```bash
gh release create v0.1.0 gecko-pocket.apk --title "Gecko Pocket v0.1.0" --notes "Android APK (EAS preview build)."
```

Then paste the release URL over `APK_RELEASE_URL` above. If you built before, delete the local `android/` folder so the new `app.json` (camera permission) is used.

## Run it locally

Needs Node 20 or newer, Android Studio (SDK and JDK), an Android phone with USB debugging and a Solana wallet app such as Phantom or Solflare.

```bash
cd server && npm install && cp .env.example .env && npm start   # http://localhost:8787
cd .. && npm install && cp .env.example .env                    # set EXPO_PUBLIC_API_URL=http://<your-lan-ip>:8787
npm run android                                                 # builds a dev client and installs it
npm start
```

The Android emulator can use `http://10.0.2.2:8787`. Wallet signing needs a real wallet app on the phone.

## Environment variables

`.env.example` files have no real keys. Never commit `.env`.

App (`.env`):

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL of the proxy server. Default is the Render URL in `src/config.ts` |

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
- **Render free tier:** the server sleeps after about 15 minutes idle, so the first request takes up to a minute and price alerts are only checked while it is awake. Its disk is also temporary: watchlists, alerts and push tokens in `server/data` are lost when it restarts, sleeps or redeploys. Sign in still works because sessions are signed with `SESSION_SECRET`. Real alerts need a paid disk or a database. Not done.
- The Render URL `gecko-pocket-api.onrender.com` is assumed from the service name. Confirm it after deploying (see Deploy).
- The app icon and splash are the official template's placeholder images.
- The QR camera screen and Mobile Wallet Adapter sign in were not run on a phone for this change.

## Data and license

Data provided by [CoinGecko API](https://www.coingecko.com/en/api). MIT license, see `LICENSE`.

## Team

| | |
|---|---|
| Prasannaram | GitHub [Prasannaverse13](https://github.com/Prasannaverse13) · X [@_iamrpr_](https://x.com/_iamrpr_) |
