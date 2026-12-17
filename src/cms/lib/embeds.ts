// What a CMS-written body may embed, in one place for the editor (browser), the API and the MCP:
//   - an <iframe> player from EMBED_HOSTS: YouTube (always its privacy mode), Vimeo, Luma, Spotify, SoundCloud;
//   - a <video> (and its poster) from our own media library, stored as a site-relative "/cms/<name>.<ext>" path so it
//     plays on every domain the site is served from (staging, production).
// The public site checks every stored body again with its own copy (src/lib/blog/embeds.ts): lint keeps the two from
// importing each other, and tests/embed-cases.ts keeps them in step.
import { videoEmbedUrl } from './posts/video'

/** The hosts an iframe may point to once embedSrc has rewritten it. Exact host match. */
export const EMBED_HOSTS = new Set(['www.youtube-nocookie.com', 'player.vimeo.com', 'lu.ma', 'luma.com', 'open.spotify.com', 'w.soundcloud.com'])

/** Who people can embed, for messages in the editor and the API. */
export const EMBED_PROVIDERS = 'YouTube, Vimeo, Luma, Spotify or SoundCloud'

const YT_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'])
const SPOTIFY_KINDS = new Set(['track', 'album', 'playlist', 'episode', 'show', 'artist'])
const SOUNDCLOUD_HOSTS = new Set(['soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com'])

/**
 * A link or player URL → the iframe src to store, or null when it is not embeddable.
 * YouTube becomes youtube-nocookie.com (no cookies until the visitor presses play); a Spotify or SoundCloud page link
 * becomes its player. Idempotent: its own output comes back unchanged.
 */
export function embedSrc(input: unknown): string | null {
  if (typeof input !== 'string') return null
  let url: URL
  try { url = new URL(input.trim()) } catch { return null }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null
  const video = videoEmbedUrl(url.href)
  if (video) return video
  const host = url.hostname.toLowerCase()
  const parts = url.pathname.split('/').filter(Boolean)

  // a YouTube playlist player
  if (YT_HOSTS.has(host)) {
    const list = url.searchParams.get('list')
    return parts.join('/') === 'embed/videoseries' && list && /^[\w-]+$/.test(list) ? `https://www.youtube-nocookie.com/embed/videoseries?list=${list}` : null
  }
  if (host === 'open.spotify.com') {
    // open.spotify.com/track/<id>, /intl-es/track/<id> or /embed/track/<id> → the player
    let path = parts
    if (path[0]?.startsWith('intl-')) path = path.slice(1)
    if (path[0] === 'embed') path = path.slice(1)
    const [kind, id] = path
    return path.length === 2 && SPOTIFY_KINDS.has(kind!) && /^[A-Za-z0-9]+$/.test(id!) ? `https://open.spotify.com/embed/${kind}/${id}` : null
  }
  if (SOUNDCLOUD_HOSTS.has(host)) return parts.length >= 1 && parts.length <= 3 && parts.every((p) => /^[\w-]+$/.test(p)) ? soundcloud(`https://soundcloud.com/${parts.join('/')}`) : null
  if (host === 'w.soundcloud.com') {
    if (url.pathname !== '/player/' && url.pathname !== '/player') return null
    return soundcloud(url.searchParams.get('url'))
  }
  if (host === 'lu.ma' || host === 'luma.com') return url.href
  return null
}

/** The SoundCloud player for a track, playlist or user on soundcloud.com (or its API), or null. */
function soundcloud(target: string | null): string | null {
  if (!target) return null
  let inner: URL
  try { inner = new URL(target) } catch { return null }
  const ok = inner.protocol === 'https:' && (SOUNDCLOUD_HOSTS.has(inner.hostname) || inner.hostname === 'api.soundcloud.com') && !inner.search && !inner.hash
  return ok ? `https://w.soundcloud.com/player/?url=${encodeURIComponent(inner.href)}` : null
}

export const isAllowedEmbed = (src: unknown) => embedSrc(src) !== null

const OWN_FILE = {
  video: /^\/cms\/[A-Za-z0-9_-]+\.(mp4|webm)$/,
  image: /^\/cms\/[A-Za-z0-9_-]+\.(jpe?g|png|webp|avif|gif)$/,
} as const
export type OwnMediaKind = keyof typeof OWN_FILE

/**
 * The addresses the site is served from, whose own /cms/… links are stored as paths: SITE_ORIGIN, CMS_ORIGIN and Railway's
 * domain on the server (the same variables as the site's src/lib/site.ts), the page's own address in the editor.
 */
export function ownOrigins(): string[] {
  const env: Record<string, string | undefined> = typeof process !== 'undefined' ? process.env : {}
  const values = [env.SITE_ORIGIN, env.CMS_ORIGIN, env.RAILWAY_PUBLIC_DOMAIN ? `https://${env.RAILWAY_PUBLIC_DOMAIN}` : undefined]
  if (typeof window !== 'undefined') values.push(window.location.origin)
  const origins = new Set<string>()
  for (const value of values) {
    if (!value) continue
    try { origins.add(new URL(value).origin) } catch { /* an invalid value adds nothing */ }
  }
  return [...origins]
}

/**
 * A file of our own media library as its stored path ("/cms/<name>.mp4"), or null. A full link to it on one of our own
 * addresses (`origins`: staging, production) comes back as the path; a file from anywhere else is null.
 */
export function ownMediaPath(input: unknown, kind: OwnMediaKind, origins: readonly string[] = ownOrigins()): string | null {
  if (typeof input !== 'string') return null
  const value = input.trim()
  if (OWN_FILE[kind].test(value)) return value
  let url: URL
  try { url = new URL(value) } catch { return null }
  if (url.search || url.hash || url.username || url.password || !origins.includes(url.origin)) return null
  return OWN_FILE[kind].test(url.pathname) ? url.pathname : null
}
