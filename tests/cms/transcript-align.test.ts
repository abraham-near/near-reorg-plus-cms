import { describe, expect, it } from 'vitest'
import { alignTranscript, matchWords, normWords, segmentStarts, syncParagraphs, transcriptHash } from '@/cms/lib/posts/align'
import { captionsToText, parseCaptions, timedWords } from '@/cms/lib/posts/transcript'
import { SYNC_HASHES, SYNC_SRT, SYNC_STORED, SYNC_TEXT } from '../transcript-sync-outputs'

// A transcript lined up with its subtitle file: which sentence is said when (Post.transcriptSync), worked out on every save.

const ts = (ms: number) => {
  const p = (n: number, w = 2) => String(n).padStart(w, '0')
  return `${p(Math.floor(ms / 3_600_000))}:${p(Math.floor(ms / 60_000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`
}
/** cues of 3 s each; a 2.5 s pause before the cue at index `pauseAt` starts a new paragraph */
function srt(lines: string[], pauseAt = -1): string {
  let t = 0
  return lines.map((line, i) => {
    if (i === pauseAt) t += 2500
    const cue = `${i + 1}\n${ts(t)} --> ${ts(t + 2900)}\n${line}\n`
    t += 3000
    return cue
  }).join('\n')
}

const LINES = [
  "At near we're building for a world", 'where AI agents are the primary actors', 'and this means that the function of money changes.',
  'In a traditional world you see people need to rely', 'on banks and custodians to look after their funds', "and that's just not how agents will perform.",
  'We believe long term that the near token', 'will be the currency that agents will choose', "and this is why we've built AI infrastructure.",
]
const SOURCE = srt(LINES, 6)
const TEXT = captionsToText(parseCaptions(SOURCE))
const starts = (text: string, source = SOURCE) => {
  const { sync } = alignTranscript(text, source)
  const paragraphs = syncParagraphs(text)
  return sync?.s.map(([p, off, ms]) => [paragraphs[p].slice(off, off + 20), ms])
}

describe('the words and their times', () => {
  it('spreads a cue over its words by length; rolling and repeated cues count once', () => {
    const words = timedWords(parseCaptions('1\n00:00:00,000 --> 00:00:04,000\naa bb\n\n2\n00:00:04,000 --> 00:00:08,000\naa bb\ncc dd\n'))
    expect(words.map((w) => w.word)).toEqual(['aa', 'bb', 'cc', 'dd'])
    expect(words.map((w) => w.ms)).toEqual([0, 2400, 4000 + Math.round(4000 * 6 / 11), 4000 + Math.round(4000 * 9 / 11)])
  })

  it('uses each word\'s own time when the .vtt gives it (YouTube)', () => {
    const vtt = 'WEBVTT\n\n00:00:01.000 --> 00:00:04.000\nhello<00:00:01.800><c> big</c><00:00:02.900><c> world</c>\n'
    const [cue] = parseCaptions(vtt)
    expect(cue).toMatchObject({ text: 'hello big world', times: [1000, 1800, 2900] })
    expect(timedWords([cue]).map((w) => w.ms)).toEqual([1000, 1800, 2900])
    expect(parseCaptions(SOURCE)[0]).not.toHaveProperty('times')
  })

  it('compares words without case, punctuation or hyphens', () => {
    expect(normWords('NEAR’s')).toEqual(['near', 's'])
    expect(normWords('AI-agents,')).toEqual(['ai', 'agents'])
    expect(normWords('—')).toEqual([])
  })

  it('matches words in order, through insertions, deletions and joined words', () => {
    const m = matchWords(['the', 'blockchain', 'is', 'very', 'fast'], ['so', 'the', 'block', 'chain', 'is', 'fast'])
    expect([...m]).toEqual([1, 2, 4, -1, 5])
    expect([...matchWords(['a', 'b', 'a', 'b'], ['a', 'b', 'a', 'b'])]).toEqual([0, 1, 2, 3])
  })
})

describe('segments', () => {
  it('starts one at each sentence, and cuts long unpunctuated runs', () => {
    expect(segmentStarts('One here. Two there! three no.')).toEqual([0, 10])
    const long = Array.from({ length: 40 }, (_, i) => `w${i}`).join(' ')
    expect(segmentStarts(long).length).toBeGreaterThan(2)
  })
})

