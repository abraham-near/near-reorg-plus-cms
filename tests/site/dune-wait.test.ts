// getFigures never holds a page on Dune (src/lib/dune/figures.ts WAIT): with an empty cache (right after a deploy) Dune's query took 5–20 s and the
// homepage waited for it. A Dune that does not answer now gives the last saved read within about a second.
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DailyRow } from '@/lib/dune/format'

const ROW: DailyRow = {
  as_of: '2026-12-09',
  volume: 44049589731.41586, volume_1d: 43878251715.102875, volume_30d: 38686073835.7394,
  fees: 72647252.20807073, fees_1d: 72222068.62370805, fees_30d: 60647788.79542189,
  tvl: 134568299.4583193, tvl_1d: 136319008.73355734, tvl_30d: 139641812.7767788,
  swaps: 41458952, chains: 37, assets: 252,
}

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }))
vi.mock('@/lib/dune/store', () => ({
  lastSnapshot: async (kind: string) => (kind === 'intents' ? ROW : kind === 'chains-traded' ? { chains: 37 } : null),
  saveSnapshot: async () => {},
}))

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs() })

describe('getFigures with a Dune that does not answer', () => {
  it('goes on with the last saved read within about a second', async () => {
    vi.stubEnv('DUNE_API_KEY', 'test')
    vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})))   // Dune never answers
    const { getFigures } = await import('@/lib/dune/figures')
    const t0 = Date.now()
    const f = await getFigures()
    expect(Date.now() - t0).toBeLessThan(1_500)
    expect(f.asOf).toBe('2026-12-09')
    expect(f.intents.volume).toContain('$44B+')
  })
})
