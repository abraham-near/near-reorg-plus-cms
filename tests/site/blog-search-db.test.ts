import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/server', () => ({ connection: async () => undefined }))

import { GET } from '@/app/(site)/api/blog/search/route'
import { db } from '@/lib/blog/db'
import { resetSearch } from '@/lib/blog/search'

// GET /api/blog/search: what it answers, and above all what it never does (TEST_DATABASE_URL for the database part).
const ask = async (q?: string) => {
  const res = await GET(new Request(`http://localhost/api/blog/search${q === undefined ? '' : `?q=${encodeURIComponent(q)}`}`))
  return { status: res.status, cache: res.headers.get('cache-control'), body: await res.json() }
}

beforeEach(() => resetSearch())
afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers() })

describe('search route', () => {
  it('answers an empty or one-letter search without reading anything', async () => {
    const read = vi.spyOn(db.post, 'findMany')
    for (const q of [undefined, '', '  ', 'a', '?!']) expect(await ask(q)).toEqual({ status: 200, cache: 'no-store', body: { hits: [] } })
    expect(read).not.toHaveBeenCalled()
  })

  it('says 503 when the database fails, logs no search, and tries again the next time', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    const read = vi.spyOn(db.post, 'findMany').mockRejectedValueOnce(new Error('down: secretword')).mockResolvedValue([])
    expect(await ask('secretword')).toMatchObject({ status: 503, cache: 'no-store' })
    expect(JSON.stringify(log.mock.calls)).not.toContain('secretword')
    expect(await ask('secretword')).toMatchObject({ status: 200, body: { hits: [] } })
    expect(read).toHaveBeenCalledTimes(2)
  })
})

