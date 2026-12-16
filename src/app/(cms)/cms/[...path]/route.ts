import { bucketEnabled, presignMedia } from '@/cms/lib/bucket'
import { ensureVariant, parseVariant } from '@/cms/lib/media-variants'

// Only reached when the file is not in public/cms (static files win), i.e. on Railway.
// Redirects to a presigned bucket URL so media bytes never go through this service.
// A photo's smaller copy (/cms/<hash>.w640.webp, the site's srcset: lib/media-variants.ts) is made here on its first request. Without a
// bucket (local), where only the photo itself is in public/cms, it redirects to the photo.
const SAFE_SEGMENT = /^[\w.-]+$/

export async function GET(_req: Request, ctx: RouteContext<'/cms/[...path]'>) {
  const { path } = await ctx.params
  if (!path.every((s) => SAFE_SEGMENT.test(s) && s !== '..' && s !== '.')) return new Response('Not found', { status: 404 })
  const key = `cms/${path.join('/')}`
  const variant = parseVariant(key)
  if (!bucketEnabled) {
    return variant ? new Response(null, { status: 302, headers: { Location: `/${variant.source}` } }) : new Response('Not found', { status: 404 })
  }
  if (variant) {
    try {
      if (!(await ensureVariant(key, variant.source, variant.width))) return new Response('Not found', { status: 404 })
    } catch (error) {
      // the photo is there but its copy could not be made: the photo itself, so the page still shows it
      console.error('[cms] media variant failed', key, error)
      return new Response(null, { status: 302, headers: { Location: await presignMedia(variant.source), 'Cache-Control': 'no-store' } })
    }
  }

  const url = await presignMedia(key)
  return new Response(null, {
    status: 302,
    headers: {
      Location: url,
      // A day: a URL is signed at its 6-day window's start and valid 7 days (lib/bucket.ts), so a redirect cached at the window's very end
      // still points at a live URL. Was an hour: a page view re-asked for every picture's redirect after it.
      'Cache-Control': 'public, max-age=86400',
    },
  })
}
