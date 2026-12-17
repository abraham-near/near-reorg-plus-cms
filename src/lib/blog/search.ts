import "server-only";
// The blog index's search inside the posts: their text and, on video posts, the transcript. GET /api/blog/search asks it.
// Every live PUBLIC post's plain text is kept in this process (a few MB for some hundreds of posts) and read through on each search, a few ms.
// It does not use the site's cached reads (posts.ts): the CMS expires those with stale-while-revalidate, so the first search after a post is taken
// down could still quote it. Here the list of live posts is read from the database at most LIST_MS ago, and only those posts are searched.
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { htmlBlocks } from "./search-html";
import { block, findIn, fold, MIN_INSIDE, searchPhrase, searchWords, type Block, type Hit } from "./search-text";
import { cleanTakeaways } from "./takeaways";
import { transcriptParagraphs } from "./transcript";
import { safeVideo } from "./video";

const LIST_MS = 15_000;       // how old the list of live posts may be: a post taken down is out of the results by then
const TEXT_MS = 3_600_000;    // every text is read again after this, for a change that did not touch the post's updatedAt
const HUNG_MS = 20_000;       // a read still going after this is given up on by the next search
const BATCH = 60;             // posts read and parsed at a time, so a first search does not hold the server

type Doc = { updatedAt: number; blocks: Block[]; transcript: Block[] };
type Entry = { slug: string; meta: string; blocks: Block[] };

// the same rule as posts.ts: PUBLISHED, its date has come (or none), and PUBLIC
const listed = (now: Date): Prisma.PostWhereInput => ({ status: "PUBLISHED", visibility: "PUBLIC", OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] });

let docs = new Map<string, Doc>();
let docsAt = 0;
let index: { at: number; done: boolean; entries: Promise<Entry[]> } | null = null;

async function readDocs(ids: string[], now: Date): Promise<Map<string, Doc>> {
  const out = new Map<string, Doc>();
  for (let i = 0; i < ids.length; i += BATCH) {
    const rows = await db.post.findMany({
      where: { ...listed(now), id: { in: ids.slice(i, i + BATCH) } },
      select: { id: true, updatedAt: true, excerpt: true, body: true, takeaways: true, transcript: true },
    });
    for (const r of rows) {
      out.set(r.id, {
        updatedAt: r.updatedAt.getTime(),
        // the excerpt is the post's dek, shown at its top: read as its first lines, so a match there shows its passage
        blocks: [...(r.excerpt?.trim() ? [r.excerpt.trim()] : []), ...cleanTakeaways(r.takeaways), ...htmlBlocks(r.body)].map((t) => block(t, "text")),
        transcript: transcriptParagraphs(r.transcript).map((t) => block(t, "transcript")),
      });
    }
  }
  return out;
}

async function build(): Promise<Entry[]> {
  const now = new Date();
  const posts = await db.post.findMany({
    where: listed(now), orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
    select: {
      id: true, slug: true, updatedAt: true, title: true, video: true, tags: { select: { name: true } },
    },
  });
  // a transcript counts only where the post's page shows it: a video that plays (an uploaded one still in the library; posts.ts videoOf)
  const videos = new Map(posts.map((p) => [p.id, safeVideo(p.video)]));
  const files = [...videos.values()].flatMap((v) => (v?.kind === "file" ? [v.src] : []));
  const there = new Set(files.length ? (await db.media.findMany({ where: { url: { in: files } }, select: { url: true } })).map((m) => m.url) : []);
  const plays = (id: string) => { const v = videos.get(id); return !!v && (v.kind === "embed" || there.has(v.src)); };

  const old = Date.now() - docsAt > TEXT_MS ? new Map<string, Doc>() : docs;
  const read = await readDocs(posts.filter((p) => old.get(p.id)?.updatedAt !== p.updatedAt.getTime()).map((p) => p.id), now);
  const next = new Map<string, Doc>();
  for (const p of posts) { const d = read.get(p.id) ?? (old.get(p.id)?.updatedAt === p.updatedAt.getTime() ? old.get(p.id) : undefined); if (d) next.set(p.id, d); }
  if (old !== docs) docsAt = now.getTime();
  docs = next;

  return posts.flatMap((p) => {
    const d = next.get(p.id);   // none: taken down between the two reads
    if (!d) return [];
    return [{
      slug: p.slug,
      // what the post's card shows (its title and tags): not its categories, which no card shows (the category pills list those)
      meta: fold([p.title, ...p.tags.map((t) => t.name)].join(" ")),
      blocks: plays(p.id) ? [...d.transcript, ...d.blocks] : d.blocks,
    }];
  });
}

/** the live posts' texts; searches at the same time share one read, and a failed one is not kept */
function read() {
  if (index && Date.now() - index.at < (index.done ? LIST_MS : HUNG_MS)) return index;
  const mine = { at: Date.now(), done: false, entries: build() };
  index = mine;
  mine.entries.then(() => { mine.done = true; }, () => { if (index === mine) index = null; });
  return mine;
}

/** the same, never older than LIST_MS: a read that took longer than that is checked again (quick: the texts are in by then) */
async function entries(): Promise<Entry[]> {
  for (let tries = 0; tries < 2; tries++) {
    const r = read(), list = await r.entries;
    if (Date.now() - r.at < LIST_MS) return list;
  }
  throw new Error("the posts take too long to read");
}

/** the live PUBLIC posts whose text or transcript has what was typed: the exact phrase first, then all its words apart; newest first in each */
export async function searchPosts(q: string): Promise<Hit[]> {
  const phrase = searchPhrase(q), words = searchWords(phrase);
  if (phrase.length < MIN_INSIDE) return [];
  const together: Hit[] = [], apart: Hit[] = [];
  for (const e of await entries()) {
    const f = findIn(e.blocks, e.meta, words, phrase);
    if (f) (f.phrase ? together : apart).push({ slug: e.slug, in: f.in, parts: f.parts });
  }
  return [...together, ...apart];
}

/** tests only: forget everything read */
export function resetSearch() { docs = new Map(); docsAt = 0; index = null; }
