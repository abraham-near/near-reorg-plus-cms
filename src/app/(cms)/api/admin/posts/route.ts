import type { Prisma } from '@/generated/prisma/client'
import { db } from '@/cms/lib/db'
import { requireActor } from '@/cms/lib/auth'
import { HttpError, json, parseJson, route } from '@/cms/lib/http'
import { createPostSchema, listSchema } from '@/cms/lib/posts/schema'
import { postListSelect } from '@/cms/lib/posts/select'
import { createPost } from '@/cms/lib/posts/service'
import { postsListOrder, postsListWhere, stateWhere, toArchiveWhere } from '@/cms/lib/posts/list-where'

/** how many posts each state holds under the other filters (the admin list's tab counts), and how many retired posts are not archived yet */
async function countsOf(base: Prisma.PostWhereInput, now: Date) {
  const n = (w: Prisma.PostWhereInput) => db.post.count({ where: { AND: [base, w] } })
  const [all, draft, scheduled, live, archived, retiredToArchive] = await Promise.all([
    n({}), n(stateWhere('draft', now)), n(stateWhere('scheduled', now)), n(stateWhere('live', now)), n(stateWhere('archived', now)), n(toArchiveWhere),
  ])
  return { all, draft, scheduled, live, archived, retiredToArchive }
}

export const GET = route(async (req) => {
  await requireActor(req, 'content:read')
  const parsed = listSchema.safeParse(Object.fromEntries(new URL(req.url).searchParams))
  if (!parsed.success) throw new HttpError(400, 'Invalid filters')
  const { page, limit, sort, order, counts, ...filters } = parsed.data
  const now = new Date()
  const { base, where } = postsListWhere(filters, now)
  const [posts, total, summary] = await Promise.all([
    db.post.findMany({ where, select: postListSelect, orderBy: postsListOrder(sort, order), take: limit, skip: (page - 1) * limit }),
    db.post.count({ where }),
    counts === 'true' ? countsOf(base, now) : undefined,
  ])
  return json({ posts, total, page, limit, ...(summary ? { counts: summary } : {}) })
}, { token: true })

export const POST = route(async (req) => {
  const { user } = await requireActor(req, 'post:write')
  const input = await parseJson(req, createPostSchema, 2_000_000)
  return json(await createPost(input, user, req), 201)
}, { token: true })
