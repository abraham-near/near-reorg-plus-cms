import { bucketEnabled, presignMedia } from '@/cms/lib/bucket'

// Only reached when the file is not in public/cms (static files win), i.e. on Railway.
// Redirects to a presigned bucket URL so media bytes never go through this service.
const SAFE_SEGMENT = /^[\w.-]+$/

export async function GET(_req: Request, ctx: RouteContext<'/cms/[...path]'>) {
  const { path } = await ctx.params
  if (!bucketEnabled || !path.every((s) => SAFE_SEGMENT.test(s) && s !== '..' && s !== '.')) {
    return new Response('Not found', { status: 404 })
  }

  const url = await presignMedia(`cms/${path.join('/')}`)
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
