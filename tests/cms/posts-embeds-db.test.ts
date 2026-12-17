import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/cms/lib/db'
import { hashPassword } from '@/cms/lib/password'
import { assertEmbedsAllowed, blockedEmbeds, bodyVideos } from '@/cms/lib/posts/body'

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), revalidatePost: vi.fn() }))
vi.mock('@/cms/lib/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/cms/lib/cache-tags', () => ({ revalidatePost: mocks.revalidatePost }))

import { POST as create } from '@/app/(cms)/api/admin/posts/route'
import { PATCH as patch } from '@/app/(cms)/api/admin/posts/[id]/route'

// A body's embeds on save: what API and MCP writes are told, and the library check of the videos a body plays.
describe('blockedEmbeds', () => {
  it('names the players and videos the sanitizer would drop', () => {
    expect(blockedEmbeds([
      '<iframe src="https://www.youtube.com/watch?v=dQw4w9WgXcQ"></iframe>',
      '<iframe src="https://docs.google.com/forms/d/e/x/viewform"></iframe>',
      '<video src="/cms/a1b2c3d4e5f60718.mp4"></video><video src="https://cdn.example/x.mp4"></video>',
    ].join(''))).toEqual(['https://docs.google.com/forms/d/e/x/viewform', 'https://cdn.example/x.mp4'])
  })
  it('explains what a post can embed', () => {
    expect(() => assertEmbedsAllowed('<iframe src="https://evil.example/x"></iframe>')).toThrow(/not allowed: https:\/\/evil\.example\/x\. A post can embed YouTube, Vimeo, Luma, Spotify or SoundCloud/)
    expect(() => assertEmbedsAllowed('<p>Text</p>')).not.toThrow()
  })
  it('lists the library videos a body plays', () => {
    expect([...bodyVideos('<video src="/cms/a.mp4"><source src="/cms/b.webm"></video><video src="https://x.example/c.mp4"></video>')]).toEqual(['/cms/a.mp4', '/cms/b.webm'])
  })
})

const prefix = `embeds-test-${randomUUID().slice(0, 8)}`
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const request = (method: string, body?: unknown, path = '/api/admin/posts') =>
  new Request(`http://localhost${path}`, { method, headers: { host: 'localhost', origin: 'http://localhost', 'content-type': 'application/json' }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) })

describe.skipIf(!process.env.TEST_DATABASE_URL)('a body\'s videos (database)', () => {
  let user: { id: string; email: string; name: string; role: 'ADMIN' }
  const mp4 = `/cms/${prefix}-a.mp4`
  const png = `/cms/${prefix}-b.mp4`
  const video = (src: string) => `<figure data-type="video"><video src="${src}"></video></figure>`

  beforeAll(async () => {
    user = await db.user.create({ data: { email: `${prefix}@near.org`, name: 'Embeds', role: 'ADMIN', passwordHash: await hashPassword('test-password-123') }, select: { id: true, email: true, name: true, role: true } }) as typeof user
    await db.media.createMany({ data: [
      { key: mp4.slice(1), url: mp4, filename: 'a.mp4', mimeType: 'video/mp4', size: 10, uploadedById: user.id },
      { key: png.slice(1), url: png, filename: 'b.mp4', mimeType: 'image/png', size: 10, uploadedById: user.id },
    ] })
  })
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSession.mockResolvedValue({ id: 'test-session', user })
  })
  afterAll(async () => {
    const posts = await db.post.findMany({ where: { slug: { startsWith: prefix } }, select: { id: true } })
    await db.revision.deleteMany({ where: { entityId: { in: posts.map((p) => p.id) } } })
    await db.auditLog.deleteMany({ where: { userId: user.id } })
    await db.post.deleteMany({ where: { slug: { startsWith: prefix } } })
    await db.media.deleteMany({ where: { url: { startsWith: `/cms/${prefix}` } } })
    await db.user.deleteMany({ where: { id: user.id } })
  })

  it('saves a video of the library, refuses one that is not there or not a video', async () => {
    const ok = await create(request('POST', { title: 'Video', slug: `${prefix}-1`, status: 'DRAFT', body: video(mp4) }), ctx(''))
    expect(ok.status).toBe(201)
    const post = await ok.json()
    expect(post.body).toContain(`<video src="${mp4}" controls="" preload="metadata">`)

    const missing = await create(request('POST', { title: 'Missing', slug: `${prefix}-2`, status: 'DRAFT', body: video(`/cms/${prefix}-nope.mp4`) }), ctx(''))
    expect(missing.status).toBe(400)
    expect((await missing.json()).error).toMatch(/not MP4 or WebM files of the media library/)
    expect((await create(request('POST', { title: 'Image', slug: `${prefix}-3`, status: 'DRAFT', body: video(png) }), ctx(''))).status).toBe(400)

    // a video already in the body is not checked again: a post whose file left the library still saves
    await db.media.deleteMany({ where: { url: mp4 } })
    const again = await patch(request('PATCH', { body: `${video(mp4)}<p>More</p>`, expectedUpdatedAt: post.updatedAt }, `/api/admin/posts/${post.id}`), ctx(post.id))
    expect(again.status).toBe(200)
  })
})
