import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/cms/lib/db'
import { hashPassword } from '@/cms/lib/password'
import { createPostSchema, updatePostSchema } from '@/cms/lib/posts/schema'
import { TRANSCRIPT_MAX, TRANSCRIPT_SOURCE_MAX } from '@/cms/lib/posts/transcript'
import { SYNC_SRT, SYNC_STORED, SYNC_TEXT } from '../transcript-sync-outputs'

const mocks = vi.hoisted(() => ({ getSession: vi.fn(), revalidatePost: vi.fn() }))
vi.mock('@/cms/lib/session', () => ({ getSession: mocks.getSession }))
vi.mock('@/cms/lib/cache-tags', () => ({ revalidatePost: mocks.revalidatePost }))

import { GET as list, POST as create } from '@/app/(cms)/api/admin/posts/route'
import { PATCH as patch } from '@/app/(cms)/api/admin/posts/[id]/route'
import { POST as restore } from '@/app/(cms)/api/admin/posts/[id]/revisions/route'

// A video post's transcript: the API's validation, revisions, audit and list (TEST_DATABASE_URL for the database part).
const SRT = '1\n00:00:01,000 --> 00:00:02,000\nWelcome to NEAR.\n'

describe('transcript fields (validation)', () => {
  it('keeps the paragraphs, trims, and turns blank into null', () => {
    expect(createPostSchema.parse({ title: 'T', slug: 't', transcript: '  One.\r\n\r\nTwo.  ' }).transcript).toBe('One.\n\nTwo.')
    expect(createPostSchema.parse({ title: 'T', slug: 't', transcript: '   ' }).transcript).toBeNull()
    expect(createPostSchema.parse({ title: 'T', slug: 't', transcript: null, transcriptSource: '' })).toMatchObject({ transcript: null, transcriptSource: null })
  })

  it('stores text as typed: markup is not HTML here, control characters go', () => {
    expect(updatePostSchema.parse({ transcript: 'Vec<u8> & <b>bold</b>\u0007' }).transcript).toBe('Vec<u8> & <b>bold</b>')
    expect(updatePostSchema.parse({ transcriptSource: SRT }).transcriptSource).toBe(SRT)
  })

  it('refuses text over the limits', () => {
    expect(updatePostSchema.safeParse({ transcript: 'x'.repeat(TRANSCRIPT_MAX + 1) }).success).toBe(false)
    expect(updatePostSchema.safeParse({ transcriptSource: 'x'.repeat(TRANSCRIPT_SOURCE_MAX + 1) }).success).toBe(false)
    expect(updatePostSchema.safeParse({ transcript: 'x'.repeat(TRANSCRIPT_MAX) }).success).toBe(true)
  })
})

const prefix = `transcript-test-${randomUUID().slice(0, 8)}`
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })
const request = (method: string, body?: unknown, path = '/api/admin/posts') =>
  new Request(`http://localhost${path}`, { method, headers: { host: 'localhost', origin: 'http://localhost', 'content-type': 'application/json' }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) })

