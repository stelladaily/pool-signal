# Pool Signal — Solana Liquidity Lens

Trending is not the same as liquid. Pool Signal shows how much of a Solana
pool sample's reported trading volume is concentrated in the largest pools,
how much is on thin reserves, and which pools are accelerating.

**Track:** CoinGecko Long Tail — Analytics, Data & Media (Dec 2026).
This is a new, purpose-built project, not a fork of the builder kit or a
resubmission of another project.

## Run

Requires Node.js 22+. No dependencies and no wallet.

```sh
npm test
npm start
```

Open http://localhost:3000. Default preview mode fetches real public
GeckoTerminal data (a CoinGecko product). For CoinGecko Onchain API mode,
copy `.env.example` to `.env` and privately set `COINGECKO_KEY`.
Use `COINGECKO_PLAN=pro` for the hackathon Analyst key, or `demo` for a
compatible Demo key. Restart the server. The banner reports which source is
in use and the time the response was fetched. No synthetic data is served.

## How CoinGecko API is used

Server-side `/onchain/networks/solana/trending_pools` provides the default
sample. `/onchain/search/pools` with `network=solana` powers token and pool
lookup. Price change, reserves and volume from the provider drive all
metrics and CSV exports. The app reports missing values instead of filling
them in. Each query is cached for 90 seconds and concurrent matching
requests coalesce. If an upstream request fails, the app may serve and
clearly label that query's cached response (at most one hour old).
The server keeps credentials out of browser requests.

[Trending pools API](https://docs.coingecko.com/reference/trending-pools-network) ·
[Search pools API](https://docs.coingecko.com/reference/search-pools)

## How Solana is used

All data comes from Solana DEX pools. The app checks the provider's network
identifier and pool address format, links rows to the precise Solana pool,
and exports both pool addresses and base token mints. It doesn't custody
keys, place trades, or ask users to sign anything.

| Measure | Calculation |
| --- | --- |
| Top-three concentration | 24h volume of the three busiest rows divided by total known 24h volume in the returned sample |
| Thin reserves | Reported reserve value below USD 50,000, a descriptive cutoff rather than a protocol warning |
| Daily turnover | 24h volume divided by reported reserves, where reserves are positive |
| Hourly pace | Last-hour volume divided by the prior 23 hours' average; highlighted above or at 3× |

Search and trending show the first page, not the entire network. Reserve
value isn't executable market depth. High turnover alone doesn't prove
wash trading, and a thin-pool flag isn't a buy/sell recommendation.
Pool creation times and volume are source-reported, not block timestamps.
The same token can have multiple pools. Results are scoped by pool
address, not merged by symbol.

## Host the judge demo

Publish the source in a **public GitHub repository** and deploy the app
from it on a Node.js 22+ host. The provided Vercel configuration maps the
frontend and API for a no-build deployment; alternatively use `npm start`
on a Node host. Put `COINGECKO_KEY` and `COINGECKO_PLAN=pro` in the host's
environment variable settings, not Git or the web app. Verify the demo as
a signed-out visitor. After the contest key expires, replace it or clear it
to return to labeled public mode. A deployed instance, README screenshots,
and an accessible demo recording are needed before entry.

The ChatGPT Sites deployment uses the same frontend and analytics module
via the Worker build: `node build-worker.mjs` outputs `dist/server/index.js`.
Its credentialless preview can fall back to a timestamped GeckoTerminal
snapshot if live public upstream access fails. The active CoinGecko-key
deployment never falls back to that snapshot for an API verification.


## Live demo and walkthrough

[Open Pool Signal – public app](https://xsis-pool-signal.xsis-4147.chatgpt.site). The hosted dashboard runs on the CoinGecko Onchain API and does not need a wallet.

These two GIFs illustrate the live flow using timestamped data from the deployed app.

![Trending sample and real volume-versus-reserves example](trending-flow.gif)

![Exact mint search and CSV export workflow](pool-compare-flow.gif)
