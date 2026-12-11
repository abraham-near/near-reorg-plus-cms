// The site's figures, in one place, so pages stop disagreeing (they said $20B+, $24B+ and $38B+ for the same Intents volume).
// A static snapshot read from the live sources below on AS_OF. Not live yet: the Intents and revenue dashboard teams are being asked for
// endpoints; when they exist, these become fetched values and this file their fallback.
//
// Sources (Dec 4, 2026):
//   revenue.near.org          Intents volume, fees, confidential TVL, users, monthly net revenue (its page embeds the series)
//   api.llama.fi              DefiLlama near-intents volume and fees (cross-check, and the 24h / 30d changes)
//   api.coingecko.com         NEAR price, 24h and 30d change
//   api.nearblocks.io/v1/stats  block time (0.566 s measured), nodes online, total transactions
//   rpc.mainnet.near.org      shard count (EXPERIMENTAL_protocol_config: 10)
//   1click.chaindefuser.com/v0/tokens  assets (234) NEAR Intents supports
//   Dune dune.near.dataset_near_intents_metrics  chains with any Intents volume (37 on Dec 11)
//   status.near.org           60-day uptime per service

import { fixed } from "./figure-audit";   // TEMPORARY figure audit marks (docs/figure-audit.md)

export const AS_OF = "2026-12-04";

export const INTENTS = {
  volume: "$42B+",          // all time, routed and settled: $42.53B (revenue.near.org); DefiLlama $40.93B
  volumeN: 42,              // $B, for copy that counts up
  fees: "$68.5M",           // all-time gross fees: $68.54M (revenue.near.org); DefiLlama $67.80M
  tvl: "$140.6M",           // confidential TVL now (revenue.near.org)
  users30d: "1.01M",        // unique users, last 30 days (revenue.near.org)
  // THE chain count for the whole site: every page that names how many chains NEAR reaches reads intents.chains (or this, before Dune answers).
  // Live from Dune (lib/dune), exact, never lower than the most ever seen (lib/dune/figures.ts mostChains) nor than chainsN below.
  chains: "37+",            // 37 blockchains with Intents volume (Dune, Dec 11); the 1Click list names 39, two never traded
  chainsN: 35,              // the floor: the site never says fewer chains than this
  assets: "230+",           // 234 tokens in the 1Click token list
  swaps: "25M+",            // [[TBD: unverified]] no public source without an Intents explorer key
} as const;

/** net revenue, from revenue.near.org's revenueSeries and totalFeesSeries */
export const REVENUE = {
  total: 13.39,             // $M, all time (Aug 2025 → Dec 4, 2026)
  net30: 2.13,              // $M, Nov 5 → Dec 4 (December so far + 26/30 of November)
  fees30: 9.02,             // $M, gross fees, same 30 days
  capture: 24,              // % of fees kept as net revenue, last 30 days (the dashboard's three mechanisms add up to 24.1%)
  /** each month's net revenue, $K, oldest first: Aug 2025 → Dec 2026 (December so far) */
  monthly: [28, 29, 296, 605, 256, 526, 430, 395, 401, 824, 943, 654, 871, 2209, 2538, 1907, 474],
  /** each month's capture rate, %: Sep 2025 → Dec 2026 (December so far) */
  captureFrom: "Sep 2025",
  captureTo: "Dec 2026",
  captureMonthly: [4, 12, 8, 6, 12, 10, 11, 12, 27, 29, 20, 22, 29, 40, 24, 27],
} as const;

export const NETWORK = {
  years: fixed("6+"),              // mainnet since 2020
  yearsWord: "six",
  uptime: fixed("100%"),
  tps: fixed("1M+"),
  blockMs: 600,             // by design; 566 ms measured (NearBlocks)
  finality: fixed("1.2s"),
  shards: 10,
  fee: fixed("<$0.002"),           // [[TBD: unverified]] average transaction fee; NearBlocks' chart API (v1) was retired Nov 22, 2026
  price: "$3.22",
  nodes: 340,
} as const;

// ── Live figures (Dune) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Since Dec 10, 2026 the Intents figures and the NEAR price come from Dune (src/lib/dune/figures.ts, server-only): the Intents figures once a day
// (Dune's Intents tables refresh ~03:00 UTC; the site reads them after 04:00 UTC), the price every six hours (04, 10, 16, 22 UTC). The constants
// above are the fallback when Dune is not configured (DUNE_API_KEY) or does not answer. Pages read them with getFigures() (server) and hand them
// to client components through FiguresProvider (components/figures).

/** a figure's change, in percent: over the last 24 hours and the last 30 days */
export type Delta = { d24: number; d30: number };

export type Figures = {
  /** the day (UTC) the Intents figures are complete through, YYYY-MM-DD */
  asOf: string;
  /** when the price was read (ISO), null in the fallback */
  priceAt: string | null;
  /** which parts came from Dune */
  live: { intents: boolean; price: boolean };
  intents: { volume: string; volumeN: number; fees: string; tvl: string; chains: string; assets: string; swaps: string };
  price: string;
  deltas: { fees: Delta; tvl: Delta; volume: Delta; price: Delta };
};

/** the snapshot above as Figures: what the site shows until Dune answers */
export const STATIC_FIGURES: Figures = {
  asOf: AS_OF,
  priceAt: null,
  live: { intents: false, price: false },
  intents: { volume: INTENTS.volume, volumeN: INTENTS.volumeN, fees: INTENTS.fees, tvl: INTENTS.tvl, chains: INTENTS.chains, assets: INTENTS.assets, swaps: INTENTS.swaps },
  price: NETWORK.price,
  // the Dec 4 snapshot's changes (DefiLlama, CoinGecko, revenue.near.org's TVL series)
  deltas: { fees: { d24: 1.9, d30: 15.7 }, tvl: { d24: 7.5, d30: 2.1 }, volume: { d24: 1.1, d30: 12.5 }, price: { d24: -4.6, d30: -19.9 } },
};