describe.skipIf(!process.env.TEST_DATABASE_URL)('transcripts (database)', () => {
  let user: { id: string; email: string; name: string; role: 'ADMIN' }
  let n = 0
  const slug = () => `${prefix}-${++n}`

  beforeAll(async () => {
    user = await db.user.create({ data: { email: `${prefix}@near.org`, name: 'Transcript', role: 'ADMIN', passwordHash: await hashPassword('test-password-123') }, select: { id: true, email: true, name: true, role: true } }) as typeof user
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

  it('saves, edits and clears the transcript and its source file', async () => {
    const created = await create(request('POST', { title: 'Talk', slug: slug(), transcript: 'Welcome to NEAR.', transcriptSource: SRT }), ctx(''))
    expect(created.status).toBe(201)
    const post = await created.json()
    expect(post).toMatchObject({ transcript: 'Welcome to NEAR.', transcriptSource: SRT })
    const edited = await (await patch(request('PATCH', { transcript: 'Welcome to NEAR, everyone.', expectedUpdatedAt: post.updatedAt }), ctx(post.id))).json()
    expect(edited).toMatchObject({ transcript: 'Welcome to NEAR, everyone.', transcriptSource: SRT })
    const cleared = await (await patch(request('PATCH', { transcript: '', transcriptSource: null, expectedUpdatedAt: edited.updatedAt }), ctx(post.id))).json()
    expect(cleared).toMatchObject({ transcript: null, transcriptSource: null })
  })

  it('restoring a revision brings the transcript back; an older revision without it keeps the current one', async () => {
    const post = await (await create(request('POST', { title: 'Talk', slug: slug(), transcript: 'First.', transcriptSource: SRT }), ctx(''))).json()
    const second = await (await patch(request('PATCH', { transcript: 'Second.', transcriptSource: null, expectedUpdatedAt: post.updatedAt }), ctx(post.id))).json()
    const first = await db.revision.findFirstOrThrow({ where: { entityId: post.id }, orderBy: { createdAt: 'asc' } })
    const back = await restore(request('POST', { revisionId: first.id, expectedUpdatedAt: second.updatedAt }), ctx(post.id))
    expect(back.status).toBe(200)
    const restored = await back.json()
    expect(restored).toMatchObject({ transcript: 'First.', transcriptSource: SRT })
    const old = await db.revision.create({ data: { entityType: 'POST', entityId: post.id, snapshot: { title: 'Old title', body: '<p>Old</p>' }, authorId: user.id } })
    const kept = await restore(request('POST', { revisionId: old.id, expectedUpdatedAt: restored.updatedAt }), ctx(post.id))
    expect(await kept.json()).toMatchObject({ title: 'Old title', transcript: 'First.' })
  })

  it('the audit log records the transcript change but not the whole subtitle file', async () => {
    const post = await (await create(request('POST', { title: 'Talk', slug: slug() }), ctx(''))).json()
    await patch(request('PATCH', { transcript: 'Hello.', transcriptSource: SRT, expectedUpdatedAt: post.updatedAt }), ctx(post.id))
    const entry = await db.auditLog.findFirstOrThrow({ where: { entityId: post.id, action: 'UPDATE' }, orderBy: { createdAt: 'desc' } })
    const diff = entry.diff as Record<string, unknown>
    expect(diff.transcript).toEqual({ from: null, to: 'Hello.' })
    expect(diff).not.toHaveProperty('transcriptSource')
  })

  it('the posts list leaves the transcripts out; the post itself has them', async () => {
    const post = await (await create(request('POST', { title: 'Talk', slug: slug(), transcript: 'In the list?', transcriptSource: SRT }), ctx(''))).json()
    const r = await list(request('GET', undefined, `/api/admin/posts?q=${post.slug}&limit=5`), ctx(''))
    expect(r.status).toBe(200)
    const rows = (await r.json()).posts as Record<string, unknown>[]
    const row = rows.find((p) => p.id === post.id)
    expect(row).toBeDefined()
    expect(row).not.toHaveProperty('transcript')
    expect(row).not.toHaveProperty('transcriptSource')
  })

  describe('the sync to the video (transcriptSync)', () => {
    const file = `/cms/${prefix}-talk.mp4`
    const stored = async (id: string) => (await db.post.findUniqueOrThrow({ where: { id }, select: { transcriptSync: true } })).transcriptSync
    beforeAll(async () => {
      await db.media.create({ data: { key: file.slice(1), url: file, filename: 'talk.mp4', mimeType: 'video/mp4', size: 10, duration: 30 } })
    })
    const synced = async () => {
      const post = await (await create(request('POST', { title: 'Talk', slug: slug(), video: file, transcript: SYNC_TEXT, transcriptSource: SYNC_SRT }), ctx(''))).json()
      return post as { id: string; updatedAt: string }
    }

    it('is worked out on save from the transcript and its subtitle file, and stays out of the API and the audit', async () => {
      const post = await synced()
      expect(await stored(post.id)).toEqual(SYNC_STORED)
      expect(post).not.toHaveProperty('transcriptSync')
      const edited = await (await patch(request('PATCH', { title: 'Talk 2', expectedUpdatedAt: post.updatedAt }), ctx(post.id))).json()
      const entry = await db.auditLog.findFirstOrThrow({ where: { entityId: post.id, action: 'UPDATE' }, orderBy: { createdAt: 'desc' } })
      expect(entry.diff).not.toHaveProperty('transcriptSync')
      expect(edited.title).toBe('Talk 2')
    })

    it('is left alone when nothing it depends on changed (autosave sends the transcript every time)', async () => {
      const post = await synced()
      await db.post.update({ where: { id: post.id }, data: { transcriptSync: { marker: true } } })
      const fresh = await db.post.findUniqueOrThrow({ where: { id: post.id }, select: { updatedAt: true } })
      await patch(request('PATCH', { transcript: SYNC_TEXT, excerpt: 'x', expectedUpdatedAt: fresh.updatedAt.toISOString() }), ctx(post.id))
      expect(await stored(post.id)).toEqual({ marker: true })
    })

    it('follows an edited transcript, and is cleared without a subtitle file or with a link instead of a file', async () => {
      const post = await synced()
      const edited = await (await patch(request('PATCH', { transcript: SYNC_TEXT.replace('currency', 'money'), expectedUpdatedAt: post.updatedAt }), ctx(post.id))).json()
      const sync = await stored(post.id) as { h: string; level: string }
      expect(sync.level).toBe('sentence')
      expect(sync.h).not.toBe(SYNC_STORED.h)
      const noSource = await (await patch(request('PATCH', { transcriptSource: null, expectedUpdatedAt: edited.updatedAt }), ctx(post.id))).json()
      expect(await stored(post.id)).toBeNull()
      await patch(request('PATCH', { transcriptSource: SYNC_SRT, video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', expectedUpdatedAt: noSource.updatedAt }), ctx(post.id))
      expect(await stored(post.id)).toBeNull()
    })

    it('a link swapped for the upload of the same talk syncs, and keeps syncing on later saves', async () => {
      const post = await (await create(request('POST', { title: 'Talk', slug: slug(), video: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', transcript: SYNC_TEXT, transcriptSource: SYNC_SRT }), ctx(''))).json()
      expect(await stored(post.id)).toBeNull()
      const upgraded = await (await patch(request('PATCH', { video: file, expectedUpdatedAt: post.updatedAt }), ctx(post.id))).json()
      expect(await stored(post.id)).toEqual(SYNC_STORED)
      await patch(request('PATCH', { title: 'Talk again', transcript: SYNC_TEXT, expectedUpdatedAt: upgraded.updatedAt }), ctx(post.id))
      expect(await stored(post.id)).toEqual(SYNC_STORED)
    })

    it('restoring a revision works it out again from what comes back', async () => {
      const post = await synced()
      await patch(request('PATCH', { transcript: 'Something else entirely, nothing like the video.', expectedUpdatedAt: post.updatedAt }), ctx(post.id))
      expect(await stored(post.id)).toBeNull()
      const first = await db.revision.findFirstOrThrow({ where: { entityId: post.id }, orderBy: { createdAt: 'asc' } })
      const now = await db.post.findUniqueOrThrow({ where: { id: post.id }, select: { updatedAt: true } })
      const back = await restore(request('POST', { revisionId: first.id, expectedUpdatedAt: now.updatedAt.toISOString() }), ctx(post.id))
      expect(back.status).toBe(200)
      expect(await stored(post.id)).toEqual(SYNC_STORED)
    })
  })
})
