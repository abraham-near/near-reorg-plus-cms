// Dune's rows → the site's figures: the rounding the copy uses ("$44B+", "39+ chains", "$72.6M"), the 24h / 30d changes, a sanity check on what
// came back, and the refresh schedule. Pure, so tests/site/dune-figures.test.ts covers it without Dune.
import type { Delta, Figures } from "@/lib/figures";

/** the daily query's one row (src/lib/dune/queries.ts DAILY_SQL); Dune returns numbers, dates as strings */
export type DailyRow = {
  as_of: string;
  volume: number; volume_1d: number; volume_30d: number;
  fees: number; fees_1d: number; fees_30d: number;
  tvl: number; tvl_1d: number; tvl_30d: number;
  swaps: number; chains: number; assets: number;
};

/** the price query's one row (PRICE_SQL) */
export type PriceRow = { price: number; at: string; price_1d: number | null; price_30d: number | null };

const finite = (...v: unknown[]) => v.every((x) => typeof x === "number" && Number.isFinite(x));

/** a change in percent, one decimal; 0 when there is nothing to compare with */
export const pct = (now: number, then: number | null | undefined): number =>
  then && finite(now, then) && then > 0 ? Math.round((now / then - 1) * 1000) / 10 : 0;

const delta = (now: number, d1: number | null | undefined, d30: number | null | undefined): Delta => ({ d24: pct(now, d1), d30: pct(now, d30) });

/** a chain count as the copy says it: exact, with "+" ("39+"). Exact, not rounded, since it never goes down (dune/figures.ts mostChains) */
export const chainsPlus = (n: number) => `${Math.floor(n)}+`;

/** floor to a step, as "250+": a count the copy can keep saying for a while */
const floorPlus = (n: number, step: number) => `${Math.floor(n / step) * step}+`;

/** the daily row as the Intents half of Figures, or null when it does not look right (so the fallback stays) */
export function intentsFromRow(r: DailyRow | null | undefined): Pick<Figures, "asOf" | "intents"> & { deltas: Omit<Figures["deltas"], "price"> } | null {
  if (!r || !finite(r.volume, r.fees, r.tvl, r.swaps, r.chains, r.assets)) return null;
  // all-time volume and fees only grow; these floors sit well under the Dec 4, 2026 snapshot ($42B, $68M): anything lower is a broken read
  if (r.volume < 1e10 || r.fees < 1e7 || r.tvl <= 0 || r.chains <= 0 || r.assets <= 0) return null;
  const volumeN = Math.floor(r.volume / 1e9);
  return {
    asOf: String(r.as_of).slice(0, 10),
    intents: {
      volume: `$${volumeN}B+`,
      volumeN,
      fees: `$${(r.fees / 1e6).toFixed(1)}M`,
      tvl: `$${(r.tvl / 1e6).toFixed(1)}M`,
      chains: chainsPlus(r.chains),
      assets: floorPlus(r.assets, 10),
      swaps: `${Math.floor(r.swaps / 1e6)}M+`,
    },
    deltas: {
      fees: delta(r.fees, r.fees_1d, r.fees_30d),
      tvl: delta(r.tvl, r.tvl_1d, r.tvl_30d),
      volume: delta(r.volume, r.volume_1d, r.volume_30d),
    },
  };
}

/** the price row as the price half of Figures, or null */
export function priceFromRow(r: PriceRow | null | undefined): { price: string; priceAt: string; delta: Delta } | null {
  if (!r || !finite(r.price) || r.price <= 0) return null;
  const at = new Date(String(r.at).replace(" UTC", "Z").replace(" ", "T"));
  return { price: `$${r.price.toFixed(2)}`, priceAt: Number.isNaN(at.getTime()) ? String(r.at) : at.toISOString(), delta: delta(r.price, r.price_1d, r.price_30d) };
}

/** the hours (UTC) each part is read: the Intents figures after Dune's ~03:00 refresh, the price four times a day on the same clock */
export const DAILY_HOURS = [4] as const;
export const PRICE_HOURS = [4, 10, 16, 22] as const;

/** seconds from `now` to the next of these whole hours (UTC); at least a minute */
export function secondsUntilNext(now: number, hours: readonly number[]): number {
  const d = new Date(now);
  const day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const next = [...hours].sort((a, b) => a - b).map((h) => day + h * 3600_000).find((t) => t > now) ?? day + 86_400_000 + Math.min(...hours) * 3600_000;
  return Math.max(60, Math.ceil((next - now) / 1000));
}
