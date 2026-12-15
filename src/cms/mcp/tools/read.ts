import { z } from 'zod'
import { retiredOf } from '../../lib/posts/list-where'
import { isLive, ok, postUrls, type Ctx, type Def } from './shared'

export type RawPost = {
  id: string; slug: string; title: string; status: string; visibility: string; body: string
  publishedAt: string | null; updatedAt: string
  excerpt?: string | null; featuredImage?: string | null; imageWide?: string | null; imageSquare?: string | null; imageTall?: string | null; metaTitle?: string | null
  metaDescription?: string | null; metaImage?: string | null
  categories?: { category: { id: string; name: string; slug: string } }[]; tags?: { id: string; name: string; slug: string }[]
  author?: { name: string | null } | null
  takeaways?: string[]; layout?: string | null; coverTone?: string | null; video?: string | null; transcript?: string | null
}

export function shapePost(origin: string, p: RawPost, withBody = false) {
  return {
    id: p.id, slug: p.slug, title: p.title, status: p.status, visibility: p.visibility,
    publishedAt: p.publishedAt, updatedAt: p.updatedAt, live: isLive(p),
    state: p.status === 'PUBLISHED' ? (isLive(p) ? 'live' : 'scheduled') : p.status?.toLowerCase() ?? null,
    ...retiredOf(p.slug),   // on the near.org rebuild's removal list: 'removed' (410) or 'moved' (301 to movedTo); null otherwise
    excerpt: p.excerpt ?? null, featuredImage: p.featuredImage ?? null,
    imageWide: p.imageWide ?? null, imageSquare: p.imageSquare ?? null, imageTall: p.imageTall ?? null,
    metaTitle: p.metaTitle ?? null, metaDescription: p.metaDescription ?? null, metaImage: p.metaImage ?? null,
    categories: p.categories?.map((c) => c.category), tags: p.tags, author: p.author?.name ?? null,
    takeaways: p.takeaways ?? [], layout: p.layout ?? null, coverTone: p.coverTone ?? null, video: p.video ?? null,
    // the transcript can be long: only get_post (with the body) carries it
    ...(withBody ? { bodyHtml: p.body ?? '', transcript: p.transcript ?? null } : {}),
    ...postUrls(origin, p.id),
  }
}

const RO = { readOnlyHint: true }
const page = z.number().int().min(1).max(100000).optional()

export const readTools: Def[] = [
  {
    name: 'whoami', title: 'Who am I', annotations: RO, requires: ['admin:access'], shape: {},
    description: 'Show which CMS user and API token this server uses, with its capabilities.',
    run: async (_a: never, { api }: Ctx) => ok(await api.request('GET', '/api/admin/whoami'), false),
  },
  {
    name: 'list_posts', title: 'List posts', annotations: RO, requires: ['content:read'],
    description: 'List blog posts (newest edited first unless sort says otherwise). Filter by state (draft, scheduled, live, archived), text, category, tag, visibility and the near.org removal list; counts: true adds how many posts each state holds under the same filters. Each post says its state and whether it is retired (removed or moved).',
    shape: {
      q: z.string().max(200).optional().describe('Text to find. In the title and URL slug, or with searchIn "text" also in the excerpt and body'),
      searchIn: z.enum(['title', 'text']).optional().describe('title (default): title and slug; text: also the excerpt and the body'),
      state: z.enum(['draft', 'scheduled', 'live', 'archived']).optional().describe('live: published and public now; scheduled: published with a future date'),
      status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional().describe('The stored status (PUBLISHED covers live and scheduled). Prefer state'),
      scheduled: z.boolean().optional().describe('true: only scheduled posts; false: leave scheduled posts out'),
      categoryId: z.string().max(100).optional().describe('A category id from list_categories'),
      tagId: z.string().max(100).optional().describe('A tag id from list_tags'),
      visibility: z.enum(['PUBLIC', 'UNLISTED']).optional().describe('UNLISTED posts are reached by their link only'),
      retired: z.boolean().optional().describe('true: only posts on the near.org rebuild removal list (archived or not); false: none of them'),
      sort: z.enum(['updatedAt', 'publishedAt', 'createdAt', 'title']).optional().describe('updatedAt (default), publishedAt (unpublished last), createdAt or title'),
      order: z.enum(['asc', 'desc']).optional().describe('Default: asc for title, desc for the rest'),
      counts: z.boolean().optional().describe('Add counts: all, draft, scheduled, live, archived and retiredToArchive (retired posts not archived yet), under the other filters'),
      page, limit: z.number().int().min(1).max(50).optional(),
    },
    run: async (a: {
      q?: string; searchIn?: string; state?: string; status?: string; scheduled?: boolean; categoryId?: string; tagId?: string; visibility?: string
      retired?: boolean; sort?: string; order?: string; counts?: boolean; page?: number; limit?: number
    }, { api }: Ctx) => {
      const flag = (v?: boolean) => (v === undefined ? undefined : String(v))
      const r = await api.request<{ posts: RawPost[]; total: number; page: number; limit: number; counts?: Record<string, number> }>('GET', '/api/admin/posts', {
        query: {
          q: a.q, searchIn: a.searchIn, state: a.state, status: a.status, scheduled: flag(a.scheduled), categoryId: a.categoryId, tagId: a.tagId,
          visibility: a.visibility, retired: flag(a.retired), sort: a.sort, order: a.order, counts: a.counts ? 'true' : undefined, page: a.page, limit: a.limit ?? 20,
        },
      })
      return ok({ total: r.total, page: r.page, limit: r.limit, ...(r.counts ? { counts: r.counts } : {}), posts: r.posts.map((p) => shapePost(api.origin, p)) })
    },
  },
  {
    name: 'get_post', title: 'Get post', annotations: RO, requires: ['content:read'],
    description: 'Get one post: its metadata and body HTML.',
    shape: { id: z.string().min(1).max(100) },
    run: async (a: { id: string }, { api }: Ctx) =>
      ok(shapePost(api.origin, await api.request<RawPost>('GET', `/api/admin/posts/${encodeURIComponent(a.id)}`), true)),
  },
  {
    name: 'list_categories', title: 'List categories', annotations: RO, requires: ['content:read'], shape: {},
    description: 'List all blog categories.',
    run: async (_a: never, { api }: Ctx) => ok(await api.request('GET', '/api/admin/categories')),
  },
  {
    name: 'list_tags', title: 'List tags', annotations: RO, requires: ['content:read'], shape: {},
    description: 'List all blog tags.',
    run: async (_a: never, { api }: Ctx) => ok(await api.request('GET', '/api/admin/tags')),
  },
  {
    name: 'list_media', title: 'List media', annotations: RO, requires: ['content:read'],
    description: 'List uploaded images in the media library, or with type "video" the uploaded videos (for a video post\'s video).',
    shape: { q: z.string().max(200).optional(), page, type: z.enum(['image', 'video']).optional().describe('Default "image"') },
    run: async (a: { q?: string; page?: number; type?: 'image' | 'video' }, { api }: Ctx) =>
      ok(await api.request('GET', '/api/admin/media', { query: { q: a.q, page: a.page, type: a.type ?? 'image' } })),
  },
]
