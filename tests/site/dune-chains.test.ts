import { beforeEach, describe, expect, it, vi } from "vitest";

// The site's chain count (lib/dune/figures.ts mostChains): exact, never lower than the most ever read, nor than lib/figures.ts INTENTS.chainsN.
const store = vi.hoisted(() => ({ saved: null as { chains: number } | null, saves: [] as object[] }));
vi.mock("@/lib/dune/store", () => ({
  lastSnapshot: vi.fn(async () => store.saved),
  saveSnapshot: vi.fn(async (_kind: string, row: { chains: number }) => { store.saves.push(row); store.saved = row; }),
}));
vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

import { chainsPlus } from "@/lib/dune/format";
import { INTENTS } from "@/lib/figures";

const load = async () => (await import("@/lib/dune/figures")).mostChains;

describe("chain count", () => {
  beforeEach(() => { vi.resetModules(); store.saved = null; store.saves = []; });

  it("says the exact count with a plus", () => {
    expect(chainsPlus(39)).toBe("39+");
    expect(chainsPlus(41.0)).toBe("41+");
  });

  it("grows with Dune and saves the new most", async () => {
    const most = await load();
    expect(await most(42)).toBe(42);
    expect(store.saves).toEqual([{ chains: 42 }]);
  });

  it("never goes down when a chain goes quiet", async () => {
    store.saved = { chains: 41 };
    const most = await load();
    expect(await most(38)).toBe(41);
    expect(store.saves).toEqual([]);
  });

  it("never says fewer than the documented floor, even with no database", async () => {
    const most = await load();
    expect(await most(30)).toBe(INTENTS.chainsN);
  });
});
