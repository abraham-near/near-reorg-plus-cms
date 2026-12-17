import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { ACCENT, FILES, MAX_GROWTH, ROLES, STEPS, typeCss } from '@/design-system/type'

// src/design-system/type.ts is the one source of truth for the site's type; src/styles/type.css is generated from it (`npm run tokens`).

describe('type scale', () => {
  it('type.css is the generated output of type.ts (run `npm run tokens` after changing the scale)', () => {
    const css = fs.readFileSync(path.resolve(import.meta.dirname, '../../src/styles/type.css'), 'utf8')
    expect(css).toBe(typeCss())
  })

  it('every step grows from 390 to 1920, never shrinks, and stays within the zoom limit', () => {
    for (const s of STEPS) {
      expect(s.max).toBeGreaterThanOrEqual(s.min)
      expect(s.top).toBeGreaterThanOrEqual(s.max)
      expect(s.top / s.min).toBeLessThanOrEqual(MAX_GROWTH + 1e-9)
    }
  })

  it('steps are ordered and nothing is under 13 px', () => {
    const sorted = [...STEPS].sort((a, b) => b.n - a.n)
    for (let i = 1; i < sorted.length; i++) expect(sorted[i].max).toBeLessThanOrEqual(sorted[i - 1].max)
    for (const s of STEPS) expect(s.min).toBeGreaterThanOrEqual(13)
  })

  it('every role reads an existing step', () => {
    for (const r of ROLES) expect(STEPS.some((s) => s.n === r.step)).toBe(true)
  })

  // a weight with no file of its own is drawn in the nearest cut the browser has: the page says 500 and shows 400 (audit Dec 15, item 01)
  it('every role asks for a weight its face has a file for', () => {
    for (const r of ROLES) expect(FILES[r.fam], `${r.name}: ${r.fam} ${r.w}`).toContain(r.w)
    expect(FILES.kepler).toContain(ACCENT.w)
  })

  it('styles/fonts.ts loads each of those weights from its own cut', () => {
    const fonts = fs.readFileSync(path.resolve(import.meta.dirname, '../../src/styles/fonts.ts'), 'utf8')
    const montreal = fonts.slice(fonts.indexOf('export const montreal ='), fonts.indexOf('export const montrealMono'))
    expect(montreal).toMatch(/Regular\.woff2", weight: "400"/)
    expect(montreal).toMatch(/Medium\.woff2", weight: "500"/)
    expect(montreal).not.toMatch(/Regular\.woff2", weight: "500"/)
  })
})
