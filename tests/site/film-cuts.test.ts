import { describe, expect, it } from 'vitest'
import { filmCuts } from '@/components/economics/x/film-cuts'

// A minimal fragmented MP4 like the economics hero's film: ftyp, moov (with mdhd's timescale), fragments (moof with tfdt, then mdat), mfra.
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const box = (type: string, body: number[]) => [...u32(8 + body.length), ...[...type].map((c) => c.charCodeAt(0)), ...body]
const mdhd = (scale: number) => box('mdhd', [0, 0, 0, 0, ...u32(0), ...u32(0), ...u32(scale), ...u32(0), 0, 0, 0, 0])
const tfdt64 = (t: number) => box('tfdt', [1, 0, 0, 0, ...u32(0), ...u32(t)])
const tfdt32 = (t: number) => box('tfdt', [0, 0, 0, 0, ...u32(t)])

function film(times: number[], scale = 15360, v1 = true) {
  const parts = [box('ftyp', [...'iso5'].map((c) => c.charCodeAt(0))), box('moov', box('trak', box('mdia', mdhd(scale))))]
  const offsets: number[] = []
  let at = parts.reduce((n, p) => n + p.length, 0)
  for (const t of times) {
    const frag = [...box('moof', box('traf', v1 ? tfdt64(t * scale) : tfdt32(t * scale))), ...box('mdat', new Array(100).fill(7))]
    offsets.push(at); at += frag.length; parts.push(frag)
  }
  const end = at
  parts.push(box('mfra', [0, 0, 0, 0]))
  return { bytes: new Uint8Array(parts.flat()), offsets, end }
}

describe('filmCuts', () => {
  it('cuts the handoff layout: five 0.8 s fragments per half', () => {
    const f = film([0, 0.8, 1.6, 2.4, 3.2, 4, 4.8, 5.6, 6.4, 7.2])
    expect(filmCuts(f.bytes, f.bytes.length, f.bytes.length, 4)).toEqual({ loopStart: f.offsets[5], filmEnd: f.end })
  })

  it('cuts a two-fragment encode, with 32-bit times', () => {
    const f = film([0, 4], 60, false)
    expect(filmCuts(f.bytes, f.bytes.length, f.bytes.length, 4)).toEqual({ loopStart: f.offsets[1], filmEnd: f.end })
  })

  it('ends at the file when there is no mfra', () => {
    const f = film([0, 4])
    const bytes = f.bytes.subarray(0, f.end)
    expect(filmCuts(bytes, bytes.length, bytes.length, 4)).toEqual({ loopStart: f.offsets[1], filmEnd: f.end })
  })

  it('waits for the bytes that decide each cut while the file streams in', () => {
    const f = film([0, 4])
    const n = f.bytes.length
    expect(filmCuts(f.bytes, f.offsets[1] + 10, n, 4)).toEqual({})
    expect(filmCuts(f.bytes, f.offsets[1] + 60, n, 4)).toEqual({ loopStart: f.offsets[1] })
    expect(filmCuts(f.bytes, n, n, 4)).toEqual({ loopStart: f.offsets[1], filmEnd: f.end })
  })

  it('finds no cut in a film without a fragment at the seam', () => {
    const f = film([0, 3.5])
    expect(filmCuts(f.bytes, f.bytes.length, f.bytes.length, 4)).toEqual({})
  })
})
