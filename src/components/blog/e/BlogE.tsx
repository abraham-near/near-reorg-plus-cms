"use client";
/* eslint-disable @next/next/no-img-element */
// Blog index E (/blog; D221, rebuilt as the study's A2: D240–D244).
// The heading with a short line at its right; the lead post, always on screen (D242) unless a search is on; then the filters and a grid of cards.
//   - Types: All, Blog, Press, Watch as large words, one at a time, the chosen one in ink with the site's green dot sliding to it (as Go deeper's tabs).
//     Blog, Press and Watch only show while a live (CMS) post of that type exists; All always does.
//   - Search, at the row's right: every word in what a card shows, its title, source or tags (accents and case ignored; from a word's start, "ai" whole),
//     at once; then the posts that have the words in their text (excerpt included) or their video's transcript, asked of the server (/api/blog/search)
//     and listed after those. Every post the server found shows the passage that has them, a card found by its title too: each result shows why.
//     Kept in the URL (?q=) to share; "/" focuses it, Esc clears it. While a search is on, the lead is listed with the rest (shown only when it matches).
//   - Categories: pills under them, several at once (a post in any of them shows), × on a chosen pill, then Clear. The CMS's topic categories the live
//     posts carry, A to Z (Blog, Press and Watch are the type row's, not pills; live.ts). One row that scrolls sideways, swiped or dragged (Dec 9).
//   - Cards: the homepage's own (Go deeper, proof-deeper.css): cells of a ruled grid with + where the lines meet, the photo inset 24 px, the type and the
//     date under it, the title, the source, then the post's tags; a paper fill and the green dot on hover. Nine at a time, with Show more.
// Posts: the CMS's live ones first (components/blog/live.ts), each with its own photo, date, excerpt and tags; then data.ts's Go deeper items, in black
// and white (/images/blog/<id>.webp), with no dates of their own. Labels are /blog's (J's KIND): Blog, Press, Watch.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { BlogItem } from "@/components/blog/live";
import { Button } from "@/components/ui";
import { href, isExt, type FilterKey, type Type } from "@/components/v3/blog/data";
import { DEEPER_TAGS, tagKey } from "./tags";
import { fold, hasWords, joinMatches, markWords, MIN_INSIDE, parseHits, searchPhrase, searchWords, type Hit } from "@/lib/blog/search-text";
import { cmsImg } from "@/lib/media/cms-image";
import "./blog-e.css";

const STEP = 9;   // cards shown at first, and added by each Show more
const PAUSE_MS = 250, GIVE_UP_MS = 5000;   // the search inside the posts: asked after a pause in the typing, and given up on after 5 s
const NONE: BlogItem[] = [], NO_HITS: Hit[] = [], NO_WORDS: string[] = [];
const LABEL: Record<Type, string> = { read: "Blog", story: "Press", watch: "Watch" };
const TABS: { key: FilterKey; label: string }[] = [{ key: "all", label: "All" }, { key: "read", label: "Blog" }, { key: "story", label: "Press" }, { key: "watch", label: "Watch" }];
const FAILED = "Couldn’t search inside the posts just now.";
const plural = (n: number) => `${n} ${n === 1 ? "post" : "posts"}`;

/** a CMS post's own photo (null: none); a Go deeper item's black-and-white one */
const picOf = (p: BlogItem) => (p.pic === undefined ? `/images/blog/${p.id}.webp` : p.pic);
/** a CMS post's publish date, in UTC so the server and the browser agree */
const dateOf = (p: BlogItem) => (p.date ? new Date(p.date).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : null);
const linkOf = (p: BlogItem) => { const h = href(p); return isExt(h) ? { href: h, target: "_blank", rel: "noreferrer" } : { href: h }; };
/** a post's tags: the CMS's, or those read off a Go deeper item's title and source */
const tagsOf = (p: BlogItem) => p.tags ?? DEEPER_TAGS[p.id] ?? [];
/** a post's topic categories (the pills) */
const catsOf = (p: BlogItem) => p.cats ?? [];
/** the line under the title: a Go deeper item's source (a publication); none for the CMS's posts, whose author (NEAR) is not shown */
const srcOf = (p: BlogItem) => (p.id.startsWith("cms-") ? null : p.source);
/** what a search reads of a post's card: what the card shows (its title, source and tags), never its categories, excerpt or hidden author */
const textOf = (p: BlogItem) => fold([p.title, srcOf(p) ?? "", ...tagsOf(p)].join(" "));

