# StoxMap Terminal

StoxMap is a private stock and IPO dashboard with US data from Massive and optional NSE data from Upstox.

[Open StoxMap](https://stoxmap.vercel.app/)

## Run locally

Use Node.js 22.12 or newer within the Node 22 release line. From the checkout, run:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000. Use Ctrl+K or ⌘K to search, select a chart period or style, and use the mouse or arrow keys to inspect OHLCV. The watchlist is saved to this browser.

Run `npm run build` and then `npm start` to serve the production build and API together. The production server defaults to loopback and accepts a `HOST` environment variable.

## Project structure

- `src/main.tsx` mounts React. `src/App.tsx` coordinates dashboard state and user actions.
- `src/components/` contains the chart, quote, watchlist, signals, search, news, and IPO views.
- `src/store/` contains the Redux Toolkit store, dashboard actions, and watchlist persistence.
- `src/api/routes.ts` dispatches API requests. `src/api/provider.ts` handles provider credentials, caching, and request limits on the server.
- `vite.config.ts` configures the React development server and connects it to the existing API handler. `server.ts` serves the built dashboard and the same API in production.

## Configure market data

Copy `.env.example` to `.env` if needed, set `MASSIVE_API_KEY`, and restart the server. StoxMap opens on NSE when Upstox is configured and falls back to US otherwise.

- `MASSIVE_API_KEY` enables US ticker lookup, daily bars, news, and IPO listings on the Basic plan. US current-session intraday is unavailable. All covers the history available on the configured feed, up to two years.

To enable NSE, set UPSTOX_ANALYTICS_TOKEN in your local .env, restart the server, and select **NSE**. Upstox supplies NSE lookup, quotes, intraday and daily candles, news, and IPO data.

The server listens on loopback and sends credentials directly to the provider. Keep `.env` local. Review provider display permissions before hosting data for other users.

The terminal derives 30-day return, average session volume, distance from SMA 20, RSI, MACD, and the 52-week range from provider bars. A dash means the field is unavailable. This app links to IPO information and has no order submission.

Run `npm run typecheck` to check TypeScript without building, or `npm test` for the production build and regression checks.
