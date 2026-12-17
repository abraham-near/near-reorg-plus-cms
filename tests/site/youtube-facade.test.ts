// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { autoplaySrc, playFacade, youtubeFacade } from '@/lib/blog/youtube'

// A YouTube video as its thumbnail until play (src/lib/blog/youtube.ts).
describe('youtubeFacade', () => {
  it('reads a stored privacy-mode player', () => {
    expect(youtubeFacade('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=90')).toEqual({
      id: 'dQw4w9WgXcQ',
      player: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=90',
      watch: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90s',
      thumb: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    })
  })
  it.each([null, '', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/videoseries?list=PL1',
    'https://player.vimeo.com/video/1', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1', 'javascript:alert(1)'])('leaves %s as it is', (src) => expect(youtubeFacade(src)).toBeNull())
  it('plays at once when pressed', () => {
    expect(autoplaySrc('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
    expect(autoplaySrc('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=9')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=9&autoplay=1')
  })
})

describe('playFacade', () => {
  it('swaps the thumbnail for the sandboxed player, playing', () => {
    document.body.innerHTML = '<div><a class="pb-yt" href="https://www.youtube.com/watch?v=dQw4w9WgXcQ" data-yt="https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ"><img></a></div>'
    expect(playFacade(document.querySelector('a')!)).toBe(true)
    const frame = document.querySelector('iframe')!
    expect(frame.src).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1')
    expect(frame.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin allow-presentation allow-popups')
    expect(frame.getAttribute('allow')).toContain('autoplay')
    expect(document.querySelector('a')).toBeNull()
  })
  it('loads nothing from a link that is not one of ours', () => {
    document.body.innerHTML = '<a class="pb-yt" href="#" data-yt="https://evil.example/embed/dQw4w9WgXcQ"></a>'
    expect(playFacade(document.querySelector('a')!)).toBe(false)
    expect(document.querySelector('iframe')).toBeNull()
  })
})