/** a CMS photo comes 640 and 1280 px wide too (lib/media/cms-image.ts): a card a third of the page loads the small one */
const LEAD_SIZES = "(max-width: 640px) 100vw, (max-width: 1023px) 50vw, 58vw", CARD_SIZES = "(max-width: 640px) 100vw, (max-width: 1023px) 50vw, 34vw";
function Pic({ p, className = "", lazy, sizes = CARD_SIZES }: { p: BlogItem; className?: string; lazy?: boolean; sizes?: string }) {
  const src = picOf(p);
  return <span className={`be-pic ${className}`}>{src && <img src={src} {...cmsImg(src, sizes)} alt="" loading={lazy ? "lazy" : undefined} />}</span>;
}

/** `text` with the searched words in it marked (as a passage's), or as it is when there is no search */
function Marked({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  return <>{markWords(text, words).map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t))}</>;
}

/** the type, and the date when the post has one. `words`: a search is on, so the post's main category shows after its type, for context */
function Meta({ p, words }: { p: BlogItem; words?: string[] }) {
  const d = dateOf(p), cat = words?.length ? catsOf(p)[0] : undefined;
  return (
    <span className="be-meta">
      <span className="be-kind">
        <span className="be-type">{LABEL[p.type]}</span>
        {cat && <span className="be-cat"><span aria-hidden="true">·</span> <Marked text={cat} words={words!} /></span>}
      </span>
      {d && <time className="be-date" dateTime={p.date}>{d}</time>}
    </span>
  );
}

/** a post's tags, each once (the CMS's "Near AI" and "NEAR AI" are one); a search's words marked */
function Tags({ p, words = NO_WORDS }: { p: BlogItem; words?: string[] }) {
  const seen = new Map<string, string>();
  for (const t of tagsOf(p)) if (!seen.has(tagKey(t))) seen.set(tagKey(t), t);
  return seen.size ? <span className="be-ctags">{[...seen].map(([k, n]) => <span key={k}><Marked text={n} words={words} /></span>)}</span> : null;
}

/** why a post found by its content is listed: the passage, its words marked; on a video, that it is said in it */
function Passage({ hit }: { hit: Hit }) {
  if (!hit.parts.length) return null;
  return (
    <span className="be-hit">
      {hit.in === "transcript" ? <span className="be-hit__in">In the transcript<span className="sr-only">: </span></span> : <span className="sr-only">In the text: </span>}
      <span className="be-hit__x">{hit.parts.map((t, i) => (i % 2 ? <mark key={i}>{t}</mark> : t))}</span>
    </span>
  );
}

/**
 * The posts whose text or transcript has the words (`phrase`), from the server. Asked once the typing pauses; a new search, a cleared one or leaving
 * the page drops the one under way, and an answer counts only for the words it was asked with. `failed`: there is none to be had for these words.
 */
function useInside(phrase: string): { hits: Hit[]; pending: boolean; failed: boolean } {
  const [got, setGot] = useState<{ phrase: string; hits: Hit[] | null } | null>(null);
  const asked = phrase.length >= MIN_INSIDE, here = asked && got?.phrase === phrase;
  useEffect(() => {
    if (!asked || here) return;
    const stop = new AbortController();
    let left = false;
    let limit: number | undefined;
    const pause = window.setTimeout(async () => {
      limit = window.setTimeout(() => stop.abort(), GIVE_UP_MS);
      let hits: Hit[] | null = null;
      try {
        const res = await fetch(`/api/blog/search?q=${encodeURIComponent(phrase)}`, { signal: stop.signal });
        if (res.ok) hits = parseHits(await res.json());
      } catch { /* offline, too slow or not JSON: the posts found by title stay */ }
      window.clearTimeout(limit);
      if (!left) setGot({ phrase, hits });
    }, PAUSE_MS);
    return () => { left = true; window.clearTimeout(pause); window.clearTimeout(limit); stop.abort(); };
  }, [phrase, asked, here]);
  // a failure is forgotten once the words change, so typing them again asks again
  useEffect(() => () => setGot((g) => (g?.hits ? g : null)), [phrase]);
  return { hits: (here && got?.hits) || NO_HITS, pending: asked && !here, failed: here && !got?.hits };
}

/** a row that scrolls sideways: a finger swipes it natively; a mouse drags it (a drag past 5 px is not a click on the pill under it) */
function useDragScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let x0 = 0, s0 = 0, down = false, moved = false;
    const onDown = (e: PointerEvent) => { if (e.pointerType !== "mouse" || e.button !== 0 || el.scrollWidth <= el.clientWidth) return; down = true; moved = false; x0 = e.clientX; s0 = el.scrollLeft; };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) { moved = true; el.setPointerCapture(e.pointerId); el.dataset.drag = ""; }
      if (moved) el.scrollLeft = s0 - dx;
    };
    const onUp = () => { down = false; delete el.dataset.drag; };
    const onClick = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClick, true);
    return () => {
      el.removeEventListener("pointerdown", onDown); el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp); el.removeEventListener("pointercancel", onUp); el.removeEventListener("click", onClick, true);
    };
  }, []);
  return ref;
}