describe.skipIf(!process.env.TEST_DATABASE_URL)('search (database)', () => {
  const prefix = `search-test-${randomUUID().slice(0, 8)}`
  const word = `zq${randomUUID().slice(0, 8).replace(/[^a-z]/g, 'x')}`   // in no other post
  const file = (n: string) => `/cms/${prefix}-${n}.mp4`
  const make = (name: string, data: object) =>
    db.post.create({ data: { slug: `${prefix}-${name}`, title: `Post ${name}`, status: 'PUBLISHED', publishedAt: new Date('2026-01-01'), body: '', ...data } })
  const slugs = async (q: string) => (await ask(q)).body.hits.map((h: { slug: string }) => h.slug.replace(`${prefix}-`, ''))

  beforeAll(async () => {
    const said = `<p>All about ${word} money.</p>`
    await db.media.create({ data: { url: file('there'), key: `cms/${prefix}-there.mp4`, filename: 'there.mp4', mimeType: 'video/mp4', size: 1 } })
    await make('phrase', { body: said, publishedAt: new Date('2026-01-02') })
    await make('phrase-new', { body: said, publishedAt: new Date('2026-01-05') })
    await make('apart', { body: `<p>Money here.</p><p>And ${word} there.</p>`, publishedAt: new Date('2026-01-09') })
    await make('title-and-text', { title: `The ${word} rail`, body: '<p>It moves money.</p>', publishedAt: new Date('2026-01-03') })
    await make('url-only', { body: `<p><a href="https://x.test/${word}">money</a></p>` })
    await make('video', { video: file('there'), transcript: `Hello.\n\nWe call it ${word} money.`, publishedAt: new Date('2026-01-04') })
    await make('video-gone', { video: file('gone'), transcript: `We call it ${word} money.` })
    await make('article-with-transcript', { transcript: `We call it ${word} money.` })
    await make('draft', { status: 'DRAFT', body: said })
    await make('archived', { status: 'ARCHIVED', body: said })
    await make('scheduled', { publishedAt: new Date(Date.now() + 86_400_000), body: said })
    await make('unlisted', { visibility: 'UNLISTED', body: said })
    await make('excerpt-only', { excerpt: `The ${word}dek in the excerpt.`, body: '<p>Nothing else.</p>' })
    await make('category-only', {
      body: '<p>Nothing else.</p>',
      categories: { create: { category: { create: { name: `${word}cat topic`, slug: `${prefix}-cat` } } } },
    })
  })
  afterAll(async () => {
    await db.post.deleteMany({ where: { slug: { startsWith: prefix } } })
    await db.category.deleteMany({ where: { slug: { startsWith: prefix } } })
    await db.media.deleteMany({ where: { url: { startsWith: `/cms/${prefix}` } } })
  })

  it('finds live public posts and transcripts only: phrase first, then the words apart, newest first in each', async () => {
    expect(await slugs(`${word} money`)).toEqual(['phrase-new', 'video', 'phrase', 'apart', 'title-and-text'])
  })

  it('says where it was found and gives only the passage', async () => {
    const { body } = await ask(`${word} money`)
    const video = body.hits.find((h: { slug: string }) => h.slug === `${prefix}-video`)
    expect(video).toEqual({ slug: `${prefix}-video`, in: 'transcript', parts: ['We call it ', `${word} money`, '.'] })
    expect(body.hits[0]).toEqual({ slug: `${prefix}-phrase-new`, in: 'text', parts: ['All about ', `${word} money`, '.'] })
  })

  it('reads the excerpt as the post\'s first lines, with its passage; never a category, which no card shows', async () => {
    const { body } = await ask(`${word}dek`)
    expect(body.hits).toEqual([{ slug: `${prefix}-excerpt-only`, in: 'text', parts: ['The ', `${word}dek`, ' in the excerpt.'] }])
    expect(await slugs(`${word}cat`)).toEqual([])
  })

  it('drops a post taken down within 15 s, and shows an edit, reading only what changed', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() })
    const one = await make('moving', { body: `<p>${word}moving text</p>` })
    expect(await slugs(`${word}moving`)).toEqual(['moving'])

    vi.advanceTimersByTime(1000)   // an edit is later than the post
    await db.post.update({ where: { id: one.id }, data: { body: `<p>${word}edited text</p>` } })
    const read = vi.spyOn(db.post, 'findMany')
    vi.advanceTimersByTime(15_001)
    expect(await slugs(`${word}edited`)).toEqual(['moving'])
    expect(read).toHaveBeenCalledTimes(2)   // the list, and one batch
    expect((read.mock.calls[1][0] as { where: { id: { in: string[] } } }).where.id.in).toEqual([one.id])
    expect(await slugs(`${word}moving`)).toEqual([])

    await db.post.update({ where: { id: one.id }, data: { status: 'DRAFT' } })
    vi.advanceTimersByTime(15_001)
    expect(await slugs(`${word}edited`)).toEqual([])
  })

  it('does not answer from a read that took longer than that, if a post was taken down meanwhile', async () => {
    const one = await make('slow', { body: `<p>${word}slow text</p>` })
    const real = db.post.findMany.bind(db.post)
    let held = true
    vi.useFakeTimers({ toFake: ['Date'], now: Date.now() })
    vi.spyOn(db.post, 'findMany').mockImplementation(((args: { select: { body?: boolean } }) => (async () => {
      const rows = await real(args as never)
      if (args.select.body && held) { held = false; await db.post.update({ where: { id: one.id }, data: { status: 'DRAFT' } }); vi.advanceTimersByTime(16_000) }
      return rows
    })()) as never)
    expect(await slugs(`${word}slow`)).toEqual([])
    expect(held).toBe(false)
  })

  it('shares one read between searches at the same time', async () => {
    const read = vi.spyOn(db.post, 'findMany')
    const all = await Promise.all(Array.from({ length: 10 }, () => slugs(`${word} money`)))
    expect(new Set(all.map((a) => a.join())).size).toBe(1)
    const batches = read.mock.calls.filter(([a]) => (a as { select: { body?: boolean } }).select.body).length
    expect(read.mock.calls.length - batches).toBe(1)
  })
})
