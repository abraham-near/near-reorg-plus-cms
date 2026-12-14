import { describe, expect, it } from 'vitest'
import { captionsToText, decodeCaptions, parseCaptions, transcriptFromCaptions, TRANSCRIPT_MAX, TRANSCRIPT_SOURCE_MAX } from '@/cms/lib/posts/transcript'

// Made-up subtitle files (no real video's text): the shapes editors and caption tools produce.
const SRT = [
  '﻿1',
  '00:00:01,000 --> 00:00:03,200',
  'Welcome to NEAR.',
  '',
  '2',
  '00:00:03,300 --> 00:00:05,900',
  '<i>Today we talk about</i>',
  'chain abstraction.',
  '',
  '4',
  '00:00:06,000 --> 00:00:07,500',
  '{\\an8}[Music]',
  '',
  '5',
  '00:00:10,000 --> 00:00:12,000',
  '- Agents can hold their own money.',
  '- Really?',
  '',
].join('\r\n')

const VTT = `WEBVTT
Kind: captions
Language: en

NOTE This line is a comment
and so is this one

STYLE
::cue { color: yellow }

intro
00:01.000 --> 00:03.000 align:start position:0%
<v Illia>Hello &amp; welcome</v>

00:00:03.500 --> 00:00:05.000
<c.yellow>Private</c> <00:00:04.000>payments ♪

00:00:05.000 --> 00:00:06.000

`

describe('parseCaptions', () => {
  it('reads SRT: BOM, CRLF, numbers, tags, sound cues and dialogue dashes', () => {
    expect(parseCaptions(SRT)).toEqual([
      { start: 1000, end: 3200, text: 'Welcome to NEAR.' },
      { start: 3300, end: 5900, text: 'Today we talk about chain abstraction.' },
      { start: 10000, end: 12000, text: 'Agents can hold their own money. Really?' },
    ])
  })

  it('reads WebVTT: header, NOTE and STYLE blocks, cue ids, settings, voices, entities, empty cues', () => {
    expect(parseCaptions(VTT)).toEqual([
      { start: 1000, end: 3000, text: 'Hello & welcome' },
      // the word's own time in the file (<00:00:04.000>) is kept for the sync to the video
      { start: 3500, end: 5000, text: 'Private payments', times: [3500, 4000] },
    ])
  })

  it('keeps a cue whose text has a blank line in it', () => {
    const cues = parseCaptions('1\n00:00:01,000 --> 00:00:02,000\nFirst part\n\nsecond part\n\n2\n00:00:03,000 --> 00:00:04,000\nNext')
    expect(cues.map((c) => c.text)).toEqual(['First part second part', 'Next'])
  })

  it('reads hours and short fractions', () => {
    expect(parseCaptions('1\n01:02:03,5 --> 01:02:04,25\nLate')[0]).toMatchObject({ start: 3723500, end: 3724250 })
  })

  it('finds nothing in a file that is not subtitles', () => {
    expect(parseCaptions('Just some notes\nabout the video')).toEqual([])
    expect(parseCaptions('')).toEqual([])
  })

  it('does not run markup: tags become nothing, text stays text', () => {
    const cues = parseCaptions('1\n00:00:01,000 --> 00:00:02,000\n<script>alert(1)</script> Vec&lt;u8&gt;')
    expect(cues[0].text).toBe('alert(1) Vec<u8>')
  })
})

// The shape of YouTube's auto-generated captions (as yt-dlp saves them): a line of one space under each timing, words timed with <c>,
// a 10 ms cue holding the last line, and each cue starting with the line before it.
const YOUTUBE = [
  'WEBVTT', 'Kind: captions', 'Language: en', '',
  '00:00:00.320 --> 00:00:02.270 align:start position:0%', ' ', 'hey<00:00:00.640><c> everyone</c><00:00:00.960><c> welcome</c>', '',
  '00:00:02.270 --> 00:00:02.280 align:start position:0%', 'hey everyone welcome', ' ', '',
  '00:00:02.280 --> 00:00:04.150 align:start position:0%', 'hey everyone welcome', 'back<00:00:02.600><c> to</c><00:00:02.900><c> the</c><00:00:03.100><c> channel</c>', '',
  '00:00:04.150 --> 00:00:04.160 align:start position:0%', 'back to the channel', ' ', '',
  '00:00:04.160 --> 00:00:06.000 align:start position:0%', 'back to the channel', 'today<00:00:04.500><c> we</c><00:00:04.800><c> talk</c><00:00:05.100><c> about</c><00:00:05.400><c> NEAR</c>', '',
].join('\n')

