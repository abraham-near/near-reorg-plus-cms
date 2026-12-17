// What a post body may embed, as both sides must see it: the CMS stores it (src/cms/lib/embeds.ts, tests/cms/embeds.test.ts) and the
// site checks it again (src/lib/blog/embeds.ts, tests/site/embeds.test.ts). Lint keeps a test from importing both, so this shared list
// is what keeps the two copies in step.

/** an iframe src → the player both sides keep (null: both drop it) */
export const IFRAME_CASES: [string, string | null][] = [
  // YouTube: always its privacy mode; older posts' www.youtube.com players are rewritten, not lost
  ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ['https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=90'],
  ['https://youtu.be/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ['https://www.youtube.com/shorts/dQw4w9WgXcQ', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'],
  ['https://www.youtube.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs', 'https://www.youtube-nocookie.com/embed/videoseries?list=PL590L5WQmH8fJ54F369BLDSqIwcs-TCfs'],
  ['https://www.youtube.com/embed/abc', null],
  // Vimeo
  ['https://vimeo.com/76979871', 'https://player.vimeo.com/video/76979871'],
  ['https://player.vimeo.com/video/76979871?h=abc123&badge=0', 'https://player.vimeo.com/video/76979871?h=abc123'],
  // Spotify and SoundCloud: a page link becomes its player
  ['https://open.spotify.com/episode/7makk4oTQel546B0PZlDM5', 'https://open.spotify.com/embed/episode/7makk4oTQel546B0PZlDM5'],
  ['https://open.spotify.com/intl-es/track/4uLU6hMCjMI75M1A2tKUQC?si=x', 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC'],
  ['https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M', 'https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M'],
  ['https://open.spotify.com/user/someone', null],
  ['https://soundcloud.com/near-protocol/episode-1', 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fnear-protocol%2Fepisode-1'],
  ['https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F123', 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fapi.soundcloud.com%2Ftracks%2F123'],
  ['https://w.soundcloud.com/player/?url=https%3A%2F%2Fevil.example%2Fx', null],
  // Luma
  ['https://lu.ma/embed/event/evt-abc123/simple', 'https://lu.ma/embed/event/evt-abc123/simple'],
  ['https://luma.com/embed/calendar/cal-xyz/events', 'https://luma.com/embed/calendar/cal-xyz/events'],
  // everything else goes: Google Docs and Forms, other sites, http, look-alike hosts, credentials, ports, scripts
  ['https://docs.google.com/document/d/abc/preview', null],
  ['https://docs.google.com/forms/d/e/abc/viewform?embedded=true', null],
  ['https://evil.example/embed/dQw4w9WgXcQ', null],
  ['http://www.youtube.com/embed/dQw4w9WgXcQ', null],
  ['https://www.youtube.com.evil.example/embed/dQw4w9WgXcQ', null],
  ['https://user:pass@player.vimeo.com/video/1', null],
  ['https://lu.ma:8443/embed/event/x', null],
  ['javascript:alert(1)', null],
]

/** the addresses the site is served from in these tests (staging, production) */
export const OWN_ORIGINS = ['https://near-staging.up.railway.app', 'https://near.org']

/** a <video> src → the path both sides keep (null: both drop it) */
export const VIDEO_SRC_CASES: [string, string | null][] = [
  ['/cms/3706280c3f4fbef5.mp4', '/cms/3706280c3f4fbef5.mp4'],
  ['/cms/clip_2-final.webm', '/cms/clip_2-final.webm'],
  ['https://near-staging.up.railway.app/cms/3706280c3f4fbef5.mp4', '/cms/3706280c3f4fbef5.mp4'],
  ['https://near.org/cms/3706280c3f4fbef5.mp4', '/cms/3706280c3f4fbef5.mp4'],
  ['https://near.org/cms/3706280c3f4fbef5.mp4?x=1', null],
  ['https://evil.example/cms/3706280c3f4fbef5.mp4', null],
  ['https://cdn.example/video.mp4', null],
  ['/cms/a.mov', null],
  ['/cms/../secret.mp4', null],
  ['/films/hero.mp4', null],
  ['//evil.example/cms/a.mp4', null],
]

/** a <video> poster → the path both sides keep (null: both drop it) */
export const POSTER_CASES: [string, string | null][] = [
  ['/cms/3706280c3f4fbef5.webp', '/cms/3706280c3f4fbef5.webp'],
  ['https://near.org/cms/poster.jpg', '/cms/poster.jpg'],
  ['https://evil.example/poster.jpg', null],
  ['/cms/clip.mp4', null],
]
