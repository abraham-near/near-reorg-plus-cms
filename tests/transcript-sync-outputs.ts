// A transcript's sync as the CMS stores it (src/cms/lib/posts/align.ts) and the site reads it (src/lib/blog/transcript.ts). Both sides
// check these against their own code (tests/cms/transcript-align.test.ts, tests/site/transcript.test.ts): lint keeps a test from importing
// both, and the site shows a sync only when its own paragraphs and hash give the same result as the CMS's.
export const SYNC_SRT = `1
00:00:00,000 --> 00:00:02,900
At near we're building for a world

2
00:00:03,000 --> 00:00:05,900
where AI agents are the primary actors.

3
00:00:09,000 --> 00:00:11,900
The near token is the currency agents choose.
`
export const SYNC_TEXT = "At NEAR we're building for a world where AI agents are the primary actors.\n\nThe NEAR token is the currency agents choose."
export const SYNC_STORED = { v: 1, h: 'fd6ea0e9', level: 'sentence', c: 100, s: [[0, 0, 0], [1, 0, 9000]] }

/** stored text → [paragraphs as shown, their hash] */
export const SYNC_HASHES: [string, string[], string][] = [
  [SYNC_TEXT, ["At NEAR we're building for a world where AI agents are the primary actors.", 'The NEAR token is the currency agents choose.'], 'fd6ea0e9'],
  ['  One  line,\nwrapped.\n\n\n Two.\t', ['One line, wrapped.', 'Two.'], 'f636033e'],
  ['Ünïcode — “quotes” and emoji 🚀.', ['Ünïcode — “quotes” and emoji 🚀.'], 'b53f7659'],
]
