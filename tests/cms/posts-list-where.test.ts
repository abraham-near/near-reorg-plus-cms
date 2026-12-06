import { describe, expect, it } from 'vitest'
import { postsListOrder, postsListWhere, retiredOf, stateWhere } from '@/cms/lib/posts/list-where'
import { listSchema } from '@/cms/lib/posts/schema'

const NOW = new Date('2026-12-04T12:00:00.000Z')
const REMOVED = '2020-near-in-review-ecosystem-tour'
const MOVED = 'legends-of-near-expansion-from-4-to-6-shards'

describe('posts list filters', () => {
  it('keeps old queries working: no filters, status, scheduled=true', () => {
    const d = listSchema.parse({})
    expect(d).toMatchObject({ page: 1, limit: 20, searchIn: 'title', sort: 'updatedAt' })
    expect(postsListWhere({}, NOW).where).toEqual({ AND: [] })
    expect(postsListWhere({ status: 'ARCHIVED' }, NOW).where).toEqual({ AND: [{ status: 'ARCHIVED' }] })
    expect(postsListWhere({ scheduled: 'true' }, NOW).where).toEqual({ AND: [{ status: 'PUBLISHED', publishedAt: { gt: NOW } }] })
  })

  it('splits published into live and scheduled, and scheduled=false leaves scheduled posts out', () => {
    expect(stateWhere('live', NOW)).toEqual({ status: 'PUBLISHED', OR: [{ publishedAt: null }, { publishedAt: { lte: NOW } }] })
    expect(postsListWhere({ state: 'live' }, NOW).where).toEqual({ AND: [stateWhere('live', NOW)] })
    expect(postsListWhere({ scheduled: 'false' }, NOW).where).toEqual({ AND: [{ NOT: stateWhere('scheduled', NOW) }] })
    expect(postsListWhere({ state: 'draft' }, NOW).where).toEqual({ AND: [{ status: 'DRAFT' }] })
  })

  it('narrows by category, tag, visibility and text; the counts base leaves the state out', () => {
    const { base, where } = postsListWhere({ q: ' agents ', categoryId: 'c1', tagId: 't1', visibility: 'UNLISTED', state: 'archived' }, NOW)
    const filters = [
      { OR: [{ title: { contains: 'agents', mode: 'insensitive' } }, { slug: { contains: 'agents', mode: 'insensitive' } }] },
      { categories: { some: { categoryId: 'c1' } } }, { tags: { some: { id: 't1' } } }, { visibility: 'UNLISTED' },
    ]
    expect(base).toEqual({ AND: filters })
    expect(where).toEqual({ AND: [...filters, { status: 'ARCHIVED' }] })
    const text = postsListWhere({ q: 'x', searchIn: 'text' }, NOW).where.AND as { OR: Record<string, unknown>[] }[]
    expect(text[0].OR.map((o) => Object.keys(o)[0])).toEqual(['title', 'slug', 'excerpt', 'body'])
  })

  it('filters by the near.org removal list and names each retired post', () => {
    const only = (postsListWhere({ retired: 'true' }, NOW).where.AND as { slug: { in: string[] } }[])[0].slug.in
    expect(only).toContain(REMOVED)
    expect(only).toContain(MOVED)
    const none = (postsListWhere({ retired: 'false' }, NOW).where.AND as { slug: { notIn: string[] } }[])[0].slug.notIn
    expect(none).toEqual(only)
    expect(retiredOf(REMOVED)).toEqual({ retired: 'removed', movedTo: null })
    expect(retiredOf(MOVED)).toEqual({ retired: 'moved', movedTo: 'phase-2-of-near-sharding-launches' })
    expect(retiredOf('private-ai-you-can-verify')).toEqual({ retired: null, movedTo: null })
  })

  it('sorts by publish date with unpublished posts last, title A to Z by default', () => {
    expect(postsListOrder()).toEqual([{ updatedAt: 'desc' }, { id: 'asc' }])
    expect(postsListOrder('publishedAt')).toEqual([{ publishedAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }])
    expect(postsListOrder('publishedAt', 'asc')).toEqual([{ publishedAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }])
    expect(postsListOrder('title')).toEqual([{ title: 'asc' }, { id: 'asc' }])
  })

  it('rejects unknown values', () => {
    for (const bad of [{ state: 'published' }, { sort: 'password' }, { visibility: 'PRIVATE' }, { retired: 'yes' }, { searchIn: 'all' }]) {
      expect(listSchema.safeParse(bad).success).toBe(false)
    }
  })
})
