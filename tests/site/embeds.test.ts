import { afterEach, describe, expect, it, vi } from 'vitest'
import { prepareBody } from '@/lib/blog/html'
import { embedSrc, ownMediaPath } from '@/lib/blog/embeds'
import { IFRAME_CASES, OWN_ORIGINS, POSTER_CASES, VIDEO_SRC_CASES } from '../embed-cases'

// The site's own check of a body's embeds (src/lib/blog/embeds.ts): the same answers as the CMS (tests/embed-cases.ts).
describe('embedSrc (site)', () => {
  it.each(IFRAME_CASES)('%s', (input, out) => expect(embedSrc(input)).toBe(out))
})

describe('ownMediaPath (site)', () => {
  it.each(VIDEO_SRC_CASES)('video %s', (input, out) => expect(ownMediaPath(input, 'video', OWN_ORIGINS)).toBe(out))
  it.each(POSTER_CASES)('poster %s', (input, out) => expect(ownMediaPath(input, 'image', OWN_ORIGINS)).toBe(out))
})

describe('prepareBody: embeds', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('shows older posts\' YouTube players in privacy mode, sandboxed', () => {
    const { html } = prepareBody('<div data-type="embed-block"><iframe src="https://www.youtube.com/embed/UevLP1rZNVA"></iframe></div>')
    expect(html).toContain('src="https://www.youtube-nocookie.com/embed/UevLP1rZNVA"')
    expect(html).toContain('sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"')
    expect(html).toContain('class="pb-embed"')
  })

  it('drops players and videos from anywhere else', () => {
    const { html } = prepareBody('<iframe src="https://docs.google.com/document/d/x/preview"></iframe><video src="https://evil.example/x.mp4"></video><p>Text</p>')
    expect(html).not.toContain('docs.google.com')
    expect(html).not.toContain('evil.example')
    expect(html).not.toContain('<video')
  })

  it('draws the Video block and older bare videos as a captioned figure', () => {
    vi.stubEnv('SITE_ORIGIN', 'https://near.org')
    const { html } = prepareBody('<figure data-type="video"><video src="https://near.org/cms/a1b2c3d4e5f60718.mp4" poster="/cms/a1b2c3d4e5f60718.webp"></video><figcaption>The launch</figcaption></figure><video src="/cms/961b3c95cf5f6411.mp4" muted loop></video>')
    expect(html).toContain('<figure class="pb-embed pb-video" data-reveal=""><video src="/cms/a1b2c3d4e5f60718.mp4" poster="/cms/a1b2c3d4e5f60718.webp" controls="" preload="metadata" playsinline=""></video><figcaption class="pb-cap">The launch</figcaption></figure>')
    expect(html).toContain('<figure class="pb-embed pb-video" data-reveal=""><video src="/cms/961b3c95cf5f6411.mp4"')
  })
})
