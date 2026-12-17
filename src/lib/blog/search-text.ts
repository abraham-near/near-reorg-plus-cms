// The blog search's rules, pure and shared by the index in the browser (components/blog/e/BlogE.tsx) and the server's search inside posts
// (lib/blog/search.ts): how text is compared, what counts as a match, the snippet a card shows, and how the two lists of results are joined.
// Nothing here builds a regular expression from what someone typed.

/** the words the search inside the posts reads at most, and the shortest search that looks inside the posts */
export const MAX_WORDS = 8, MIN_INSIDE = 2;

const MARKS = /[\u0300-\u036f]/g;
const INVISIBLE = /[\u00ad\u200b-\u200d\u2060\ufeff]/g;   // soft hyphen, zero-width characters
const GAP = /[\s\u2010-\u2015\u2212-]+/g;   // spaces of every kind, hyphens and dashes
const LETTER = /[\p{L}\p{N}]/u;
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;   // written without spaces between words

const simplify = (s: string) => s.normalize("NFD").replace(MARKS, "").toLowerCase().replace(MARKS, "").replace(/\u03c2/g, "\u03c3")
  .replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(INVISIBLE, "");

/** text as a search compares it: lower case, no accents, straight quotes; hyphens, dashes and any run of spaces are one space ("Café" is "cafe", "cross-chain" is "cross chain") */
export const fold = (s: string) => simplify(s).replace(GAP, " ");

/** fold, remembering where each of its characters came from in `s`: `from[i]`–`to[i]` (folding changes a text's length, so its positions are not the original's) */
export function foldWithMap(s: string): { text: string; from: number[]; to: number[] } {
  let text = "", at = 0, gap = false;   // gap: the last one is a space (asking `text` itself, as it grows, costs its whole length each time)
  const from: number[] = [], to: number[] = [];
  for (const ch of s) {
    const end = at + ch.length;
    for (const unit of simplify(ch).replace(GAP, " ").split("")) {
      if (unit === " " && gap) { to[to.length - 1] = end; continue; }
      text += unit; from.push(at); to.push(end); gap = unit === " ";
    }
    // an accent typed apart from its letter belongs to it
    if (to.length && /^[\u0300-\u036f]$/.test(ch)) to[to.length - 1] = end;
    at = end;
  }
  return { text, from, to };
}

