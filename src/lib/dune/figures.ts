import "server-only";
// The site's live figures, read from Dune (https://docs.dune.com/api-reference): the Intents figures once a day, the NEAR price every six hours.
// Each read is a "use cache" entry whose lifetime runs to the next scheduled hour (format.ts DAILY_HOURS, PRICE_HOURS), so a page serves the cached
// figures and the first request after 04:00 UTC (or 10, 16, 22 for the price) reads Dune again in the background. Visitors never wait on Dune
// (not even on an empty cache after a deploy: getFigures' WAIT) and never cause more than one read per slot. Cost: about 2–4 Dune credits a day for the Intents query and a fraction of one per price read
// (~200–350 a month of the plan's 200K). A deploy reads once more when the pages are prerendered.
//
// The key is DUNE_API_KEY (Railway variables; never in the repo). Without it, or when Dune fails or returns something that does not look right,
// the figures fall back to the last good read in this process, then to the last one saved in the database (store.ts, 30 days of rows, so it
// survives a restart), then to lib/figures.ts's snapshot; a failed read is retried after 15 minutes.
import { cacheLife } from "next/cache";
import { INTENTS, STATIC_FIGURES, type Figures } from "@/lib/figures";
import { DAILY_HOURS, PRICE_HOURS, chainsPlus, intentsFromRow, priceFromRow, secondsUntilNext, type DailyRow, type PriceRow } from "./format";
import { DAILY_SQL, PRICE_SQL } from "./queries";
import { lastSnapshot, saveSnapshot } from "./store";
import { mark, stale } from "@/lib/figure-audit";

const API = "https://api.dune.com/api/v1";
const TIMEOUT = 45_000;   // a query takes ~5–20 s on Dune's medium engine
const RETRY = 15 * 60;    // seconds before a failed read is tried again

/** runs SQL on Dune and returns its first row, or null (no key, an error, a timeout) */
async function duneRow<T>(sql: string): Promise<T | null> {
  const key = process.env.DUNE_API_KEY;
  if (!key) return null;
  const headers = { "X-Dune-API-Key": key, "Content-Type": "application/json" };
  const deadline = Date.now() + TIMEOUT;
  const signal = AbortSignal.timeout(TIMEOUT);
  try {
    const run = await fetch(`${API}/sql/execute`, { method: "POST", headers, body: JSON.stringify({ sql, performance: "medium" }), signal });
    const { execution_id: id } = (await run.json()) as { execution_id?: string };
    if (!run.ok || !id) throw new Error(`execute ${run.status}`);
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 1500));
      const st = (await (await fetch(`${API}/execution/${id}/status`, { headers, signal })).json()) as { state?: string };
      if (st.state === "QUERY_STATE_COMPLETED") {
        const res = (await (await fetch(`${API}/execution/${id}/results`, { headers, signal })).json()) as { result?: { rows?: T[] } };
        return res.result?.rows?.[0] ?? null;
      }
      if (st.state && /FAILED|CANCELED|EXPIRED/.test(st.state)) throw new Error(st.state);
    }
    throw new Error("timeout");
  } catch (e) {
    console.error(`[dune] ${e instanceof Error ? e.message : e}`);
    return null;
  }
}

type Intents = NonNullable<ReturnType<typeof intentsFromRow>>;
type Price = NonNullable<ReturnType<typeof priceFromRow>>;
// the last good read of each, for this server process: a failed read keeps showing it instead of the older snapshot
let lastIntents: Intents | null = null;
let lastPrice: Price | null = null;

// The chain count never goes down: Dune counts the chains with any Intents volume, and a correction to its data could drop it for a day,
// and "37+" turning into "36+" reads as a mistake. The site says the most ever read (kept in the database as a "chains-traded" snapshot,
// which is saved only when it grows and so never ages out), and never fewer than lib/figures.ts INTENTS.chainsN.
let most: number = INTENTS.chainsN;
export async function mostChains(n: number): Promise<number> {
  const saved = (await lastSnapshot<{ chains: number }>("chains-traded"))?.chains ?? 0;
  const top = Math.max(Math.floor(n), saved, most);
  if (top > saved) await saveSnapshot("chains-traded", { chains: top });
  return (most = top);
}
const withMostChains = async (i: Intents | null, n: number | undefined): Promise<Intents | null> =>
  i && { ...i, intents: { ...i.intents, chains: chainsPlus(await mostChains(n ?? 0)) } };

