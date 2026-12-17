import { describe, expect, it } from 'vitest'
import { htmlBlocks } from '@/lib/blog/search-html'
import { block, findIn, fold, foldWithMap, hasWords, joinMatches, markWords, parseHits, searchPhrase, searchWords, snippet, wordAt, type Hit } from '@/lib/blog/search-text'

// The blog index's search inside the posts (lib/blog/search-text.ts, search-html.ts): the rules, without a database or a browser.
const find = (blocks: string[], q: string, meta = '') => findIn(blocks.map((b) => block(b, 'text')), fold(meta), searchWords(q), searchPhrase(q))
const marked = (parts: string[]) => parts.filter((_, i) => i % 2)

describe('fold', () => {
  it('ignores case, accents, curly quotes, hyphens and the kind of space', () => {
    expect(fold('CAFÉ')).toBe('cafe')
    expect(fold('Café')).toBe('cafe')
    expect(fold('İstanbul')).toBe('istanbul')
    expect(fold('NEAR’s “own”')).toBe('near\'s "own"')
    expect(fold('cross-chain  swaps — now')).toBe('cross chain swaps now')
    expect(fold('pri­vate​')).toBe('private')
  })

  it('folds the same with its map, whose positions are the original\'s', () => {
    for (const s of ['Café “NEAR’s” — cross-chain', 'Café au lait', '한국어 텍스트', '🚀 to the 🌕 é', 'a ­ - b', 'ΟΔΟΣ οδος', 'ﬁne', '']) {
      const m = foldWithMap(s)
      expect(m.text).toBe(fold(s))
      expect(m.from).toHaveLength(m.text.length)
      expect(m.to).toHaveLength(m.text.length)
    }
  })
})

describe('what was typed', () => {
  it('reads words without quotes or closing punctuation, each once; eight at most look inside the posts', () => {
    expect(searchWords('  "Private Money"?  private ')).toEqual(['private', 'money'])
    expect(searchPhrase('"Private-Money"')).toBe('private money')
    expect(searchWords('a b c d e f g h i j')).toHaveLength(10)
    expect(searchPhrase('a b c d e f g h i j')).toBe('a b c d e f g h')
    expect(searchWords(' ?! & + ')).toEqual([])
    for (const q of ['(private money)', "'private money'", '\u2018private money\u2019', 'private money\u2026', '[private] + #money', '\u00abprivate money\u00bb', '@private, money.']) expect(searchPhrase(q)).toBe('private money')
    expect(searchWords("$NEAR c++ C# AT&T near's 5% 2.5")).toEqual(['$near', 'c++', 'c#', 'at&t', "near's", '5%', '2.5'])
    expect(() => encodeURIComponent(searchPhrase(`${'x'.repeat(199)}\u{1F680}`))).not.toThrow()
    expect(searchWords('x'.repeat(5000))[0]).toHaveLength(200)
  })
})

describe('wordAt', () => {
  it('matches from the start of a word', () => {
    expect(wordAt('a linear path near here', 'near')).toBe(14)
    expect(wordAt('linear', 'near')).toBe(-1)
    expect(wordAt('private', 'priv')).toBe(0)
    expect(wordAt('aim for ai', 'ai', 0, true)).toBe(8)
    expect(wordAt('我们的私人货币', '私人')).toBe(3)
    expect(wordAt('costs 5$near', '$near')).toBe(7)
  })
})

