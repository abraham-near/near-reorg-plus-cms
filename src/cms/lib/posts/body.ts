import { HttpError } from '@/cms/lib/http'
import { sanitizeRichHtml } from '@/cms/lib/sanitize'
import { EMBED_PROVIDERS, embedSrc, ownMediaPath } from '@/cms/lib/embeds'

// Limits checked before sanitizing: DOMPurify's cost grows with nesting depth, so a small but deeply
// nested body could tie up the server. Real posts stay far below both.
const MAX_DEPTH = 64
const MAX_ELEMENTS = 50_000
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])

/** Rejects bodies nested deeper than MAX_DEPTH or with more than MAX_ELEMENTS tags, without parsing them. */
export function assertBodyShape(html: string) {
  let depth = 0
  let elements = 0
  for (const match of html.matchAll(/<(\/?)([a-zA-Z][a-zA-Z0-9-]*)[^>]*?(\/?)>/g)) {
    const [, closing, name, selfClosing] = match
    if (closing) { depth = Math.max(0, depth - 1); continue }
    if (++elements > MAX_ELEMENTS) throw new HttpError(400, 'The post body has too many elements')
    if (selfClosing || VOID.has(name.toLowerCase())) continue
    if (++depth > MAX_DEPTH) throw new HttpError(400, `The post body is nested more than ${MAX_DEPTH} levels deep`)
  }
}

/** The post body as stored: HTML from the editor, sanitized on every save. */
export function prepareBody(html: string | undefined) {
  assertBodyShape(html ?? '')
  return sanitizeRichHtml(html ?? '')
}

/** Visible text or media, to tell an emptied body from an edited one. */
export const hasBody = (html: unknown) =>
  typeof html === 'string' && (/<(img|video|iframe)\b/i.test(html) || html.replace(/<[^>]*>|&nbsp;|\s/g, '') !== '')

const IFRAME_SRC = /<iframe\b[^>]*?\ssrc\s*=\s*["']([^"']*)["']/gi
const VIDEO_SRC = /<(?:video|source)\b[^>]*?\ssrc\s*=\s*["']([^"']*)["']/gi

/** The embeds of a body the sanitizer would drop: players not on the list, videos not of our library. */
export function blockedEmbeds(html: string): string[] {
  const blocked = new Set<string>()
  for (const [, src] of html.matchAll(IFRAME_SRC)) if (!embedSrc(src)) blocked.add(src)
  for (const [, src] of html.matchAll(VIDEO_SRC)) if (!ownMediaPath(src, 'video')) blocked.add(src)
  return [...blocked]
}

/** Writes through the API and the MCP are told what was refused, instead of finding it silently gone. */
export function assertEmbedsAllowed(html: string | undefined) {
  const blocked = blockedEmbeds(html ?? '')
  if (!blocked.length) return
  const list = blocked.slice(0, 3).map((src) => src.slice(0, 120)).join(', ') + (blocked.length > 3 ? ` and ${blocked.length - 3} more` : '')
  throw new HttpError(400, `These embeds are not allowed: ${list}. A post can embed ${EMBED_PROVIDERS} players (an iframe with their link), and videos that are MP4/WebM files of the media library (<video src="/cms/…">).`)
}

/** The library videos a (sanitized) body plays, as their /cms/… paths. */
export const bodyVideos = (html: string) => new Set([...html.matchAll(VIDEO_SRC)].flatMap(([, src]) => ownMediaPath(src, 'video') ?? []))
