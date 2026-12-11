import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import { LIGHT_FROM, readImageTone, toneOf, zoneLuma } from '@/lib/image-tone'

vi.mock('next/cache', () => ({ cacheLife: () => {}, cacheTag: () => {} }))

const flat = (v: number, w = 320, h = 200) => sharp({ create: { width: w, height: h, channels: 3, background: { r: v, g: v, b: v } } }).png().toBuffer()
/** a 16:10 picture: `bottom` under the middle, `top` above it */
async function split(top: number, bottom: number) {
  const half = await flat(bottom, 320, 100)
  return sharp({ create: { width: 320, height: 200, channels: 3, background: { r: top, g: top, b: top } } }).composite([{ input: half, top: 100, left: 0 }]).png().toBuffer()
}

describe('toneOf', () => {
  it('is light from LIGHT_FROM up', () => {
    expect(toneOf(LIGHT_FROM)).toBe('light')
    expect(toneOf(LIGHT_FROM - 1)).toBe('dark')
  })
})

describe('zoneLuma', () => {
  it('averages the zone only', () => {
    const data = new Uint8Array([0, 0, 255, 255, 0, 0, 255, 255])   // 4 x 2: left half black, right half white
    expect(zoneLuma(data, 4, 2, [0, 0.5, 0, 1])).toBe(0)
    expect(zoneLuma(data, 4, 2, [0.5, 1, 0, 1])).toBe(255)
    expect(zoneLuma(data, 4, 2, [0, 1, 0, 1])).toBe(128)
  })
})

describe('readImageTone', () => {
  it('reads a white picture as light and a black one as dark', async () => {
    expect((await readImageTone(await flat(240), 'wide'))?.text).toBe('light')
    expect((await readImageTone(await flat(20), 'wide'))?.text).toBe('dark')
    expect((await readImageTone(await flat(240), 'tall'))?.text).toBe('light')
  })
  it('reads the words and the header apart: dark at the top, light under the title', async () => {
    const r = await readImageTone(await split(10, 235), 'wide')
    expect(r?.text).toBe('light')
    expect(r?.top).toBe('dark')
  })
  it('gives null for bytes that are not a picture', async () => {
    expect(await readImageTone(Buffer.from('not an image'), 'wide')).toBeNull()
  })
})

describe('coverTone', () => {
  it("takes the CMS's choice without reading the picture", async () => {
    const { coverTone } = await import('@/lib/blog/tone')
    expect(await coverTone('/cms/none.webp', null, 'light')).toEqual({ text: 'light', nav: 'light', tallText: 'light', tallNav: 'light' })
    expect(await coverTone(null, null, null)).toEqual({ text: 'dark', nav: 'dark', tallText: 'dark', tallNav: 'dark' })
  })
})
