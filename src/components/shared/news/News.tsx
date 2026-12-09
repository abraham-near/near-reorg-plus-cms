import type { ReactNode } from "react";
import { MediaList } from "@/components/ui";
import "./news.css";

// News from NEAR, the one shape on every page that shows the blog's newest posts (the homepage, Protocol, Chain Abstraction, Quantum Security; Dec 9):
// the shared MediaList with the first two posts as covers (16:9, then 1:1, the same height) and the rest as its items, as many as fit whole beside the
// covers (fit). The covers keep the homepage's markup and look (v3/proof-deeper/proof-deeper.css: l-feat); ./news.css holds the shape at each width.
//   posts      newest first; the first `covers` become covers (1 or 2), the rest the list
//   rowProps   the homepage's filter panels (role tabpanel, data-key, inert …), passed to the row
export type NewsPost = {
  href: string; title: string; kicker: string; meta?: string; img?: string | null; icon?: string; note?: ReactNode; play?: boolean;
  /** srcSet / sizes for a cover (the homepage's 960 / 1600 cuts) */
  srcSet?: string; sizes?: string;
};

const isExt = (h: string) => /^https?:/.test(h);

/** a cover: the photo in its cell with air on three sides, the kicker, the title, the date; the whole cover one link */
export function NewsCover({ p, i }: { p: NewsPost; i: number }) {
  return (
    <article className={`l-feat news__cover news__cover--${i ? "b" : "a"}`}>
      <a className="l-feat__a" href={p.href} {...(isExt(p.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
        <div className="l-ph l-feat__ph" data-ph="">
          {/* eslint-disable-next-line @next/next/no-img-element -- the covers as the homepage's own markup (lazy, decoded off the main thread) */}
          {p.img && <img className="l-img" src={p.img} srcSet={p.srcSet} sizes={p.sizes} alt="" loading="lazy" decoding="async" />}
        </div>
        {p.play && <span className="l-play" aria-hidden="true"><i data-icon="play" /></span>}
        <span className="l-feat__body">
          <span className="l-meta t-label">{p.kicker}</span>
          <span className="l-feat__t">{p.title}{isExt(p.href) && <span className="sr-only"> (opens in a new tab)</span>}</span>
          {p.meta && <span className="l-feat__src">{p.meta}</span>}
        </span>
      </a>
      {p.note && <p className="l-feat__note">{p.note}</p>}
    </article>
  );
}

export function News({ posts, covers = 2, label = "More posts", className, rowProps, empty }:
  { posts: readonly NewsPost[]; covers?: 1 | 2; label?: string; className?: string; rowProps?: Record<string, unknown>; empty?: ReactNode }) {
  const cov = posts.slice(0, covers), rest = posts.slice(covers);
  return (
    <MediaList fit label={label} rowProps={rowProps} empty={empty} cols={cov.length > 1 ? "5fr 3fr 4fr" : "8fr 4fr"}
      className={["news", cov.length < 2 && "news--one", className].filter(Boolean).join(" ")}
      media={cov.map((p, i) => <NewsCover key={p.href} p={p} i={i} />)}
      items={rest.map((p) => ({ key: p.href, title: p.title, kicker: p.kicker, meta: p.meta, href: p.href, external: isExt(p.href),
        icon: <i className="l-glyph" data-icon={p.icon ?? "deeper-read"} /> }))} />
  );
}