/** at most 200 characters, never half an emoji; a word keeps the symbols that are part of it ("$near", "c++", "at&t"), and a lone symbol is not one */
const typed = (q: string) => fold(q.slice(0, 200).replace(/[\uD800-\uDBFF]$/, "")).split(/[ "]/)
  .map((w) => w.replace(/^[^\p{L}\p{N}$]+/u, "").replace(/[^\p{L}\p{N}\p{M}+#%]+$/u, "")).filter((w) => LETTER.test(w));

/** a search's words, folded, each once: the punctuation around a word is not part of it */
export function searchWords(q: string): string[] {
  return [...new Set(typed(q))];
}

/** what is looked for inside the posts: the first words in the order typed, repeats kept. Also one search's name */
export const searchPhrase = (q: string) => typed(q).slice(0, MAX_WORDS).join(" ");

/**
 * where `needle` next starts a word in `hay` (both folded), from `at` on; -1 = nowhere. "near" is not in "linear", "priv" is in "private".
 * `whole`: it must end the word too. Scripts without spaces between words, and a needle that starts with a symbol, match anywhere.
 */
export function wordAt(hay: string, needle: string, at = 0, whole = false): number {
  const first = String.fromCodePoint(needle.codePointAt(0) ?? 32);
  const anywhere = !LETTER.test(first) || UNSPACED.test(first);
  for (let i = hay.indexOf(needle, at); i >= 0; i = hay.indexOf(needle, i + 1)) {
    const starts = anywhere || i === 0 || !LETTER.test(hay[i - 1]);
    const after = hay[i + needle.length];
    if (starts && (!whole || anywhere || after === undefined || !LETTER.test(after))) return i;
  }
  return -1;
}
/** a word (or a phrase's last one) of one or two letters ("ai", "l2") counts only whole: "ai" is not "aim", nor "near ai" "near aims" */
const findWord = (hay: string, w: string, at = 0) => wordAt(hay, w, at, w.length - w.lastIndexOf(" ") - 1 <= 2);

/** a post's readable text as the server keeps it: each block (a paragraph, a heading, a list item…) as written and folded */
export type Block = { raw: string; folded: string; in: "text" | "transcript" };
export const block = (raw: string, where: Block["in"]): Block => ({ raw, folded: fold(raw), in: where });

/** one post found by its content. `parts`: the snippet, in turns plain and marked (the odd ones are the words found) */
export type Hit = { slug: string; in: "text" | "transcript"; parts: string[] };
/** `phrase`: the words are together, in the order typed */
export type Found = { phrase: boolean; in: Hit["in"]; parts: string[] };

/**
 * A search inside one post: the exact phrase in one of its blocks, or else every word somewhere in the post (`meta`, its folded title and tags,
 * what its card shows, counts for the words missing inside), with at least one inside. null = not found.
 */
export function findIn(blocks: Block[], meta: string, words: string[], phrase: string): Found | null {
  if (!words.length) return null;
  if (words.length > 1) {
    const b = blocks.find((x) => findWord(x.folded, phrase) >= 0);
    if (b) return { phrase: true, in: b.in, parts: snippet(b.raw, [phrase]) };
  }
  let best: Block | null = null, most = 0;
  const seen = new Set<string>();
  for (const b of blocks) {
    let n = 0;
    for (const w of words) if (findWord(b.folded, w) >= 0) { n++; seen.add(w); }
    if (n > most) { most = n; best = b; }
  }
  if (!best || !words.every((w) => seen.has(w) || findWord(meta, w) >= 0)) return null;
  return { phrase: words.length === 1, in: best.in, parts: snippet(best.raw, words) };
}

const BEFORE = 40, LENGTH = 140;

type Mark = { a: number; b: number; w: string };
/** where the needles (folded) are in `raw`, in its own positions, first first (folding changes a text's length) */
function marksIn(raw: string, needles: string[]): Mark[] {
  const { text, from, to } = foldWithMap(raw);
  const marks: Mark[] = [];
  for (const w of needles) {
    for (let i = findWord(text, w); i >= 0; i = findWord(text, w, i + w.length)) marks.push({ a: from[i], b: to[i + w.length - 1], w });
  }
  return marks.sort((x, y) => x.a - y.a || y.b - x.b);
}

/** `raw` whole, in turns plain and marked (the odd parts are the words found), as a snippet's parts; [raw] when none is in it */
export function markWords(raw: string, words: string[]): string[] {
  const parts: string[] = [];
  let at = 0;
  for (const m of marksIn(raw, words)) {
    if (m.a < at) continue;   // inside one already marked
    parts.push(raw.slice(at, m.a), raw.slice(m.a, m.b));
    at = m.b;
  }
  parts.push(raw.slice(at));
  return parts;
}

/** about 140 characters of `raw` around the needles (folded), cut at words, with every needle in it marked */
export function snippet(raw: string, needles: string[]): string[] {
  const marks = marksIn(raw, needles);
  if (!marks.length) return [];
  // start at the mark with the most different needles close after it
  let start = marks[0], most = 0;
  marks.forEach((m, i) => {
    const near = new Set<string>();
    for (let j = i; j < marks.length && marks[j].b <= m.a + LENGTH - BEFORE; j++) near.add(marks[j].w);
    if (near.size > most) { most = near.size; start = m; }
  });

  let a = Math.max(0, start.a - BEFORE), b = Math.min(raw.length, Math.max(a + LENGTH, start.b));
  if (a > 0) { const gap = raw.slice(a, start.a).search(/\s/); a = gap >= 0 ? a + gap : start.a; }
  if (b < raw.length) { const gap = raw.slice(start.b, b + 1).search(/\s\S*$/); if (gap >= 0) b = start.b + gap; }
  // never half an emoji
  if (/[\uDC00-\uDFFF]/.test(raw[a] ?? "") && a > 0) a--;
  if (/[\uDC00-\uDFFF]/.test(raw[b] ?? "")) b++;

  const parts: string[] = [];
  let at = a;
  for (const m of marks) {
    if (m.a < at || m.b > b) continue;
    parts.push(raw.slice(at, m.a), raw.slice(m.a, m.b));
    at = m.b;
  }
  parts.push(raw.slice(at, b));
  parts[0] = (a > 0 ? "…" : "") + parts[0].trimStart();
  parts[parts.length - 1] = parts[parts.length - 1].trimEnd() + (b < raw.length ? "…" : "");
  return parts;
}

/** the server's answer, checked; null when it is not one */
export function parseHits(body: unknown): Hit[] | null {
  const hits = (body as { hits?: unknown } | null)?.hits;
  if (!Array.isArray(hits)) return null;
  return hits.filter((h): h is Hit => !!h && typeof h.slug === "string" && (h.in === "text" || h.in === "transcript")
    && Array.isArray(h.parts) && h.parts.every((p: unknown) => typeof p === "string"));
}

/** every word in `hay` (folded) as `findIn` reads one: from a word's start, a short one whole. How a card is matched, by what it shows */
export const hasWords = (hay: string, words: string[]) => words.every((w) => findWord(hay, w) >= 0);

/**
 * the results: the posts found by their own card (what it shows: title, tags…) in their order, then those found only inside, in the server's order.
 * Every one the server found carries its passage, a card's too, so each result shows why it is listed.
 */
export function joinMatches<T extends { id: string }>(all: T[], byCard: (p: T) => boolean, hits: Hit[]): { post: T; hit?: Hit }[] {
  const found = all.filter(byCard), shown = new Set(found.map((p) => p.id)), byId = new Map(all.map((p) => [p.id, p]));
  const hitOf = new Map<string, Hit>();
  for (const hit of hits) if (!hitOf.has(`cms-${hit.slug}`)) hitOf.set(`cms-${hit.slug}`, hit);
  const inside: { post: T; hit?: Hit }[] = [];
  for (const [id, hit] of hitOf) {
    const post = byId.get(id);
    if (post && !shown.has(post.id)) { shown.add(post.id); inside.push({ post, hit }); }
  }
  return [...found.map((post) => ({ post, hit: hitOf.get(post.id) })), ...inside];
}
