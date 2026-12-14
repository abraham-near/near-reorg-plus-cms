// A video post's transcript (Post.transcript): plain text, paragraphs separated by a blank line,
// shown collapsed under the video on the site (src/components/v3/post/v/Transcript.tsx) and read
// by search engines and AI assistants. Post.transcriptSource keeps the subtitle file it came from.
// One parser for the editor (browser) and the tests, so it has no server-only imports.

/** Limits, in characters. A 30-minute talk is about 25 000 characters of text. */
export const TRANSCRIPT_MAX = 100_000
export const TRANSCRIPT_SOURCE_MAX = 300_000

/** Times in ms. `times`: when the file gives each word its own time (YouTube's .vtt), one per word of `text`. */
export type Cue = { start: number; end: number; text: string; times?: number[] }

const TIME = String.raw`(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})`
const TIMING = new RegExp(`^\\s*${TIME}\\s*-->\\s*${TIME}`)

function ms(h: string | undefined, m: string, s: string, frac: string): number {
  return ((Number(h ?? 0) * 60 + Number(m)) * 60 + Number(s)) * 1000 + Number(frac.padEnd(3, '0'))
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', lrm: '', rlm: '' }
const entity = (_: string, name: string) => {
  if (name[0] !== '#') return ENTITIES[name] ?? `&${name};`
  const code = name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10)
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : ''
}

/**
 * A subtitle file's bytes → its text. UTF-8 (with or without BOM) and UTF-16 (with BOM) as they are;
 * anything that is not valid UTF-8 is read as Windows-1252, what older desktop tools write.
 */
export function decodeCaptions(bytes: ArrayBuffer): string {
  const b = new Uint8Array(bytes)
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b)
  if (b[0] === 0xfe && b[1] === 0xff) return new TextDecoder('utf-16be').decode(b)
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(b)
  } catch {
    return new TextDecoder('windows-1252').decode(b)
  }
}

/** One cue's lines → one line of plain text: no markup, no sound cues, no speaker dashes. */
function cueText(lines: string[]): string {
  return lines
    .map((line) =>
      line
        .replace(/\{\\[^}]*\}/g, '') // SSA/ASS overrides such as {\an8}
        .replace(/<[^>\n]*>/g, '') // <i>, <b>, <font …>, <c.yellow>, <v Speaker>, <00:00:01.000>
        .replace(/&(amp|lt|gt|quot|apos|nbsp|lrm|rlm|#\d{1,7}|#[xX][\da-fA-F]{1,6});/g, entity)
        .replace(/[♪♫]+/g, '')
        .replace(/^\s*[-–—]\s+/, '') // a dialogue dash at the start of a line
        .trim(),
    )
    .filter((line) => line && !/^[[(][^\])]*[\])]$/.test(line)) // [Music], (applause)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const INLINE = /<((?:\d+:)?\d{1,2}:\d{2}[.,]\d{1,3})>/
const INLINE_TIME = /^(?:(\d+):)?(\d{1,2}):(\d{2})[.,](\d{1,3})$/

/**
 * The words' own times when the cue carries them (<00:00:01.120> before a word, as in YouTube's
 * auto-captions); undefined when it does not, or when they do not add up to the cue's words.
 */
function wordTimes(lines: string[], start: number, words: string): number[] | undefined {
  if (!lines.some((line) => INLINE.test(line))) return undefined
  const times: number[] = []
  for (const line of lines) {
    const parts = line.split(INLINE)
    let at = start
    parts.forEach((part, i) => {
      if (i % 2) {
        const m = INLINE_TIME.exec(part)
        if (m) at = ms(m[1], m[2], m[3], m[4])
        return
      }
      const text = cueText([part])
      if (text) times.push(...text.split(' ').map(() => at))
    })
  }
  return times.length === words.split(' ').length ? times : undefined
}

/**
 * The cues of an SRT or WebVTT file, in file order. Numbers, timings, the WEBVTT header and
 * NOTE/STYLE/REGION blocks are dropped; cues left with no words are skipped.
 */