describe('findIn', () => {
  it('finds the exact phrase, across hyphens, case and accents, and marks the words as written', () => {
    const f = find(['Nothing here.', 'The rail for Private-Money is open.'], 'private money')!
    expect(f.phrase).toBe(true)
    expect(marked(f.parts)).toEqual(['Private-Money'])
    expect(f.parts.join('')).toBe('The rail for Private-Money is open.')
    expect(marked(find(['Un Café́ aquí'], 'cafe')!.parts)).toHaveLength(1)
  })

  it('finds the words apart, even in different paragraphs, and says it is not the phrase', () => {
    const f = find(['Money moves fast.', 'Keep it private.'], 'private money')!
    expect(f.phrase).toBe(false)
    expect(marked(f.parts)).toEqual(['Money'])
    const same = find(['Money that stays private.'], 'private money')!
    expect(marked(same.parts)).toEqual(['Money', 'private'])
  })

  it('needs every word, though the title or tags may have some of them', () => {
    expect(find(['Keep it private.'], 'private money')).toBeNull()
    expect(marked(find(['Keep it private.'], 'private money', 'Money at machine speed')!.parts)).toEqual(['private'])
    expect(find(['Nothing.'], 'private money', 'Private money')).toBeNull()   // found by its card, not inside
    expect(find(['A chain said so.'], 'ai')).toBeNull()
    expect(find([], 'near')).toBeNull()
    expect(find(['Keep it private.'], 'private ai', 'Blockchain')).toBeNull()
  })

  it('takes a short last word whole in a phrase too, so the passage is the right one', () => {
    const f = find(['NEAR aims to have more.', 'This is NEAR AI today.'], 'near ai')!
    expect(f.phrase).toBe(true)
    expect(marked(f.parts)).toEqual(['NEAR AI'])
    expect(find(['NEAR aims to have more.'], 'near ai')).toBeNull()
  })

  it('stays quick on one huge paragraph', () => {
    const b = [block(`${'word '.repeat(200_000)}private money`, 'transcript')], t = performance.now()
    expect(marked(findIn(b, '', ['private', 'money'], 'private money')!.parts)).toEqual(['private money'])
    expect(performance.now() - t).toBeLessThan(2000)   // it took 20 s and more before the fix
  })

  it('treats symbols as text', () => {
    for (const q of ['.*', '(a+)+$', '[', '\\', '%', '_', '<b>']) expect(() => find(['Plain text.'], q)).not.toThrow()
    expect(find(['Plain text.'], '.*')).toBeNull()
    expect(marked(find(['Use C++ (or Rust).'], 'c++')!.parts)).toEqual(['C++'])
  })
})

describe('snippet', () => {
  const long = `${'Lorem ipsum dolor sit amet. '.repeat(20)}Here is private money at last. ${'Sed do eiusmod tempor. '.repeat(20)}`
  it('keeps about 140 characters around the words, cut between words, with … where text is left out', () => {
    const p = snippet(long, ['private money']), s = p.join('')
    expect(marked(p)).toEqual(['private money'])
    expect(s.length).toBeLessThan(150)
    expect(s.startsWith('…')).toBe(true)
    expect(s.endsWith('…')).toBe(true)
    expect(long).toContain(s.slice(1, -1))
    expect(long.split(/\s+/)).toContain(s.slice(1).trim().split(/\s+/)[0])
  })

  it('marks the original\'s words after characters that fold to another length', () => {
    expect(marked(snippet('ﬁ İ é 🚀🚀 — “Café” privé', ['cafe', 'prive']))).toEqual(['Café', 'privé'])
    expect(marked(snippet(`${'🚀'.repeat(200)} private ${'🌕'.repeat(200)}`, ['private']))).toEqual(['private'])
    const s = snippet(`${'🚀'.repeat(200)}private${'🌕'.repeat(200)}`, ['private']).join('')
    expect(s.isWellFormed()).toBe(true)
  })

  it('always shows a match, even one longer than the snippet', () => {
    const w = 'x'.repeat(190)
    expect(marked(snippet(`before ${w} after`, [w]))).toEqual([w])
  })

  it('prefers the place with the most of the words', () => {
    const t = `Money first. ${'Filler words here. '.repeat(15)}Then money that is private.`
    expect(marked(snippet(t, ['private', 'money']))).toEqual(['money', 'private'])
  })
})

