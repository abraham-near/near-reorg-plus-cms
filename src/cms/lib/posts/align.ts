// A video post's transcript synced to its video (Post.transcriptSync): which sentence is said when, so the
// site can mark the sentence being said and let people click one to jump there (src/components/v3/post/v/Transcript.tsx).
// The editor writes the transcript freely; on every save the CMS lines the edited words up with the words
// of the subtitle file it came from (Post.transcriptSource) and keeps a start time per sentence.
// Small edits (a name's spelling, a filler word) keep sentence sync; a paragraph rewritten keeps only its
// own start; a text that no longer follows the captions has no sync at all. Derived, never edited by hand.
// No server-only imports: the editor runs it too, to show how well the text is synced while it is typed.
import { parseCaptions, timedWords } from './transcript'

export const SYNC_VERSION = 1

/** [paragraph index, character offset in that paragraph, start in ms] */
export type SyncSegment = [number, number, number]
/**
 * v: format version; h: hash of the text it was aligned to (the site shows sync only for that exact
 * text); level: "sentence" or "paragraph"; c: share of the transcript's words found in the captions (0–100).
 */
export type TranscriptSync = { v: typeof SYNC_VERSION; h: string; level: 'sentence' | 'paragraph'; c: number; s: SyncSegment[] }

export type AlignResult = { sync: TranscriptSync | null; coverage: number }

// ── the text as the site shows it (duplicated in src/lib/blog/transcript.ts; tests/transcript-sync-outputs.ts keeps both in step)

/** the stored text → its paragraphs, each on one line */
export const syncParagraphs = (text: string | null | undefined): string[] =>
  (text ?? '').split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean)

/** FNV-1a (32-bit) of the paragraphs as the site renders them, as 8 hex digits */
export function transcriptHash(paragraphs: string[]): string {
  const text = paragraphs.join('\n\n')
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(16).padStart(8, '0')
}

// ── words

/** one written word → the forms compared: case, accents' composition and punctuation do not count; hyphens and apostrophes split */
export function normWords(word: string): string[] {
  return word
    .normalize('NFKC')
    .toLowerCase()
    .split(/[-‐‑–—'’‘/_]+/)
    .map((part) => part.replace(/[^\p{L}\p{N}]+/gu, ''))
    .filter(Boolean)
}

/** `start`: the word opens a sentence in the subtitles (the word before ends in . ! ? or …) */
type Spoken = { n: string; ms: number; start: boolean }
type Written = { n: string; p: number; off: number }

function spokenWords(source: string): Spoken[] {
  const out: Spoken[] = []
  let start = true
  for (const { word, ms } of timedWords(parseCaptions(source))) {
    normWords(word).forEach((n, i) => out.push({ n, ms, start: start && i === 0 }))
    start = SENTENCE_END.test(word)
  }
  return out
}

function writtenWords(paragraphs: string[]): Written[] {
  const out: Written[] = []
  paragraphs.forEach((text, p) => {
    for (const m of text.matchAll(/\S+/g)) for (const n of normWords(m[0])) out.push({ n, p, off: m.index })
  })
  return out
}

// ── matching: which written word is which spoken word

const DP_CELLS = 250_000

/** longest common subsequence of a[aLo..aHi) and b[bLo..bHi) by dynamic programming (small ranges only) */
function lcsSmall(a: string[], aLo: number, aHi: number, b: string[], bLo: number, bHi: number, out: Int32Array) {
  const n = aHi - aLo, m = bHi - bLo
  const w = m + 1
  const t = new Uint16Array((n + 1) * w)
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      t[i * w + j] = a[aLo + i] === b[bLo + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1])
    }
  }
  let i = 0, j = 0
  while (i < n && j < m) {
    if (a[aLo + i] === b[bLo + j]) { out[aLo + i] = bLo + j; i++; j++ }
    else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++
    else j++
  }
}

/** the longest increasing run of `b` positions among anchor pairs already in `a` order (patience sorting) */
function increasing(pairs: [number, number][]): [number, number][] {
  const tails: number[] = []
  const prev = new Int32Array(pairs.length).fill(-1)
  for (let k = 0; k < pairs.length; k++) {
    let lo = 0, hi = tails.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (pairs[tails[mid]][1] < pairs[k][1]) lo = mid + 1
      else hi = mid
    }
    if (lo > 0) prev[k] = tails[lo - 1]
    tails[lo] = k
  }
  const out: [number, number][] = []
  for (let k = tails.length ? tails[tails.length - 1] : -1; k !== -1; k = prev[k]) out.push(pairs[k])
  return out.reverse()
}