export function parseCaptions(raw: string): Cue[] {
  // a line of spaces right under a timing line (YouTube's auto-captions) is part of the cue, not a break between cues
  const text = raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n').replace(/(-->[^\n]*)\n[ \t]+(?=\n)/g, '$1')
  const blocks = text.split(/\n[ \t]*\n/)
  const cues: Cue[] = []
  for (const block of blocks) {
    const lines = block.split('\n').filter((line) => line.trim())
    if (!lines.length) continue
    const first = lines[0].trim()
    if (/^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/.test(first)) continue
    const at = lines.findIndex((line) => TIMING.test(line))
    if (at === -1) {
      // A cue whose text held a blank line: the rest belongs to the cue before it.
      const words = cueText(lines)
      const last = cues.at(-1)
      if (last && words && !/^\d+$/.test(words)) last.text = `${last.text} ${words}`
      continue
    }
    const m = TIMING.exec(lines[at])!
    const words = cueText(lines.slice(at + 1))
    if (!words) continue
    const start = ms(m[1], m[2], m[3], m[4])
    const times = wordTimes(lines.slice(at + 1), start, words)
    cues.push({ start, end: ms(m[5], m[6], m[7], m[8]), text: words, ...(times ? { times } : {}) })
  }
  return cues
}

const PAUSE_MS = 2000
const SOFT_MAX = 600
const HARD_MAX = 1200
const SENTENCE_END = /[.!?…]["”’')\]]*$/

/**
 * How many of `next`'s first words repeat the last words already written: auto-generated captions
 * roll, each cue starting with the line before it. Two words or more count, or the whole cue.
 */
function overlap(said: string[], next: string[]): number {
  for (let k = Math.min(said.length, next.length, 40); k > 0; k--) {
    if (k < 2 && k < next.length) break
    let same = true
    for (let i = 0; i < k && same; i++) same = said[said.length - k + i] === next[i]
    if (same) return k
  }
  return 0
}

/**
 * Cues → readable paragraphs. A new paragraph starts after a pause of 2 s or more, or once a
 * paragraph passes ~600 characters at the end of a sentence (1 200 at most). Repeated cues and
 * the rolling lines of auto-generated captions are written once.
 */
export function captionsToText(cues: Cue[]): string {
  const paragraphs: string[] = []
  let current = ''
  let said: string[] = []
  let prev: Cue | null = null
  for (const cue of cues) {
    const next = cue.text.split(' ')
    const words = next.slice(overlap(said, next)).join(' ')
    if (!words) continue
    said = [...said, ...words.split(' ')].slice(-40)
    const pause = prev ? cue.start - prev.end >= PAUSE_MS : false
    const long = current.length >= HARD_MAX || (current.length >= SOFT_MAX && SENTENCE_END.test(current))
    if (current && (pause || long)) {
      paragraphs.push(current)
      current = ''
    }
    current = current ? `${current} ${words}` : words
    prev = cue
  }
  if (current) paragraphs.push(current)
  return paragraphs.join('\n\n')
}

/**
 * Every word the captions say, once, with the time it is said (ms): the word's own time when the file
 * gives it, otherwise spread over its cue by length. Rolling and repeated cues count once, as in
 * captionsToText. What the transcript's sync to the video is aligned against (align.ts).
 */
export function timedWords(cues: Cue[]): { word: string; ms: number }[] {
  const out: { word: string; ms: number }[] = []
  let said: string[] = []
  for (const cue of [...cues].sort((a, b) => a.start - b.start)) {
    const next = cue.text.split(' ')
    const from = overlap(said, next)
    if (from >= next.length) continue
    said = [...said, ...next.slice(from)].slice(-40)
    const total = cue.text.length || 1
    const span = Math.max(0, cue.end - cue.start)
    let chars = 0
    next.forEach((word, i) => {
      if (i >= from) out.push({ word, ms: cue.times?.[i] ?? Math.round(cue.start + (span * chars) / total) })
      chars += word.length + 1
    })
  }
  return out
}

export type TranscriptResult = { ok: true; text: string; cues: number } | { ok: false; error: string }

/** A subtitle file's text → the transcript to publish, or the reason it cannot be read. */
export function transcriptFromCaptions(raw: string): TranscriptResult {
  if (raw.length > TRANSCRIPT_SOURCE_MAX) return { ok: false, error: `The file is too long (over ${TRANSCRIPT_SOURCE_MAX.toLocaleString('en-US')} characters).` }
  const cues = parseCaptions(raw)
  if (!cues.length) return { ok: false, error: 'No subtitles found. Use an .srt or .vtt file.' }
  const text = captionsToText(cues)
  if (text.length > TRANSCRIPT_MAX) return { ok: false, error: `The transcript is too long (over ${TRANSCRIPT_MAX.toLocaleString('en-US')} characters).` }
  return { ok: true, text, cues: cues.length }
}
