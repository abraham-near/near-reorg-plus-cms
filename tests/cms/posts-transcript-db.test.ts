import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/cms/lib/db'
import { hashPassword } from '@/cms/lib/password'
import { createPostSchema, updatePostSchema } from '@/cms/lib/posts/schema'
import { TRANSCRIPT_MAX, TRANSCRIPT_SOURCE_MAX } from '@/cms/lib/posts/transcript'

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
})