/**
 * For each word of `a`, the index of the same word in `b`, or -1: a patience diff. Words found once in
 * both ranges, in the same order, anchor it; the gaps between anchors are matched the same way, and a
 * gap with no such word is matched exactly when small, or left unmatched. No n×m table for long texts.
 */
export function matchWords(a: string[], b: string[]): Int32Array {
  const out = new Int32Array(a.length).fill(-1)
  const stack: [number, number, number, number][] = [[0, a.length, 0, b.length]]
  while (stack.length) {
    let [aLo, aHi, bLo, bHi] = stack.pop()!
    while (aLo < aHi && bLo < bHi && a[aLo] === b[bLo]) out[aLo++] = bLo++
    while (aLo < aHi && bLo < bHi && a[aHi - 1] === b[bHi - 1]) out[--aHi] = --bHi
    if (aLo >= aHi || bLo >= bHi) continue
    const inA = new Map<string, number>(), inB = new Map<string, number>()
    for (let i = aLo; i < aHi; i++) inA.set(a[i], inA.has(a[i]) ? -1 : i)
    for (let j = bLo; j < bHi; j++) inB.set(b[j], inB.has(b[j]) ? -1 : j)
    const pairs: [number, number][] = []
    for (let i = aLo; i < aHi; i++) {
      const j = inA.get(a[i]) === i ? inB.get(a[i]) : undefined
      if (j !== undefined && j >= 0) pairs.push([i, j])
    }
    const anchors = increasing(pairs)
    if (!anchors.length) {
      if ((aHi - aLo) * (bHi - bLo) <= DP_CELLS) lcsSmall(a, aLo, aHi, b, bLo, bHi, out)
      continue
    }
    let pa = aLo, pb = bLo
    for (const [i, j] of anchors) {
      out[i] = j
      if (i > pa && j > pb) stack.push([pa, i, pb, j])
      pa = i + 1
      pb = j + 1
    }
    if (aHi > pa && bHi > pb) stack.push([pa, aHi, pb, bHi])
  }
  joins(a, b, out)
  return out
}

/** "blockchain" written for "block chain" said (or the other way round): match words joined, up to three, in the gaps left */
function joins(a: string[], b: string[], out: Int32Array) {
  let i = 0, lastB = -1
  while (i < a.length) {
    if (out[i] >= 0) { lastB = out[i]; i++; continue }
    let i1 = i
    while (i1 < a.length && out[i1] < 0) i1++
    const nextB = i1 < a.length ? out[i1] : b.length
    if (i1 - i <= 8 && nextB - lastB - 1 <= 8) {
      let j = lastB + 1
      for (let k = i; k < i1 && j < nextB;) {
        let hit = false
        for (let n = 2; n <= 3 && !hit; n++) {
          if (k + n <= i1 && a.slice(k, k + n).join('') === b[j]) { for (let x = 0; x < n; x++) out[k + x] = j; k += n; j++; hit = true }
          else if (j + n <= nextB && b.slice(j, j + n).join('') === a[k]) { out[k] = j; k++; j += n; hit = true }
        }
        if (!hit) { if (a[k] === b[j]) { out[k] = j; j++ } k++ }
      }
    }
    i = i1
  }
}

// ── segments: where each synced stretch of a paragraph starts

