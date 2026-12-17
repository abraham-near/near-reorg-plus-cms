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

  it('shows a YouTube player as its thumbnail, loading the privacy-mode player only on play', () => {
    const { html } = prepareBody('<div data-type="embed-block"><iframe src="https://www.youtube.com/embed/UevLP1rZNVA?start=30"></iframe></div>')
    expect(html).not.toContain('<iframe')
    expect(html).toContain('<a class="pb-yt" href="https://www.youtube.com/watch?v=UevLP1rZNVA&amp;t=30s" data-yt="https://www.youtube-nocookie.com/embed/UevLP1rZNVA?start=30" target="_blank" rel="noopener noreferrer" aria-label="Play the YouTube video">')
    expect(html).toContain('<img class="pb-yt__img" src="https://i.ytimg.com/vi/UevLP1rZNVA/hqdefault.jpg" alt="" loading="lazy" decoding="async" width="480" height="360">')
    expect(html).toContain('class="pb-embed"')
  })

  it('keeps other players as sandboxed iframes', () => {
    const { html } = prepareBody('<div data-type="embed-block"><iframe src="https://vimeo.com/76979871"></iframe></div>')
    expect(html).toContain('src="https://player.vimeo.com/video/76979871"')
    expect(html).toContain('sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"')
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
    expect(html).toContain('<figure class="pb-embed pb-video" data-reveal=""><video src="/cms/a1b2c3d4e5f60718.mp4" poster="/cms/a1b2c3d4e5f60718.webp" controls="" preload="none" playsinline=""></video><figcaption class="pb-cap">The launch</figcaption></figure>')
    // no poster: its first frame stands in, so a little of the file loads
    expect(html).toContain('<figure class="pb-embed pb-video" data-reveal=""><video src="/cms/961b3c95cf5f6411.mp4" muted="" loop="" controls="" preload="metadata"')
  })
})