describe('htmlBlocks', () => {
  it('reads what a reader sees, a block at a time', () => {
    expect(htmlBlocks('<h2>Title</h2><p>One &amp; two&nbsp;three<br>four</p><ul><li>First</li><li><p>Second</p></li></ul><pre><code>let a = 1</code></pre>'))
      .toEqual(['Title', 'One & two three four', 'First', 'Second', 'let a = 1'])
  })
  it('keeps a word split by formatting whole', () => {
    expect(htmlBlocks('<p><b>pri</b>vate <em>mon</em><a href="/x">ey</a></p>')).toEqual(['private money'])
  })
  it('includes captions and footnotes, not addresses, alts, scripts or embeds', () => {
    expect(htmlBlocks('<p>Text<sup data-type="footnote" data-footnote="A note."></sup> goes on.</p><img src="/cms/secret.webp" alt="altword" title="A caption"><iframe src="https://x.test">inside</iframe><script>bad()</script><style>.a{}</style><a href="https://linkword.test">link</a>'))
      .toEqual(['Text goes on.', 'A caption', 'link', 'A note.'])
  })
  it('leaves out what the page does not show', () => {
    expect(htmlBlocks('<p>Text <img src="/a.webp" title="tooltip"> more</p><p><img src="/a.webp" title="First"><img src="/b.webp" title="Second"></p><figure><img src="/a.webp" title="t"><figcaption>Cap</figcaption></figure><img title="no source"><p hidden>hid</p><div data-type="embed-block">fallback</div>'))
      .toEqual(['Text more', 'First', 'Cap'])
    expect(htmlBlocks('<figure data-type="figures">loose<ul><li><strong>5</strong> <span>chains</span></li></ul><figcaption>Source</figcaption></figure>')).toEqual(['5 chains', 'Source'])
  })
  it('stands broken and very deep markup', () => {
    expect(htmlBlocks('<p>a <b>b<p>c')).toEqual(['a b', 'c'])
    expect(htmlBlocks(`${'<div>'.repeat(20000)}deep`)).toEqual(['deep'])
    expect(htmlBlocks('')).toEqual([])
  })
})

describe('joining the results', () => {
  const all = ['a', 'b', 'c', 'd'].map((s) => ({ id: `cms-${s}`, title: s }))
  const hit = (slug: string): Hit => ({ slug, in: 'text', parts: ['', slug, ''] })
  it('lists the ones found by their card first, then the server\'s order, each once, and no unknown slug', () => {
    const r = joinMatches(all, (p) => p.title === 'c' || p.title === 'b', [hit('d'), hit('gone'), hit('c'), hit('a'), hit('d')])
    expect(r.map((x) => x.post.title)).toEqual(['b', 'c', 'd', 'a'])
  })
  it('gives every post the server found its passage, a card\'s too; a card it did not find has none', () => {
    const r = joinMatches(all, (p) => p.title === 'c' || p.title === 'b', [hit('d'), hit('c'), hit('a')])
    expect(r.map((x) => [x.post.title, x.hit?.slug ?? null])).toEqual([['b', null], ['c', 'c'], ['d', 'd'], ['a', 'a']])
  })
  it('marks the searched words in a whole title, as a passage marks them, and leaves a title without them as it is', () => {
    expect(markWords('NEAR’s Private Shard: private by design', searchWords('private'))).toEqual(['NEAR’s ', 'Private', ' Shard: ', 'private', ' by design'])
    expect(markWords('Introducing NEAR AI Private Inference', searchWords('private ai'))).toEqual(['Introducing NEAR ', 'AI', ' ', 'Private', ' Inference'])
    expect(markWords('Chain Signatures', searchWords('ai'))).toEqual(['Chain Signatures'])   // not the "ai" in "chain"
    expect(markWords('Café Protocols', searchWords('cafe protocol'))).toEqual(['', 'Café', ' ', 'Protocol', 's'])
  })
  it('matches a card by its words as the server does: from a word\'s start, a short one whole', () => {
    const card = fold('Chain Signatures on NEAR Protocol · Near AI')
    expect(hasWords(card, searchWords('protocol'))).toBe(true)
    expect(hasWords(card, searchWords('ai'))).toBe(true)
    expect(hasWords(card, searchWords('sign near'))).toBe(true)
    expect(hasWords(fold('Chain Signatures'), searchWords('ai'))).toBe(false)   // not the "ai" in "chain"
    expect(hasWords(fold('Linear scaling'), searchWords('near'))).toBe(false)
    expect(hasWords(card, searchWords('protocol money'))).toBe(false)   // every word
  })
  it('reads only an answer in the right shape', () => {
    expect(parseHits({ hits: [hit('a'), { slug: 1 }, null, { slug: 'b', in: 'title', parts: [] }, { slug: 'c', in: 'text', parts: [1] }] })).toEqual([hit('a')])
    for (const bad of [null, undefined, 'x', {}, { hits: 'x' }, { error: 'no' }]) expect(parseHits(bad)).toBeNull()
  })
})