const SENTENCE_END = /[.!?…]["”’')\]]*$/
const SENTENCE = /[.!?…]["”’')\]]*\s+(?=["“‘(¿¡]?[\p{Lu}\p{N}])/gu
const LONG = 20
const CHUNK = 14

/** a paragraph's segment starts: each sentence, and long sentences (captions without punctuation) cut every ~14 words, at a comma when one is near */
export function segmentStarts(text: string): number[] {
  const sentences = [0]
  for (const m of text.matchAll(SENTENCE)) sentences.push(m.index + m[0].length)
  const words = [...text.matchAll(/\S+/g)].map((m) => ({ at: m.index, comma: /[,;:]["”’')\]]*$/.test(m[0]) }))
  const starts: number[] = []
  sentences.forEach((from, k) => {
    const to = sentences[k + 1] ?? Infinity
    const inside = words.filter((w) => w.at >= from && w.at < to)
    starts.push(from)
    if (inside.length <= LONG) return
    let run = 0
    for (let w = 0; w < inside.length - 4; w++) {
      run++
      if (run >= CHUNK || (run >= CHUNK - 5 && inside[w].comma)) { starts.push(inside[w + 1].at); run = 0 }
    }
  })
  return starts
}

// ── thresholds

/** words any English text has: they match anywhere, so they do not count towards how much of the text the subtitles say */
const COMMON = new Set(('a an and are as at be but by can do for from has have he her his i if in into is it its just me my no not of on or our ' +
  'out so that the their them then there they this to up us was we were what when which who will with would you your s t re ve ll d m').split(' '))

const SENTENCE_MIN = 0.5 // share of the words found in the captions for sentence sync; below it, paragraph starts only
const WEAK_PARAGRAPH = 0.4 // in sentence sync, a paragraph with less keeps only its own start
const SYNC_MIN = 0.3 // below it, no sync

/**
 * The transcript (as stored) lined up with the subtitle file it came from. `durationMs`: the video's
 * length, when known, so no time lands past its end. Never throws: what cannot be aligned has no sync.
 */
export function alignTranscript(transcript: string | null | undefined, source: string | null | undefined, durationMs?: number | null): AlignResult {
  const paragraphs = syncParagraphs(transcript)
  if (!paragraphs.length || !source?.trim()) return { sync: null, coverage: 0 }
  const spoken = spokenWords(source)
  const written = writtenWords(paragraphs)
  if (!spoken.length || !written.length) return { sync: null, coverage: 0 }

  const match = matchWords(written.map((w) => w.n), spoken.map((w) => w.n))
  // how much of the text the subtitles say, in the words that carry meaning (all words when a paragraph has none)
  const total = new Array<number>(paragraphs.length).fill(0)
  const hit = new Array<number>(paragraphs.length).fill(0)
  const meaningful = written.some((w) => !COMMON.has(w.n))
  let matched = 0, counted = 0
  written.forEach((w, i) => {
    if (meaningful && COMMON.has(w.n)) return
    counted++
    total[w.p]++
    if (match[i] >= 0) { hit[w.p]++; matched++ }
  })
  const coverage = counted ? matched / counted : 0
  if (coverage < SYNC_MIN) return { sync: null, coverage }

  const level: TranscriptSync['level'] = coverage >= SENTENCE_MIN ? 'sentence' : 'paragraph'
  const starts = paragraphs.map((text, p) =>
    level === 'sentence' && total[p] && hit[p] / total[p] >= WEAK_PARAGRAPH ? segmentStarts(text) : [0])

  // each segment's time: its first word's when that word is found. When it opens with words rewritten: the
  // last sentence the subtitles start between the words found before it and its first word found (so speech
  // cut from the text is skipped), or, in subtitles without punctuation, right after the last word found.
  const times = starts.map((s) => new Array<number | null>(s.length).fill(null))
  const opened = starts.map((s) => new Array<boolean>(s.length).fill(false))
  let lastSpoken = -1, before = -1
  written.forEach((w, i) => {
    const s = starts[w.p]
    let k = s.length - 1
    while (k > 0 && s[k] > w.off) k--
    if (!opened[w.p][k]) { opened[w.p][k] = true; before = lastSpoken }
    if (match[i] < 0) return
    if (times[w.p][k] === null) {
      let from = match[i]
      if (w.off !== s[k]) {
        from = Math.min(before + 1, match[i])
        for (let j = match[i]; j > before; j--) if (spoken[j].start) { from = j; break }
      }
      times[w.p][k] = spoken[from].ms
    }
    lastSpoken = Math.max(lastSpoken, match[i])
  })

  // segments with no matched word: between their neighbours, by position in the text; after the last
  // matched one (text added at the end) they have no time and stay out of the sync
  const flat: { p: number; off: number; pos: number; t: number | null }[] = []
  let base = 0
  starts.forEach((s, p) => {
    s.forEach((off, k) => flat.push({ p, off, pos: base + off, t: times[p][k] }))
    base += paragraphs[p].length + 2
  })
  let prev = { pos: 0, t: 0 }
  for (let k = 0; k < flat.length; k++) {
    if (flat[k].t !== null) { prev = { pos: flat[k].pos, t: flat[k].t! }; continue }
    const next = flat.slice(k + 1).find((f) => f.t !== null)
    if (!next) break
    flat[k].t = next.pos > prev.pos ? prev.t + ((next.t! - prev.t) * (flat[k].pos - prev.pos)) / (next.pos - prev.pos) : prev.t
  }

  // never back in time, never past the video's end
  const end = durationMs && durationMs > 0 ? durationMs : Infinity
  let last = 0
  const s: SyncSegment[] = flat.filter((f) => f.t !== null).map((f) => {
    last = Math.min(Math.max(last, Math.round(f.t!)), end)
    return [f.p, f.off, last]
  })
  return { sync: { v: SYNC_VERSION, h: transcriptHash(paragraphs), level, c: Math.round(coverage * 100), s }, coverage }
}