/** `live`: the CMS's published posts, listed before data.ts's */
export function BlogE({ live = NONE }: { live?: BlogItem[] }) {
  const all: BlogItem[] = live;   // the CMS's posts only: nothing hard-coded (Dec 3)
  const lead = all[0];
  // the pills: every topic category a live post carries, each once, A to Z
  const catNames = new Map<string, string>();
  for (const c of all.flatMap(catsOf)) if (!catNames.has(tagKey(c))) catNames.set(tagKey(c), c);   // the first-listed spelling
  const cats = [...catNames.values()].sort((a, b) => a.localeCompare(b));
  const pillsRef = useDragScroll<HTMLDivElement>();
  // a type's tab shows only while a live post has that type; a chosen tab that went away falls back to All
  const liveTypes = new Set(live.map((p) => p.type));
  const tabs = TABS.filter((t) => t.key === "all" || liveTypes.has(t.key));
  const [chosenTab, setTab] = useState<FilterKey>("all");
  const tab = tabs.some((t) => t.key === chosenTab) ? chosenTab : "all";
  const [picked, setPicked] = useState<string[]>([]);   // category keys
  const [shown, setShown] = useState(STEP);
  const [q, setQ] = useState("");
  const on = new Set(picked);
  const words = searchWords(q);
  const searching = words.length > 0;
  const { hits, pending, failed } = useInside(searchPhrase(q));
  // the lead stays on screen whatever type or tag is chosen (D242): those narrow the grid under it. A search lists it with the rest.
  // Both lists of results, the ones found by their card and the ones found inside, narrow the same way.
  const matches = (p: BlogItem) => (tab === "all" || p.type === tab) && (!on.size || catsOf(p).some((c) => on.has(tagKey(c))));
  const list: { post: BlogItem; hit?: Hit }[] = searching
    ? joinMatches(all, (p) => hasWords(textOf(p), words), hits).filter((r) => matches(r.post))
    : all.filter((p) => p !== lead && matches(p)).map((post) => ({ post }));
  const leadMatches = !searching && !!lead && matches(lead);
  const chosen = cats.filter((c) => on.has(tagKey(c))).join(" or ");
  const pickTab = (k: FilterKey) => { setTab(k); setShown(STEP); };
  const toggle = (k: string) => { setShown(STEP); setPicked((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k])); };
  const clear = () => { setShown(STEP); setPicked([]); };

  // the search: read from the URL once (?q=, a shared link), written back as it changes (replaceState: no history entry per letter)
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const from = new URLSearchParams(window.location.search).get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the URL is only readable in the browser
    if (from) setQ(from.slice(0, 200));
  }, []);
  const search = (v: string) => {
    setQ(v);
    setShown(STEP);
    const url = new URL(window.location.href);
    if (v.trim()) url.searchParams.set("q", v.trim()); else url.searchParams.delete("q");
    window.history.replaceState(window.history.state, "", url);
  };
  // "/" focuses the search (not while typing in a field)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // the dot's place: the chosen word's left edge, read after layout (and again once the fonts are in, and on resize); hidden until then
  const rowRef = useRef<HTMLDivElement>(null);
  const [dotX, setDotX] = useState<number | null>(null);
  useLayoutEffect(() => {
    const place = () => { const b = rowRef.current?.querySelector<HTMLElement>(`[data-key="${tab}"]`); if (b) setDotX(b.offsetLeft); };
    place();
    let live = true;
    document.fonts?.ready.then(() => { if (live) place(); });
    window.addEventListener("resize", place);
    return () => { live = false; window.removeEventListener("resize", place); };
  }, [tab]);

  return (
    <div className="bl be">
      <header className="be-head">
        <h1 className="be-h1"><span className="accent">News</span> from NEAR</h1>
        <p className="be-aside">Customer stories from teams building with NEAR, reads on the agent economy and talks from Inside NEAR.</p>
      </header>

      {lead && !searching && (
        <a className="be-lead" {...linkOf(lead)}>
          <Pic p={lead} className="be-lead__pic" sizes={LEAD_SIZES} />
          <span className="be-lead__text">
            <Meta p={lead} />
            <h2 className="be-lead__title">{lead.title}</h2>
            {lead.excerpt && <span className="be-lead__x">{lead.excerpt}</span>}
            {srcOf(lead) && <span className="be-src">{srcOf(lead)}</span>}
            <Tags p={lead} />
          </span>
        </a>
      )}

      <div className="be-filters">
        <div className="be-types">
          <div className="be-types__row" role="group" aria-label="Show posts by type" ref={rowRef} style={dotX === null ? undefined : ({ "--dot-x": `${dotX}px` } as React.CSSProperties)}>
            <span className="be-types__dot" aria-hidden="true" data-ready={dotX === null ? undefined : ""} />
            {tabs.map((t) => (
              <button key={t.key} type="button" className="be-tb" data-key={t.key} aria-pressed={tab === t.key} onClick={() => pickTab(t.key)}>{t.label}</button>
            ))}
          </div>
          <div className="be-side">
            <label className="be-search">
              <span className="sr-only">Search the blog</span>
              <svg className="be-search__ic" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="4.75" /><path d="m10.5 10.5 3.5 3.5" /></svg>
              <input ref={searchRef} type="search" className="be-search__in" placeholder="Search posts" value={q} maxLength={200} autoComplete="off" spellCheck={false}
                aria-keyshortcuts="/" onChange={(e) => search(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape" && q) { e.preventDefault(); search(""); } }} />
              {q ? <button type="button" className="be-search__x" onClick={() => { search(""); searchRef.current?.focus(); }} aria-label="Clear the search">×</button>
                : <kbd className="be-search__k" aria-hidden="true">/</kbd>}
            </label>
            <p className="be-n" aria-hidden="true">{pending ? (list.length ? `${plural(list.length)}…` : "Searching…") : plural(list.length)}</p>
            {/* said once, when the search is over: the count above changes twice */}
            <p className="sr-only" role="status">{pending ? "" : `${plural(list.length)}${failed ? `. ${FAILED}` : ""}`}</p>
          </div>
        </div>
        {cats.length > 0 && <div className="be-tags" role="group" aria-label="Show posts by category" ref={pillsRef}>
          {cats.map((t) => {
            const k = tagKey(t), sel = on.has(k);
            return (
              <button key={k} type="button" className="be-pill" aria-pressed={sel} onClick={() => toggle(k)}>
                {t}{sel && <span className="be-pill__x" aria-hidden="true">×</span>}
              </button>
            );
          })}
          {on.size > 0 && <button type="button" className="be-clear" onClick={clear}>Clear</button>}
        </div>}
      </div>

      {list.length > 0 ? (
        <ul className="be-grid">
          {list.slice(0, shown).map(({ post: p, hit }) => (
            <li key={p.id} className="be-cell">
              <a className="be-card" {...linkOf(p)}>
                <Pic p={p} lazy />
                <Meta p={p} words={words} />
                <h3 className="be-card__title"><Marked text={p.title} words={words} /></h3>
                {srcOf(p) && <span className="be-src">{srcOf(p)}</span>}
                {hit && <Passage hit={hit} />}
                <Tags p={p} words={words} />
              </a>
            </li>
          ))}
        </ul>
      ) : pending ? (
        <p className="be-empty" data-busy="">Searching inside posts and transcripts…</p>
      ) : (
        // nothing in the grid: say so, minding the lead above when it matches what is chosen (it stays on screen, D242)
        <p className="be-empty">
          {searching
            ? `No ${tab === "all" ? "" : `${LABEL[tab]} `}posts${on.size ? ` on ${chosen}` : ""} match “${q.trim()}”.${failed ? ` ${FAILED}` : ""}`
            : leadMatches
              ? `The post above is the only ${tab === "all" ? "" : `${LABEL[tab]} `}post${on.size ? ` on ${chosen}` : ""} so far.`
              : `No ${tab === "all" ? "" : `${LABEL[tab]} `}posts${on.size ? ` on ${chosen}` : ""} yet.`}
          {searching && <>{" "}<button type="button" className="be-clear" onClick={() => search("")}>Clear the search</button></>}
          {on.size > 0 && <>{" "}<button type="button" className="be-clear" onClick={clear}>Clear categories</button></>}
        </p>
      )}
      {list.length > 0 && (pending || failed) && <p className="be-note">{pending ? "Searching inside posts and transcripts…" : FAILED}</p>}
      {list.length > shown && (
        <div className="be-more"><Button variant="secondary" icon="none" onClick={() => setShown((n) => n + STEP)}>Show more <span aria-hidden="true">+</span></Button></div>
      )}
    </div>
  );
}
