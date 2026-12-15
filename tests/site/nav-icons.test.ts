// The header's line icons ship in the bundle (src/components/v3/header/icon-set.gen.ts), generated from public/nav/icons/*.svg. If an icon is added
// or changed and the set is not regenerated, the page would draw the old one: run `npm run icons`.
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { iconSetSource } from '../../scripts/gen-nav-icons.mjs'

describe('nav icon set', () => {
  it('is in step with public/nav/icons (npm run icons)', () => {
    const file = fs.readFileSync(path.resolve(__dirname, '../../src/components/v3/header/icon-set.gen.ts'), 'utf8')
    expect(file).toBe(iconSetSource())
  })
})
