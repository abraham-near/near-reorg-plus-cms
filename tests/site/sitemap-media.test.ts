import { afterEach, describe, expect, it, vi } from 'vitest'
// Next's own matcher for headers() sources (next.config.ts); its compiled copy ships without types
// @ts-expect-error no declaration file
import { pathToRegexp as toRegexp } from 'next/dist/compiled/path-to-regexp'
import nextConfig from '../../next.config'
import { mediaEntry } from '@/lib/blog/sitemap-media'

// What search engines get for a post's pictures and videos: the sitemap's image and video entries, and the noindex header on /cms.
const at = (path: string) => new URL(path, 'https://near.org').href

describe('mediaEntry', () => {
  it('lists the pictures as absolute addresses, escaped for XML', () => {
    expect(mediaEntry({ slug: 'a', images: ['/cms/a1b2c3d4e5f60718.webp', 'https://img.example/x.jpg?w=1&h=2'], video: null }, at))
      .toEqual({ images: ['https://near.org/cms/a1b2c3d4e5f60718.webp', 'https://img.example/x.jpg?w=1&amp;h=2'] })
  })
  it('gives a video post its video: the file or the player, its thumbnail, length and date', () => {
    const file = mediaEntry({ slug: 'v', images: [], video: { title: 'R&D <live>', description: 'Talk', thumbnail: '/cms/c.webp', content: '/cms/v.mp4', duration: 92, publishedAt: '2026-12-01T00:00:00.000Z' } }, at)
    expect(file).toEqual({ videos: [{ title: 'R&amp;D &lt;live&gt;', description: 'Talk', thumbnail_loc: 'https://near.org/cms/c.webp', content_loc: 'https://near.org/cms/v.mp4', duration: 92, publication_date: '2026-12-01T00:00:00.000Z' }] })
    const player = mediaEntry({ slug: 'y', images: [], video: { title: 'T', description: 'D', thumbnail: null, player: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=9', publishedAt: '2026-12-01T00:00:00.000Z' } }, at)
    expect(player.videos?.[0]).toMatchObject({ player_loc: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=9', thumbnail_loc: expect.stringMatching(/^https:\/\/near\.org\//) })
    expect(player.videos?.[0]).not.toHaveProperty('content_loc')
  })
  it('adds nothing for a post it knows nothing of', () => expect(mediaEntry(undefined, at)).toEqual({}))
})

describe('the noindex header on /cms at launch', () => {
  afterEach(() => vi.unstubAllEnvs())
  const noindexed = async (path: string) => {
    const rules = await nextConfig.headers!()
    return rules.some((r) => r.headers.some((h) => h.key === 'X-Robots-Tag') && (toRegexp(r.source) as RegExp).test(path))
  }
  it('lets the pictures and videos be indexed, and keeps it on anything else there', async () => {
    vi.stubEnv('SITE_INDEXABLE', 'true')
    for (const path of ['/cms/a1b2c3d4e5f60718.webp', '/cms/a1b2c3d4e5f60718.w640.webp', '/cms/photo.JPG'.toLowerCase(), '/cms/clip.mp4', '/cms/clip.webm']) expect(await noindexed(path), path).toBe(false)
    for (const path of ['/cms/e3ef4da798012d26.pdf', '/cms/notes.txt', '/admin/posts', '/api/contact']) expect(await noindexed(path), path).toBe(true)
  })
  it('keeps everything out before launch', async () => {
    vi.stubEnv('SITE_INDEXABLE', '')
    expect(await noindexed('/cms/clip.mp4')).toBe(true)
  })
})