async function readIntents(): Promise<Intents | null> {
  "use cache";
  const row = await duneRow<DailyRow>(DAILY_SQL);
  const got = await withMostChains(intentsFromRow(row), row?.chains);
  const secs = got ? secondsUntilNext(Date.now(), DAILY_HOURS) : RETRY;
  cacheLife({ stale: 300, revalidate: secs, expire: secs + 2 * 86_400 });
  if (got) { lastIntents = got; await saveSnapshot("intents", row!); return got; }
  if (lastIntents) return lastIntents;
  const saved = await lastSnapshot<DailyRow>("intents");
  // the saved row's own count is ignored: rows saved before Dec 11 counted every listed chain (39), not the traded ones
  return (lastIntents = await withMostChains(intentsFromRow(saved), 0));
}

async function readPrice(): Promise<Price | null> {
  "use cache";
  const row = await duneRow<PriceRow>(PRICE_SQL);
  const got = priceFromRow(row);
  const secs = got ? secondsUntilNext(Date.now(), PRICE_HOURS) : RETRY;
  cacheLife({ stale: 300, revalidate: secs, expire: secs + 86_400 });
  if (got) { lastPrice = got; await saveSnapshot("price", row!); return got; }
  return lastPrice ?? (lastPrice = priceFromRow(await lastSnapshot<PriceRow>("price")));
}

/** marks each string, live or snapshot, for the temporary figure audit (lib/figure-audit.ts, docs/figure-audit.md) */
const markIntents = (i: Figures["intents"], m: (s: string) => string): Figures["intents"] =>
  ({ ...i, volume: m(i.volume), fees: m(i.fees), tvl: m(i.tvl), chains: m(i.chains), assets: m(i.assets), swaps: m(i.swaps) });

// Never wait on Dune (Dec 15, 2026). The cached reads above answer at once while their entry lives; but the cache is the server process's memory, so
// after every deploy or restart the first visitor's request ran Dune's query (5–20 s, up to TIMEOUT) before the page could stream: / took 10.4 s
// to finish right after a deploy, 0.3 s on the next request. Now a read gets WAIT ms; past that the page goes on with the last good read (this
// process's, else the database's, else lib/figures.ts's snapshot) while the read finishes in the background and fills the cache for the next
// request. The build (prerendering /analytics) still waits for Dune, so a static page is never baked with the fallback.
const WAIT = process.env.NEXT_PHASE === "phase-production-build" ? TIMEOUT + 5_000 : 1_000;
async function within<T>(read: Promise<T>, fallback: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<typeof LATE>((r) => { timer = setTimeout(() => r(LATE), WAIT); });
  const first = await Promise.race([read, late]);
  clearTimeout(timer);
  if (first !== LATE) return first as T;
  read.catch(() => {});   // it goes on, and fills the cache when Dune answers
  return fallback();
}
const LATE = Symbol("late");
const intentsFallback = async (): Promise<Intents | null> =>
  lastIntents ?? (lastIntents = await withMostChains(intentsFromRow(await lastSnapshot<DailyRow>("intents")), 0));
const priceFallback = async (): Promise<Price | null> => lastPrice ?? (lastPrice = priceFromRow(await lastSnapshot<PriceRow>("price")));

/** the site's figures: Dune's where it answered (or the last good read, when it has not yet: see WAIT), lib/figures.ts's snapshot for the rest */
export async function getFigures(): Promise<Figures> {
  const [intents, price] = await Promise.all([within(readIntents(), intentsFallback), within(readPrice(), priceFallback)]);
  const f = STATIC_FIGURES;
  return {
    asOf: intents?.asOf ?? f.asOf,
    priceAt: price?.priceAt ?? f.priceAt,
    live: { intents: !!intents, price: !!price },
    intents: markIntents(intents?.intents ?? f.intents, intents ? mark : stale),
    price: (price ? mark : stale)(price?.price ?? f.price),
    deltas: { ...f.deltas, ...intents?.deltas, ...(price && { price: price.delta }) },
  };
}
