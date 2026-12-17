"use client";
// Post V · Video. A video post (the CMS's Format: Video) on Post A's ruled grid, kept simple: the title row, the facts row (author, date, where it plays,
// share), the video edge to edge in its own row, then the text that goes with it (optional) in one centred column, and the same foot as A: tags, the
// author and three more posts as the index's cards. The video is either an uploaded MP4/WebM (<video>, the cover as its poster) or a YouTube/Vimeo player
// (<iframe>); both only as lib/blog/video.ts rebuilt them. Nothing autoplays. Motion: A's (grid.ts + the title word by word + the body's blocks).
// The video row is not a [data-ph] photo, so grid.ts's drift never moves the player. With a transcript (when the CMS has one), the row splits
// 8 + 4 like the facts row above it: the video under Published and Watch, the transcript under Share, as tall as the video and scrolling inside
// itself; the text below keeps the split (the body on the left, the key takeaways under Share). Under 1100px it all stacks again and the
// transcript is a closed <details> under the video (Transcript.tsx). Either way the whole text is in the HTML for search engines and AI assistants.
import { useRef, useState } from "react";
import { SplitText } from "gsap/SplitText";
import { useScrollMotion, type MotionCtx } from "@/lib/motion/scroll";
import { autoplaySrc, youtubeFacade } from "@/lib/blog/youtube";
import type { Video } from "@/lib/blog/video";
import { TextLink } from "@/components/ui";
import { mountGrid } from "../../blog/grid";
import type { Article } from "../article";
import { Body, Footnotes, MoreCard, Share, Tags, htmlNotes } from "../Body";
import { useReveal } from "../hooks";
import { Transcript } from "./Transcript";
import "../post.css";
import "../a/post-a.css";
import "./post-v.css";

function mount(root: HTMLElement, ctx: MotionCtx) {
  const grid = mountGrid(root, ctx);
  let split: SplitText | null = null;
  const h = root.querySelector<HTMLElement>(".pa-h1");
  if (h && !ctx.reduced) {
    ctx.gsap.registerPlugin(SplitText);
    split = SplitText.create(h, { type: "words", wordsClass: "pa-w" });
    ctx.gsap.from(split.words, { yPercent: 40, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.045, delay: 0.1 });
  }
  return () => { split?.revert(); grid.dispose(); };
}

const source = (v: Video) => (v.kind === "file" ? "Video" : v.src.includes("vimeo") ? "Vimeo" : "YouTube");

export function Player({ video, title, poster }: { video: Video; title: string; poster?: string }) {
  // a YouTube video waits as its thumbnail (the cover when the post has one) until the reader presses play (lib/blog/youtube.ts)
  const yt = video.kind === "embed" ? youtubeFacade(video.src) : null;
  const [playing, setPlaying] = useState(false);
  const frame = (src: string) => <iframe src={src} title={title} loading="lazy" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"
    sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
    allow="autoplay; fullscreen; picture-in-picture; encrypted-media" />;
  return (
    <div className="pb-embed pv-player">
      {video.kind === "file"
        ? <video src={video.src} poster={poster} controls playsInline preload="metadata" aria-label={title} />
        : yt && !playing
          ? <a className="pb-yt" href={yt.watch} target="_blank" rel="noopener noreferrer" aria-label={`Play: ${title}`}
              onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; e.preventDefault(); setPlaying(true); }}>
              <img className="pb-yt__img" src={poster ?? yt.thumb} alt="" decoding="async" fetchPriority="high" />
              <span className="pb-yt__btn" aria-hidden="true" />
            </a>
          : frame(yt ? autoplaySrc(yt.player) : video.src)}
    </div>
  );
}

function Keys({ items }: { items: string[] }) {
  return (
    <aside className="pa-keys" data-reveal="">
      <p className="pa-keys__h t-label">Key takeaways</p>
      <ul>{items.map((t) => <li key={t}>{t}</li>)}</ul>
    </aside>
  );
}

