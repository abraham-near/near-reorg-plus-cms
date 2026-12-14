import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Transcript } from '@/components/v3/post/v/Transcript'
import { transcriptParagraphs } from '@/lib/blog/transcript'
import { blogPosting, isoDuration, ldText, videoObject } from '@/lib/schema'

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
