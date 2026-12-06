// GET /api/admin/posts's filters, sort and counts as Prisma inputs (the API and the MCP's list_posts; the admin list keeps its own page query).
// Pure: no database here, so the rules are tested on their own (tests/cms/posts-list-where.test.ts).
//
//   state      draft | scheduled | live | archived: the admin list's tabs. live = PUBLISHED and its date has come (or none); scheduled = PUBLISHED
//              with a future date. `status` (DRAFT / PUBLISHED / ARCHIVED) and `scheduled` (true: only scheduled; false: none) still work and
//              narrow together with it.
//   searchIn   title (title and slug, the default) | text (also the excerpt and the body's HTML)
//   retired    true: only posts on the near.org rebuild's removal list (removed.ts), archived or not; false: none of them
//   sort       updatedAt (default) | publishedAt (unpublished last) | createdAt | title; order asc | desc (title defaults to asc, the rest to desc)
import type { Prisma } from '@/generated/prisma/client'
import { MOVED_POSTS, REMOVED_POSTS } from './removed'

export const POST_STATES = ['draft', 'scheduled', 'live', 'archived'] as const
export type PostState = (typeof POST_STATES)[number]
export const LIST_SORTS = ['updatedAt', 'publishedAt', 'createdAt', 'title'] as const
export type ListSort = (typeof LIST_SORTS)[number]

export type ListFilters = {
  q?: string
  searchIn?: 'title' | 'text'
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  state?: PostState
  scheduled?: 'true' | 'false'
  categoryId?: string
  tagId?: string
  visibility?: 'PUBLIC' | 'UNLISTED'
  retired?: 'true' | 'false'
}

const RETIRED_SLUGS = [...REMOVED_POSTS, ...Object.keys(MOVED_POSTS)]

/** whether a slug is on the near.org rebuild's removal list: removed (410) or moved (301 to `to`) */
export function retiredOf(slug: string): { retired: 'removed' | 'moved' | null; movedTo: string | null } {
  if (REMOVED_POSTS.has(slug)) return { retired: 'removed', movedTo: null }
  if (Object.hasOwn(MOVED_POSTS, slug)) return { retired: 'moved', movedTo: MOVED_POSTS[slug] ?? null }
  return { retired: null, movedTo: null }
}

export function stateWhere(state: PostState, now: Date): Prisma.PostWhereInput {
  switch (state) {
    case 'draft': return { status: 'DRAFT' }
    case 'archived': return { status: 'ARCHIVED' }
    case 'scheduled': return { status: 'PUBLISHED', publishedAt: { gt: now } }
    case 'live': return { status: 'PUBLISHED', OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] }
  }
}

/** `base`: every filter but the status ones (what the counts are taken over); `where`: base and the status filters */
export function postsListWhere(f: ListFilters, now: Date): { base: Prisma.PostWhereInput; where: Prisma.PostWhereInput } {
  const q = f.q?.trim()
  const fields = f.searchIn === 'text' ? (['title', 'slug', 'excerpt', 'body'] as const) : (['title', 'slug'] as const)
  const base: Prisma.PostWhereInput[] = []
  if (q) base.push({ OR: fields.map((k) => ({ [k]: { contains: q, mode: 'insensitive' } })) })
  if (f.categoryId) base.push({ categories: { some: { categoryId: f.categoryId } } })
  if (f.tagId) base.push({ tags: { some: { id: f.tagId } } })
  if (f.visibility) base.push({ visibility: f.visibility })
  if (f.retired === 'true') base.push({ slug: { in: RETIRED_SLUGS } })
  if (f.retired === 'false') base.push({ slug: { notIn: RETIRED_SLUGS } })

  const status: Prisma.PostWhereInput[] = []
  if (f.status) status.push({ status: f.status })
  if (f.state) status.push(stateWhere(f.state, now))
  if (f.scheduled === 'true') status.push(stateWhere('scheduled', now))
  if (f.scheduled === 'false') status.push({ NOT: stateWhere('scheduled', now) })

  return { base: { AND: base }, where: { AND: [...base, ...status] } }
}

export function postsListOrder(sort: ListSort = 'updatedAt', order?: 'asc' | 'desc'): Prisma.PostOrderByWithRelationInput[] {
  const dir = order ?? (sort === 'title' ? 'asc' : 'desc')
  return [sort === 'publishedAt' ? { publishedAt: { sort: dir, nulls: 'last' } } : { [sort]: dir }, { id: 'asc' }]
}

/** where the "still to archive" count looks: retired slugs not archived yet */
export const toArchiveWhere: Prisma.PostWhereInput = { slug: { in: RETIRED_SLUGS }, status: { not: 'ARCHIVED' } }