describe('YouTube auto-captions', () => {
  it('writes each line once', () => {
    expect(transcriptFromCaptions(YOUTUBE)).toMatchObject({ ok: true, text: 'hey everyone welcome back to the channel today we talk about NEAR' })
  })
})

describe('decodeCaptions and entities', () => {
  const bytes = (...list: number[]) => new Uint8Array(list).buffer
  it('reads UTF-8, UTF-16 with a BOM, and falls back to Windows-1252', () => {
    expect(decodeCaptions(new TextEncoder().encode('Canción').buffer as ArrayBuffer)).toBe('Canción')
    expect(decodeCaptions(bytes(0xff, 0xfe, 0x4f, 0x00, 0x6b, 0x00)).replace(/^\uFEFF/, '')).toBe('Ok')
    expect(decodeCaptions(bytes(0x43, 0x61, 0x6e, 0x63, 0x69, 0xf3, 0x6e))).toBe('Canción')   // Windows-1252 ó
  })
  it('a UTF-16 file parses like any other', () => {
    const raw = '\uFEFF1\n00:00:01,000 --> 00:00:02,000\nHola\n'
    const utf16 = new Uint8Array([0xff, 0xfe, ...Array.from(raw.slice(1)).flatMap((c) => [c.charCodeAt(0), 0])]).buffer
    expect(parseCaptions(decodeCaptions(utf16))[0].text).toBe('Hola')
  })
  it('decodes numeric entities', () => {
    expect(parseCaptions('1\n00:00:01,000 --> 00:00:02,000\ndon&#39;t &#x27;stop&#x27;')[0].text).toBe("don't 'stop'")
  })
})

describe('captionsToText', () => {
  const cue = (start: number, end: number, text: string) => ({ start, end, text })

  it('joins cues into one paragraph and starts a new one after a pause of 2 s', () => {
    const text = captionsToText([cue(0, 1000, 'One.'), cue(1100, 2000, 'Two.'), cue(4000, 5000, 'Three.')])
    expect(text).toBe('One. Two.\n\nThree.')
  })

  it('breaks long paragraphs at the end of a sentence', () => {
    const sentence = 'NEAR makes chain abstraction simple for every user. '.repeat(12).trim()
    const text = captionsToText([cue(0, 1000, sentence), cue(1000, 2000, 'Next idea.')])
    expect(text.split('\n\n')).toEqual([sentence, 'Next idea.'])
  })

  it('does not break a long paragraph in the middle of a sentence until 1 200 characters', () => {
    const words = 'and more words '.repeat(45).trim() // ~674 characters, no full stop
    expect(captionsToText([cue(0, 1000, words), cue(1000, 2000, 'end.')]).split('\n\n')).toHaveLength(1)
    const many = 'and more words '.repeat(85).trim() // over 1 200
    expect(captionsToText([cue(0, 1000, many), cue(1000, 2000, 'end.')]).split('\n\n')).toHaveLength(2)
  })

  it('writes repeated and rolling auto-caption lines once', () => {
    const text = captionsToText([cue(0, 1000, 'we are building'), cue(1000, 2000, 'we are building'), cue(2000, 3000, 'we are building the open web')])
    expect(text).toBe('we are building the open web')
  })

  it('is empty for no cues', () => {
    expect(captionsToText([])).toBe('')
  })
})

describe('transcriptFromCaptions', () => {
  it('turns a file into the text to publish', () => {
    expect(transcriptFromCaptions(SRT)).toEqual({
      ok: true,
      cues: 3,
      text: 'Welcome to NEAR. Today we talk about chain abstraction.\n\nAgents can hold their own money. Really?',
    })
  })

  it('explains what is wrong instead of inventing text', () => {
    expect(transcriptFromCaptions('hello')).toEqual({ ok: false, error: 'No subtitles found. Use an .srt or .vtt file.' })
    expect(transcriptFromCaptions('x'.repeat(TRANSCRIPT_SOURCE_MAX + 1))).toMatchObject({ ok: false, error: expect.stringContaining('too long') })
  })

  it('refuses a transcript over the limit', () => {
    const cues = Array.from({ length: 900 }, (_, i) => `${i + 1}\n00:00:${String(i % 60).padStart(2, '0')},000 --> 00:00:${String(i % 60).padStart(2, '0')},500\n${'word '.repeat(25)}${i}`)
    const raw = cues.join('\n\n')
    expect(raw.length).toBeLessThan(TRANSCRIPT_SOURCE_MAX)
    expect(transcriptFromCaptions(raw)).toMatchObject({ ok: false, error: expect.stringContaining(String(TRANSCRIPT_MAX).slice(0, 3)) })
  })
})
