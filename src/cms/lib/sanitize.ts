import DOMPurify from 'isomorphic-dompurify'
import { embedSrc, ownMediaPath } from './embeds'

const HTML_ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

/** Escape text for interpolation into HTML (emails, attributes). */
export const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (c) => HTML_ESCAPES[c])

const SAFE_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:'])

/**
 * Returns the URL if it is safe to put in href/src, else null. Allows http(s), mailto, tel,
 * site-relative paths ("/x", not protocol-relative "//x") and fragments.
 */
export function safeUrl(value: unknown, opts: { allowRelative?: boolean } = { allowRelative: true }): string | null {
  if (typeof value !== 'string') return null
  const url = value.trim()
  if (!url) return null
  if (opts.allowRelative !== false && ((url.startsWith('/') && !url.startsWith('//')) || url.startsWith('#'))) return url
  try {
    return SAFE_SCHEMES.has(new URL(url).protocol) ? url : null
  } catch {
    return null
  }
}

// The embeds a body may hold (iframe players, our own videos) are defined in ./embeds, shared with the editor and the API.
export { EMBED_HOSTS, isAllowedEmbed } from './embeds'

let hooked = false
function installHooks() {
  if (hooked) return
  hooked = true
  DOMPurify.addHook('uponSanitizeElement', (node, data) => {
    if (data.tagName !== 'iframe') return
    // an iframe only as a player we allow, its src rewritten to the stored form (YouTube → youtube-nocookie.com)
    const el = node as Element
    const src = embedSrc(el.getAttribute?.('src'))
    if (src) el.setAttribute('src', src)
    else node.parentNode?.removeChild(node)
  })
  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    const el = node as Element
    for (const attr of ['href', 'src', 'xlink:href', 'action', 'formaction', 'poster']) {
      if (el.hasAttribute?.(attr) && !safeUrl(el.getAttribute(attr))) el.removeAttribute(attr)
    }
    if (el.tagName === 'A' && el.getAttribute('target') === '_blank') el.setAttribute('rel', 'noopener noreferrer')
    if (el.tagName === 'IFRAME') {
      el.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation allow-popups')
      el.setAttribute('loading', 'lazy')
      el.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
    }
    // a video (and its sources and poster) only from our own media library, as its /cms/… path
    if (el.tagName === 'VIDEO' || el.tagName === 'SOURCE') {
      const src = el.getAttribute('src')
      if (src !== null) {
        const own = ownMediaPath(src, 'video')
        if (own) el.setAttribute('src', own)
        else el.removeAttribute('src')
      }
    }
    if (el.tagName === 'VIDEO') {
      const poster = el.getAttribute('poster')
      if (poster !== null) {
        const own = ownMediaPath(poster, 'image')
        if (own) el.setAttribute('poster', own)
        else el.removeAttribute('poster')
      }
      el.setAttribute('controls', '')
      el.setAttribute('preload', 'metadata')
    }
  })
}

/** A video with nothing of ours left to play goes (its src or every source was from elsewhere). */
function dropEmptyVideos(root: ParentNode) {
  root.querySelectorAll('source:not([src])').forEach((source) => source.remove())
  root.querySelectorAll('video').forEach((video) => {
    if (video.getAttribute('src') || video.querySelector('source[src]')) return
    // its figure goes with it when the video was all it held (a caption alone would be left)
    const figure = video.parentElement?.tagName === 'FIGURE' ? video.parentElement : null
    if (figure && figure.querySelectorAll('img, iframe, video').length === 1) figure.remove()
    else video.remove()
  })
}

/**
 * Sanitizes rich HTML written in the CMS (post bodies, document pages, block rich-text fields).
 * Run on every save, server-side. Scripts, event handlers, inline styles, forms and unknown
 * iframes are removed; links and media keep only safe URLs.
 */
export function sanitizeRichHtml(html: string): string {
  installHooks()
  if (!/<video\b/i.test(html)) return DOMPurify.sanitize(html, PURIFY)
  const fragment = DOMPurify.sanitize(html, { ...PURIFY, RETURN_DOM_FRAGMENT: true })
  dropEmptyVideos(fragment)
  const box = fragment.ownerDocument.createElement('div')
  box.append(fragment)
  return box.innerHTML
}

const PURIFY = {
  ADD_TAGS: ['iframe', 'figure', 'figcaption', 'video', 'source'],
  ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'target', 'rel', 'controls', 'loop', 'muted', 'playsinline', 'poster', 'preload', 'colspan', 'rowspan', 'data-type', 'data-callout', 'data-footnote', 'data-size'],
  FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select', 'object', 'embed', 'base', 'meta', 'link'],
  // autoplay: a video in a post starts only when the reader presses play
  FORBID_ATTR: ['style', 'autoplay'],
  ALLOW_DATA_ATTR: false,
}

/**
 * Plain text only (titles, names): strips every tag and returns the text as written, not HTML-escaped
 * ("Tom & Jerry <3" stays as typed). Callers render it as text (React) or escape it (escapeHtml).
 */
/**
 * Text fields typed by people (titles, summaries, SEO fields, taxonomy names) are stored exactly as
 * written: "Using Vec<u8> in Rust" must not lose "<u8>". They are never HTML: React renders them as
 * text and emails escape them. Only control characters go; single-line fields also turn line
 * breaks into spaces.
 */
export function cleanText(value: string, { singleLine = false } = {}): string {
  const text = value.replace(singleLine ? /[\u0000-\u001F\u007F]+/g : /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]+/g, singleLine ? ' ' : '')
  return singleLine ? text.replace(/ {2,}/g, ' ') : text
}

export function stripTags(value: string): string {
  if (!value.includes('<')) return value
  const fragment = DOMPurify.sanitize(value, { ALLOWED_TAGS: [], ALLOWED_ATTR: [], RETURN_DOM_FRAGMENT: true })
  return fragment.textContent ?? ''
}
