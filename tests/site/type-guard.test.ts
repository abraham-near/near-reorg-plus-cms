import fs from 'node:fs'
import path from 'node:path'
import postcss from 'postcss'
import { describe, expect, it } from 'vitest'

// The guard for the type scale (src/design-system/type.ts → src/styles/type.css): every font size in the CSS the menu's pages load reads a
// role (var(--type-*)) or is relative to one (em, %, inherit). A hand-written px / rem / clamp() fails here, with its file and selector.
// The home's own folders (components/v1, v4, v5, v7) are not on the scale yet and are left out.

const SRC = path.resolve(import.meta.dirname, '../../src') + '/'
const ROUTES = ['page.tsx', 'protocol', 'chain-abstraction', 'quantum-security', 'economics', 'community', 'near-foundation', 'history', 'research',
  'solutions', 'brand', 'blog', 'blog/[slug]', 'analytics', 'contact', 'terms', 'privacy', 'cookies']
const OUTSIDE = /components\/(v1|v4|v5|v7|design-system)\//

/** what may keep its own size: type specimens on Brand, SVG labels drawn in the art's units, the post cover drawn in its container's units,
 *  and marks sized against the text they sit in */
const EXCEPTIONS = [/face__|bx-face|svg|\btext\b|tspan|::marker/, /^\.l-mark$/, /fb-mission__big/, /^\.pd-(chip|kicker|h1)$/]
const ALLOWED = /^(var\(--type-[a-z0-9-]+\)|[\d.]+em|calc\([^)]*em\s*\*[^)]*\)|calc\([\d.\s*]+em[^)]*\)|[\d.]+%|inherit|0)$/

function cssFiles(): string[] {
  const exts = ['', '.tsx', '.ts', '.css', '/index.tsx', '/index.ts']
  const resolve = (from: string, spec: string) => {
    let base: string
    if (spec.startsWith('@/')) base = SRC + spec.slice(2)
    else if (spec.startsWith('.')) base = path.resolve(path.dirname(from), spec)
    else return null
    for (const e of exts) { const p = base + e; if (fs.existsSync(p) && fs.statSync(p).isFile()) return p }
    return null
  }
  const seen = new Set<string>()
  const visit = (f: string) => {
    if (seen.has(f)) return
    seen.add(f)
    const s = fs.readFileSync(f, 'utf8')
    const re = f.endsWith('.css') ? /@import\s+["']([^"']+)["']/g : /(?:import|export)\s[^;]*?from\s+["']([^"']+)["']|import\s+["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g
    for (const m of s.matchAll(re)) { const r = resolve(f, m[1] || m[2] || m[3]); if (r) visit(r) }
  }
  for (const r of ROUTES) visit(SRC + 'app/(site)/' + (r.endsWith('.tsx') ? r : r + '/page.tsx'))
  visit(SRC + 'app/(site)/layout.tsx')
  return [...seen].filter((f) => f.endsWith('.css') && f.includes('/components/') && !OUTSIDE.test(f))
}

describe('type guard', () => {
  const files = cssFiles()

  it('finds the CSS the menu loads', () => {
    expect(files.length).toBeGreaterThan(20)
  })

  it('every font size reads a role from styles/type.css', () => {
    const bad: string[] = []
    for (const f of files) {
      const root = postcss.parse(fs.readFileSync(f, 'utf8'))
      root.walkDecls((d) => {
        const rule = d.parent
        const sel = rule && rule.type === 'rule' ? (rule as postcss.Rule).selector.trim() : ''
        if (EXCEPTIONS.some((re) => re.test(sel))) return
        if (rule && rule.type === 'rule' && (rule as postcss.Rule).nodes.some((n) => n.type === 'decl' && n.prop === 'fill')) return // SVG text, sized in the art's units
        const where = `${f.replace(SRC, '')} ${sel}`
        if (d.prop === 'font-size' && !ALLOWED.test(d.value.trim())) bad.push(`${where} { font-size: ${d.value} }`)
        if (d.prop === 'font' && /\d(px|rem)\b/.test(d.value.split('/')[0])) bad.push(`${where} { font: ${d.value} }`)
        if (/^--(t|text|fs|size)-/.test(d.prop) && !/-(lh|tr|w|ls|weight|track|leading)$/.test(d.prop) && /^clamp\(|^[\d.]+(px|rem)$/.test(d.value.trim()))
          bad.push(`${where} { ${d.prop}: ${d.value} } (a size token: point it at a role)`)
      })
    }
    expect(bad).toEqual([])
  })
})
