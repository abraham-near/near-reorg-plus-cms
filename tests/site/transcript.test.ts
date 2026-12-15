import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Transcript, segmentAt } from '@/components/v3/post/v/Transcript'
import { readTranscriptSync, transcriptHash, transcriptParagraphs, type TranscriptSync } from '@/lib/blog/transcript'
import { blogPosting, isoDuration, ldText, videoObject } from '@/lib/schema'
import { SYNC_HASHES, SYNC_STORED, SYNC_TEXT } from '../transcript-sync-outputs'

// A video post's transcript on the site: the paragraphs the CMS stores, the closed <details> under the video, and the VideoObject.
describe('transcriptParagraphs', () => {
  it('splits the stored text at blank lines, one line per paragraph', () => {
    expect(transcriptParagraphs('One,\nstill one.\n\n  \nTwo.\n\n')).toEqual(['One, still one.', 'Two.'])
    expect(transcriptParagraphs(null)).toEqual([])
    expect(transcriptParagraphs('  \n\n ')).toEqual([])
  })
})

describe('Transcript', () => {
  const html = (paragraphs: string[]) => renderToStaticMarkup(createElement(Transcript, { paragraphs }))

  it('is a closed <details> whose text is in the HTML', () => {
    const out = html(['Welcome to NEAR.', 'Agents hold money.'])
    expect(out).toMatch(/^<details class="pv-tr"[^>]*>/)
    expect(out).not.toMatch(/<details[^>]*\bopen\b/)
    expect(out).toContain('<summary class="pv-tr__s"><span>Transcript</span>')
    expect(out).toContain('<p>Welcome to NEAR.</p><p>Agents hold money.</p>')
    expect(out).not.toMatch(/(?<![-\w])hidden\b|display:\s*none/)   // aria-hidden on the plus sign is fine
  })

  it('writes text as text', () => {
    expect(html(['<script>alert(1)</script> & Vec<u8>'])).toContain('<p>&lt;script&gt;alert(1)&lt;/script&gt; &amp; Vec&lt;u8&gt;</p>')
  })

  it('is nothing without paragraphs', () => {
    expect(html([])).toBe('')
  })
})

describe('VideoObject', () => {
  const base = { slug: 'a-talk', title: 'A talk', description: 'What it is about', thumbnail: '/cms/cover.webp', publishedAt: '2026-12-01T15:00:00.000Z' }

  it('describes an uploaded video with what Google requires, its length and transcript', () => {
    const v = videoObject({ ...base, video: { kind: 'file', src: '/cms/talk.mp4' }, duration: 92, transcript: ['One.', 'Two.'] })
    expect(v).toMatchObject({ '@type': 'VideoObject', name: 'A talk', description: 'What it is about', uploadDate: '2026-12-01T15:00:00.000Z', duration: 'PT1M32S', transcript: 'One.\n\nTwo.' })
    expect(v['@id']).toMatch(/\/blog\/a-talk#video$/)
    expect(v.thumbnailUrl[0]).toMatch(/^https?:\/\/.+\/cms\/cover\.webp$/)
    expect(v).toMatchObject({ contentUrl: expect.stringMatching(/^https?:\/\/.+\/cms\/talk\.mp4$/) })
    expect(v).not.toHaveProperty('embedUrl')
  })

  it('a YouTube or Vimeo video is its player; no length or transcript when there is none', () => {
    const v = videoObject({ ...base, description: null, video: { kind: 'embed', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ' } })
    expect(v).toMatchObject({ embedUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', description: 'A talk' })
    expect(v).not.toHaveProperty('contentUrl')
    expect(v).not.toHaveProperty('duration')
    expect(v).not.toHaveProperty('transcript')
  })

  it('the post points to it, and a transcript cannot close the script tag', () => {
    const post = blogPosting({ slug: 'a-talk', title: 'A talk', publishedAt: base.publishedAt, video: true })
    const v = videoObject({ ...base, video: { kind: 'file', src: '/cms/talk.mp4' }, transcript: ['</script><script>alert(1)</script>'] })
    expect(post.video).toEqual({ '@id': v['@id'] })
    expect(blogPosting({ slug: 'a-read', title: 'A read', publishedAt: base.publishedAt })).not.toHaveProperty('video')
    expect(ldText([post, v])).not.toContain('</script>')
    expect(JSON.parse(ldText([post, v]))[1].transcript).toBe('</script><script>alert(1)</script>')
  })

  it.each([[0, 'PT0S'], [59, 'PT59S'], [60, 'PT1M'], [92.4, 'PT1M32S'], [3600, 'PT1H'], [3723, 'PT1H2M3S']])('duration %s s is %s', (s, iso) => {
    expect(isoDuration(s)).toBe(iso)
  })
})

describe('the transcript synced to the video', () => {
  const paragraphs = transcriptParagraphs(SYNC_TEXT)
  const text = (html: string) => html.replace(/<summary.*?<\/summary>/, '').replace(/<[^>]+>/g, '').replace(/&#x27;/g, "'")

  it('reads what the CMS stores, with the same paragraphs and hash', () => {
    for (const [stored, shown, hash] of SYNC_HASHES) {
      expect(transcriptParagraphs(stored)).toEqual(shown)
      expect(transcriptHash(shown)).toBe(hash)
    }
    expect(readTranscriptSync(SYNC_STORED, paragraphs)).toEqual({ level: 'sentence', segments: SYNC_STORED.s })
  })

  it('shows no sync for another text, another format or segments that do not fit', () => {
    expect(readTranscriptSync(SYNC_STORED, [...paragraphs.slice(0, 1), 'Edited outside the CMS.'])).toBeNull()
    expect(readTranscriptSync({ ...SYNC_STORED, v: 2 }, paragraphs)).toBeNull()
    expect(readTranscriptSync({ ...SYNC_STORED, s: [[0, 0, 0], [5, 0, 10]] }, paragraphs)).toBeNull()
    expect(readTranscriptSync({ ...SYNC_STORED, s: [[0, 0, 5000], [1, 0, 1000]] }, paragraphs)).toBeNull()
    expect(readTranscriptSync({ ...SYNC_STORED, s: [[0, 999, 0]] }, paragraphs)).toBeNull()
    expect(readTranscriptSync(null, paragraphs)).toBeNull()
  })

  it('marks each sentence with its start; the words read are exactly the same as without sync', () => {
    const sync: TranscriptSync = { level: 'sentence', segments: [[0, 0, 0], [0, 8, 1500], [1, 0, 9000]] }
    const plain = renderToStaticMarkup(createElement(Transcript, { paragraphs }))
    const synced = renderToStaticMarkup(createElement(Transcript, { paragraphs, sync }))
    expect(synced).toContain('<span class="pv-tr__seg" data-t="0.00">At NEAR</span> <span class="pv-tr__seg" data-t="1.50">we&#x27;re building')
    expect(synced).toContain('data-t="9.00">The NEAR token is the currency agents choose.</span>')
    expect(synced).toMatch(/<button type="button" class="pv-tr__go" data-t="0.00" aria-label="Play from 0:00"><\/button>/)
    expect(synced).not.toMatch(/<details[^>]*\bopen\b/)
    expect(text(synced)).toBe(text(plain))
  })

  it('finds the sentence being said', () => {
    const times = [0, 1.5, 9]
    expect(segmentAt(times, 0)).toBe(0)
    expect(segmentAt(times, 1.49)).toBe(1)   // within 50 ms counts as started
    expect(segmentAt(times, 8.9)).toBe(1)
    expect(segmentAt(times, 120)).toBe(2)
    expect(segmentAt([2, 4], 1)).toBe(-1)
  })
})