describe('alignTranscript', () => {
  it('the text as read from the captions: in step, sentence by sentence', () => {
    const { sync, coverage } = alignTranscript(TEXT, SOURCE)
    expect(coverage).toBe(1)
    expect(sync).toMatchObject({ v: 1, level: 'sentence', c: 100, h: transcriptHash(syncParagraphs(TEXT)) })
    expect(starts(TEXT)![0]).toEqual(["At near we're buildi", 0])
    expect(starts(TEXT)!.find(([t]) => (t as string).startsWith('We believe'))![1]).toBe(20_500)
  })

  it('names fixed and a filler removed: still sentence by sentence, same times', () => {
    const edited = TEXT.replaceAll('near', 'NEAR').replace('you see ', '')
    expect(alignTranscript(edited, SOURCE).sync?.level).toBe('sentence')
    const sentenceTimes = (s: (string | number)[][]) => s.filter(([t]) => /^(At|and this|In a|We believe)/.test(t as string)).map(([, ms]) => ms)
    expect(sentenceTimes(starts(edited)!)).toEqual(sentenceTimes(starts(TEXT)!))
    expect(sentenceTimes(starts(TEXT)!)).toEqual([0, 6000, 9000, 20_500])
  })

  it('a paragraph rewritten keeps its start; the others keep their sentences', () => {
    const edited = TEXT.split('\n\n').map((p, i) => (i === 1 ? 'Our view: the NEAR token becomes what agents pick, so we built for it.' : p)).join('\n\n')
    const s = starts(edited)!
    expect(s.at(-1)).toEqual(['Our view: the NEAR t', 20_500])
    expect(s.length).toBeGreaterThan(2)
  })

  it('a sentence rewritten starts where the speech after the last word found starts', () => {
    const edited = TEXT.replace("In a traditional world you see people need to rely on banks and custodians to look after their funds and that's just not how agents will perform.", 'Banks hold money for people today. Agents will not work that way.')
    expect(starts(edited)!.find(([t]) => (t as string).startsWith('Banks'))![1]).toBe(9000)
  })

  it('a sentence cut and the next one opening with new words: the next one keeps its own time', () => {
    const source = srt(['Alpha bravo charlie delta.', 'Echo foxtrot golf hotel.', 'India juliet kilo lima.', 'Papa quebec romeo sierra.'])
    const text = 'Alpha bravo charlie delta. Totally new words, kilo lima. Papa quebec romeo sierra.'
    const { sync } = alignTranscript(text, source)
    const at = (start: string) => sync!.s.find(([, off]) => text.slice(off).startsWith(start))![2]
    expect(at('Totally')).toBe(6000)   // where "India…" starts, not the sentence cut before it
    expect(at('Papa')).toBe(9000)
  })

  it('text added at the end has no time; times never go back or past the video', () => {
    const { sync } = alignTranscript(`${TEXT}\n\nA closing note written later, never said.`, SOURCE, 22_000)
    expect(sync).not.toBeNull()
    expect(sync!.s.every(([p]) => p < 2)).toBe(true)
    const ms = sync!.s.map(([, , t]) => t)
    expect(ms).toEqual([...ms].sort((a, b) => a - b))
    expect(Math.max(...ms)).toBeLessThanOrEqual(22_000)
  })

  it('a text that no longer follows the captions has no sync', () => {
    expect(alignTranscript('Something else entirely. Nothing like the video.', SOURCE).sync).toBeNull()
    // common words (the, in, will…) match anywhere: they do not keep an unrelated text in sync
    expect(alignTranscript('Bananas are yellow fruits rich in potassium. Tomorrow the weather in Lisbon will be cloudy with light rain.\n\nMy cat sleeps on the sofa all afternoon.', SOURCE).sync).toBeNull()
    expect(alignTranscript(TEXT, null).sync).toBeNull()
    expect(alignTranscript('', SOURCE).sync).toBeNull()
    expect(alignTranscript(TEXT, 'not a subtitle file').sync).toBeNull()
  })

  it('auto-captions without punctuation still get short segments', () => {
    const rolling = Array.from({ length: 30 }, (_, i) => `word${i} and more words here`)
    const source = srt(rolling)
    const text = captionsToText(parseCaptions(source)).replace(/[.]/g, '')
    const { sync } = alignTranscript(text, source)
    expect(sync!.s.length).toBeGreaterThan(5)
  })

  it('a long talk aligns fast', () => {
    const lines = Array.from({ length: 1500 }, (_, i) => `speaker ${i % 300} talks about agents number ${i} and money flows ${i % 7}.`)
    const source = srt(lines)
    const text = captionsToText(parseCaptions(source)).replaceAll('agents', 'Agents')
    const t0 = performance.now()
    const { sync } = alignTranscript(text, source)
    expect(performance.now() - t0).toBeLessThan(1500)
    expect(sync?.level).toBe('sentence')
  })

  it('the shared fixture: the site reads what the CMS stores', () => {
    expect(alignTranscript(SYNC_TEXT, SYNC_SRT).sync).toEqual(SYNC_STORED)
    for (const [text, paragraphs, hash] of SYNC_HASHES) {
      expect(syncParagraphs(text)).toEqual(paragraphs)
      expect(transcriptHash(paragraphs)).toBe(hash)
    }
  })
})
