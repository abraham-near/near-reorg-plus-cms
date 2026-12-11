import { describe, expect, it } from 'vitest'
import { intentsFromRow, pct, priceFromRow, secondsUntilNext, DAILY_HOURS, PRICE_HOURS, type DailyRow } from '@/lib/dune/format'
import { statsFor } from '@/components/analytics/content'
import { proofFor } from '@/components/solutions/content'
import { railsFor } from '@/components/chain-abstraction/content'
import { STATIC_FIGURES, type Figures } from '@/lib/figures'

// The live figures (src/lib/dune): Dune's rows, read on Dec 10, 2026, become the copy's figures; a bad row keeps the snapshot; the reads are
// scheduled at 04:00 UTC (Intents) and 04, 10, 16, 22 UTC (price).
const ROW: DailyRow = {
  as_of: '2026-12-09',
  volume: 44049589731.41586, volume_1d: 43878251715.102875, volume_30d: 38686073835.7394,
  fees: 72647252.20807073, fees_1d: 72222068.62370805, fees_30d: 60647788.79542189,
  tvl: 134568299.4583193, tvl_1d: 136319008.73355734, tvl_30d: 139641812.7767788,
  swaps: 41458952, chains: 37, assets: 252,
}

describe('intentsFromRow', () => {
  it('rounds the way the copy does', () => {
    const r = intentsFromRow(ROW)!
    expect(r.asOf).toBe('2026-12-09')
    expect(r.intents).toEqual({ volume: '$44B+', volumeN: 44, fees: '$72.6M', tvl: '$134.6M', chains: '37+', assets: '250+', swaps: '41M+' })
  })
  it('gives the 24h and 30d changes', () => {
    const r = intentsFromRow(ROW)!
    expect(r.deltas.volume).toEqual({ d24: 0.4, d30: 13.9 })
    expect(r.deltas.fees).toEqual({ d24: 0.6, d30: 19.8 })
    expect(r.deltas.tvl).toEqual({ d24: -1.3, d30: -3.6 })
  })
  it('refuses a row that does not look right', () => {
    expect(intentsFromRow(null)).toBeNull()
    expect(intentsFromRow({ ...ROW, volume: 12 })).toBeNull()
    expect(intentsFromRow({ ...ROW, fees: Number.NaN })).toBeNull()
    expect(intentsFromRow({ ...ROW, tvl: 0 })).toBeNull()
  })
})

describe('priceFromRow', () => {
  it('reads the price, its time and its changes', () => {
    expect(priceFromRow({ price: 2.68, at: '2026-12-10 18:44:00.000 UTC', price_1d: 2.83, price_30d: 3.61 }))
      .toEqual({ price: '$2.68', priceAt: '2026-12-10T18:44:00.000Z', delta: { d24: -5.3, d30: -25.8 } })
  })
  it('refuses no price', () => {
    expect(priceFromRow({ price: 0, at: '', price_1d: null, price_30d: null })).toBeNull()
  })
  it('gives no change without an earlier price', () => {
    expect(pct(2.68, null)).toBe(0)
  })
})

describe('secondsUntilNext', () => {
  const at = (iso: string) => Date.parse(iso)
  it('waits for 04:00 UTC, today or tomorrow', () => {
    expect(secondsUntilNext(at('2026-12-10T03:00:00Z'), DAILY_HOURS)).toBe(3600)
    expect(secondsUntilNext(at('2026-12-10T05:00:00Z'), DAILY_HOURS)).toBe(23 * 3600)
  })
  it('reads the price at 04, 10, 16 and 22 UTC', () => {
    expect(secondsUntilNext(at('2026-12-10T10:30:00Z'), PRICE_HOURS)).toBe(5.5 * 3600)
    expect(secondsUntilNext(at('2026-12-10T23:00:00Z'), PRICE_HOURS)).toBe(5 * 3600)
  })
})

describe('the pages read the figures they are given', () => {
  const live: Figures = { ...STATIC_FIGURES, asOf: '2026-12-09', intents: { ...STATIC_FIGURES.intents, ...intentsFromRow(ROW)!.intents }, price: '$2.68' }
  it('analytics', () => {
    const s = statsFor(live)
    expect(s.find((x) => x.key === 'volume')?.value).toBe('$44B+')
    expect(s.find((x) => x.key === 'price')?.value).toBe('$2.68')
  })
  it('solutions', () => {
    expect(proofFor(live).slice(0, 3).map((p) => p.value)).toEqual(['$44B+', '37+ chains', '250+ assets'])
  })
  it('chain abstraction', () => {
    const r = railsFor(live)
    expect(r.figs[0].n).toBe('$44B')
    expect(r.figs[1].n).toBe('41M')
    expect(r.trajText).toContain('$44B (Dec 2026)')
  })
})