export function PostV({ article: A }: { article: Article }) {
  const ref = useRef<HTMLDivElement>(null), art = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mount);
  useReveal(art);
  const text = "html" in A.body ? A.body.html.trim() !== "" : A.body.blocks.length > 0;
  const keys = A.takeaways.length > 0;
  const read = text || keys;
  // with a transcript, the video and its transcript share one row (8 + 4, under the facts row's columns) and the text below keeps that split
  const side = !!A.video && !!A.transcript && A.transcript.length > 0;

  return (
    <div ref={ref} className="bl pst pst-a pst-v">
      <article aria-labelledby="pa-t">
        <header>
          <div className="bl-row pa-head pv-head" data-row="" data-start="" data-no-x="">
            <div className="bl-cell pa-title">
              <h1 id="pa-t" className="pa-h1">{A.title}</h1>
            </div>
            <div className="bl-cell pa-dek">
              {A.dek && <p className="bl-lede" data-rv="">{A.dek}</p>}
            </div>
          </div>
          <div className="bl-row pa-facts" data-row="">
            <div className="bl-cell pa-fact" data-rv=""><span className="pa-fact__l">Published</span><time className="pa-fact__v" dateTime={A.dateIso}>{A.date}</time></div>
            <div className="bl-cell pa-fact" data-rv=""><span className="pa-fact__l">Watch</span><span className="pa-fact__v">{A.video ? source(A.video) : "Video"}</span></div>
            <div className="bl-cell pa-fact pa-fact--share" data-rv=""><Share title={A.title} /></div>
          </div>
          {A.video && (
            <div className={`bl-row pa-hero${side ? " pv-media" : ""}`} data-row="">
              <div className="bl-cell pa-hero__cell">
                <Player video={A.video} title={A.title} poster={A.hero?.src} />
              </div>
              {side && (
                <div className="bl-cell pv-tr-cell">
                  <Transcript paragraphs={A.transcript!} sync={A.video.kind === "file" ? A.transcriptSync : null} />
                </div>
              )}
            </div>
          )}
        </header>

        {read && (side ? (
          <div ref={art} className="bl-row pv-read pv-read--split" data-row="">
            <div className="bl-cell pa-main pv-main">
              {text && <Body article={A} notes="foot" />}
              {htmlNotes(A) && <Footnotes article={A} />}
            </div>
            <div className={`bl-cell pv-aside${keys ? "" : " pv-aside--empty"}`} aria-hidden={keys ? undefined : true}>{keys && <Keys items={A.takeaways} />}</div>
          </div>
        ) : (
          <div className="bl-row pv-read" data-row="">
            <div ref={art} className="bl-cell pa-main pv-main">
              {keys && <Keys items={A.takeaways} />}
              {text && <Body article={A} notes="foot" />}
              {htmlNotes(A) && <Footnotes article={A} />}
            </div>
          </div>
        ))}

        {/* the closing Share only after text: with nothing between, the facts row's Share is right above it */}
        {(read || A.tags.length > 0) && (
          <footer>
            <div className={`bl-row pa-end${read ? "" : " pv-end--tags"}`} data-row="">
              <div className="bl-cell pa-end__tags" data-rv=""><Tags article={A} /></div>
              {read && <div className="bl-cell pa-end__share" data-rv=""><Share title={A.title} /></div>}
            </div>
          </footer>
        )}
      </article>

      {A.more.length > 0 && <section aria-labelledby="pa-more-t">
        <div className="bl-row pa-more-h" data-row="">
          <div className="bl-cell pa-more-h__cell">
            <h2 id="pa-more-t" className="pa-more-t" data-rv="">Keep watching and reading</h2>
            <TextLink href={A.blogHref} data-rv="">All posts</TextLink>
          </div>
        </div>
        <div className="bl-row bl-row--end pa-more" data-row="">
          {A.more.map((p, j) => <div key={p.key} className="bl-cell pa-more__cell"><MoreCard p={p} j={j} /></div>)}
          {Array.from({ length: (3 - (A.more.length % 3)) % 3 }, (_, k) => <div key={`e${k}`} className="bl-cell pa-more__cell pa-more__cell--empty" aria-hidden="true" />)}
        </div>
      </section>}
    </div>
  );
}
