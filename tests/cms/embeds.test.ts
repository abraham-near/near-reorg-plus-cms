import { afterEach, describe, expect, it, vi } from 'vitest'
import { embedSrc, ownMediaPath, ownOrigins } from '@/cms/lib/embeds'
import { sanitizeRichHtml } from '@/cms/lib/sanitize'
import { IFRAME_CASES, OWN_ORIGINS, POSTER_CASES, VIDEO_SRC_CASES } from '../embed-cases'

// What a CMS body may embed (src/cms/lib/embeds.ts): iframe players from a short list, and videos of our own media library.
describe('embedSrc', () => {
  it.each(IFRAME_CASES)('%s', (input, out) => expect(embedSrc(input)).toBe(out))
  it('gives back its own output unchanged', () => {
    for (const [, out] of IFRAME_CASES) if (out) expect(embedSrc(out)).toBe(out)
  })
})

describe('ownMediaPath', () => {
  it.each(VIDEO_SRC_CASES)('video %s', (input, out) => expect(ownMediaPath(input, 'video', OWN_ORIGINS)).toBe(out))
  it.each(POSTER_CASES)('poster %s', (input, out) => expect(ownMediaPath(input, 'image', OWN_ORIGINS)).toBe(out))
})

describe('ownOrigins', () => {
  afterEach(() => vi.unstubAllEnvs())
  it('reads the same variables as the site, and skips invalid ones', () => {
    vi.stubEnv('SITE_ORIGIN', 'https://near.org/')
    vi.stubEnv('CMS_ORIGIN', 'not a url')
    vi.stubEnv('RAILWAY_PUBLIC_DOMAIN', 'near-staging.up.railway.app')
    expect(ownOrigins()).toEqual(['https://near.org', 'https://near-staging.up.railway.app'])
  })
})

describe('sanitizeRichHtml: embeds', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('stores YouTube players in privacy mode and drops Google Docs', () => {
    const out = sanitizeRichHtml('<div data-type="embed-block"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe></div><iframe src="https://docs.google.com/forms/d/e/x/viewform"></iframe>')
    expect(out).toContain('src="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"')
    expect(out).toContain('sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"')
    expect(out).not.toContain('docs.google.com')
  })

  it('keeps our own videos as /cms paths, with controls, and drops videos from elsewhere', () => {
    vi.stubEnv('SITE_ORIGIN', 'https://near.org')
    const out = sanitizeRichHtml([
      '<figure data-type="video"><video src="https://near.org/cms/a1b2c3d4e5f60718.mp4" poster="https://evil.example/p.jpg" autoplay></video><figcaption>Ours</figcaption></figure>',
      '<figure data-type="video"><video src="https://evil.example/x.mp4"></video><figcaption>Theirs</figcaption></figure>',
      '<video><source src="https://evil.example/x.mp4"><source src="/cms/clip.webm"></video>',
      '<p>after</p>',
    ].join(''))
    expect(out).toContain('<figure data-type="video"><video src="/cms/a1b2c3d4e5f60718.mp4" controls="" preload="metadata"></video><figcaption>Ours</figcaption></figure>')
    expect(out).not.toContain('evil.example')
    expect(out).not.toContain('Theirs')
    expect(out).not.toContain('autoplay')
    expect(out).toContain('<source src="/cms/clip.webm">')
    expect(out).toContain('<p>after</p>')
  })

  it('leaves a body without videos exactly as DOMPurify writes it', () => {
    const html = '<p>Hi <a href="https://near.org" target="_blank">there</a></p>'
    expect(sanitizeRichHtml(html)).toBe('<p>Hi <a href="https://near.org" target="_blank" rel="noopener noreferrer">there</a></p>')
  })
})
