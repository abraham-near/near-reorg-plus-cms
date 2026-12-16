"use client";
// Post B · Cover. A magazine feature: the photo fills the first screen with the title set over it, a thin green line at the top fills as you read.
// Then one centred column: the dek large, the takeaways in three, the text with a drop cap, big outlined section numbers, pictures that step out of the
// column (wide) or across the whole screen (bleed), the quote set large, the figures on an ink band, numbered footnotes. Ends on the author, the tags
// and Up next: the next post across the screen, two more under it.
// Motion: the cover settles as you leave it (scale + fade, scroll-linked), the title rises word by word, the blocks arrive (hooks.ts).
// Without a photo the cover is a plain dark panel (.pbv-cover--plain); without takeaways or more posts, their parts are left out.
// Tone (lib/blog/tone.ts): a light photo takes ink words on a light veil (data-tone="light"), a dark one white words on the dark veil. The landscape
// screen and the portrait phone each have their own (data-tone / data-tall-tone, post-b.css switches by the same media query as the 9:16 cut);
// the header follows the photo's top (data-nav-tone, header/motion.ts), and so does Up next's pill.
import { useRef, useSyncExternalStore } from "react";
import { SplitText } from "gsap/SplitText";
import { useScrollMotion, type MotionCtx } from "@/lib/motion/scroll";
import { Relay, btnClass } from "@/components/ui";
import type { Article } from "../article";
import { DARK_COVER, type CoverTone } from "@/lib/cover-tone";
import { Body, Footnotes, Share, Tags } from "../Body";
import { useReadProgress, useReveal } from "../hooks";
import "../post.css";
import "./post-b.css";
import { cmsImg, cmsSrcSet, SIZES } from "@/lib/media/cms-image";

function mount(root: HTMLElement, ctx: MotionCtx) {
  const cover = root.querySelector<HTMLElement>(".pb-cover");
  const h = root.querySelector<HTMLElement>(".pbv-h1");
  let split: SplitText | null = null;
  if (ctx.reduced || !cover) return;
  ctx.gsap.registerPlugin(SplitText);
  if (h) {
    split = SplitText.create(h, { type: "words", wordsClass: "pbv-w" });
    ctx.gsap.from(split.words, { yPercent: 40, autoAlpha: 0, duration: 1.3, ease: "expo.out", stagger: 0.05, delay: 0.2 });
    /* each word rises a little and fades in, unmasked: no box clips a letter (the italic accent's overhang, the g's tail) at any point of the rise */
  }
  ctx.gsap.from(root.querySelectorAll(".pbv-cover__meta > *, .pbv-cover__label"), { opacity: 0, y: 14, duration: 1, ease: "expo.out", stagger: 0.08, delay: 0.7 });
  const img = root.querySelector(".pbv-cover__img");
  if (img) ctx.gsap.from(img, { scale: 1.12, duration: 2.2, ease: "expo.out" });
  // leaving the cover: the photo sinks and dims, the words lift away
  ctx.gsap.timeline({ scrollTrigger: { trigger: cover, start: "top top", end: "bottom top", scrub: true } })
    .to(root.querySelector(".pbv-cover__ph"), { yPercent: 18, scale: 1.06, ease: "none" }, 0)
    .to(root.querySelector(".pbv-cover__veil"), { opacity: 0.85, ease: "none" }, 0)
    .to(root.querySelector(".pbv-cover__in"), { yPercent: -30, opacity: 0, ease: "none" }, 0);
  return () => split?.revert();
}

/** the responsive view takes the post's 9:16 cut (when it has one): a portrait screen up to tablet width, where the cover fills the screen; else its 16:9 cover */
const TALL = "(orientation: portrait) and (max-width: 1199px)";
/** true on a portrait screen up to tablet width (the 9:16 cut's screens); false on the server and before hydration */
function useTall() {
  return useSyncExternalStore(
    (on) => { const mq = matchMedia(TALL); mq.addEventListener("change", on); return () => mq.removeEventListener("change", on); },
    () => matchMedia(TALL).matches,
    () => false,
  );
}
/** the attributes that set a photo's words (post-b.css) and the header over it (header/motion.ts) */
const toneAttrs = (t: CoverTone, tall: boolean) => ({ "data-tone": t.text, "data-tall-tone": t.tallText, "data-nav-tone": tall ? t.tallNav : t.nav });

/** a CMS photo and its 9:16 cut come 640 and 1280 px wide too (lib/media/cms-image.ts); `sizes`: how wide it is drawn (the cover: the screen) */
function Cover({ src, tall, alt, cls, lazy, sizes = SIZES.full }: { src: string; tall?: string | null; alt: string; cls?: string; lazy?: boolean; sizes?: string }) {
  const img = <img className={cls} src={src} {...cmsImg(src, sizes)} alt={alt} loading={lazy ? "lazy" : undefined} />;
  const tallSet = tall ? cmsSrcSet(tall) : undefined;
  return tall ? <picture><source media={TALL} srcSet={tallSet ?? tall} sizes={tallSet ? sizes : undefined} />{img}</picture> : img;
}

export function PostB({ article: A }: { article: Article }) {
  const ref = useRef<HTMLDivElement>(null), art = useRef<HTMLDivElement>(null), bar = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mount);
  useReveal(ref);
  useReadProgress(art, bar);
  const [next, ...rest] = A.more;
  const tall = useTall();
  const heroTone = A.hero ? A.heroTone ?? DARK_COVER : DARK_COVER, nextTone = next?.tone ?? DARK_COVER;
  const label = [A.type, A.category].filter(Boolean).join(" · ");

  return (
    <div ref={ref} className="bl pst pst-b">
      <div ref={bar} className="pbv-bar" aria-hidden="true"><i /></div>
      <article aria-labelledby="pbv-t">
        <header className={`pb-cover pbv-cover${A.hero ? "" : " pbv-cover--plain"}`} {...toneAttrs(heroTone, tall)}>
          <div className="pbv-cover__ph">{A.hero && <Cover src={A.hero.src} tall={A.hero.tall} alt={A.hero.alt} cls="pbv-cover__img" />}</div>
          <div className="pbv-cover__veil" aria-hidden="true" />
          <div className="pbv-cover__in">
            {label && <p className="pbv-cover__label"><span className="pbv-dot" aria-hidden="true" />{label}</p>}
            <h1 id="pbv-t" className="pbv-h1">{A.title}</h1>
            <div className="pbv-cover__meta">
              <time dateTime={A.dateIso}>{A.date}</time>
              <span>{A.readMin} min read</span>
            </div>
          </div>
          {A.hero?.cap && <p className="pbv-cover__cap">{A.hero.cap}</p>}
          <span className="pbv-cue" aria-hidden="true"><i /></span>
        </header>

        {(A.dek || A.takeaways.length > 0) && (
          <div className="pbv-intro">
            {A.dek && <p className="pbv-dek" data-reveal="">{A.dek}</p>}
            {A.takeaways.length > 0 && (
              <ol className="pbv-keys" data-reveal="" aria-label="Key takeaways">
                {A.takeaways.map((t, i) => <li key={t}><span className="pbv-keys__n">{String(i + 1).padStart(2, "0")}</span>{t}</li>)}
              </ol>
            )}
          </div>
        )}

        <div ref={art} className="pbv-col">
          <Body article={A} notes="foot" />
          <Footnotes article={A} />
        </div>

        <footer className="pbv-foot">
          <div className="pbv-foot__row" data-reveal="">
            <Tags article={A} />
            <Share title={A.title} />
          </div>
        </footer>
      </article>

      {next && (
        <section className="pbv-next" aria-labelledby="pbv-next-t">
          <a className="pbv-next__a" href={next.href} data-ui-host="" {...toneAttrs(nextTone, tall)}>
            <div className="pbv-next__ph">{next.img && <Cover src={next.img} tall={next.imgTall} alt="" lazy sizes={SIZES.half} />}</div>
            <div className="pbv-next__in">
              <p className="pbv-next__l">Up next · {next.label}</p>
              <h2 id="pbv-next-t" className="pbv-next__t">{next.title}</h2>
              {/* the whole card is the link, so the pill is a span with the Button's classes (an <a> can't hold one); post-b.css runs its hover off the card */}
              <span className={btnClass({ tone: (tall ? nextTone.tallText : nextTone.text) === "light" ? undefined : "dark", className: "pbv-next__go" })}><span>Read next</span><Relay /></span>
            </div>
          </a>
        </section>
      )}
      {rest.length > 0 && <ul className="pbv-rest" aria-label="More posts">
        {rest.map((p) => (
          <li key={p.key}>
            <a className="pbv-rest__a" href={p.href}>
              <div className="pbv-rest__ph">{p.img && <img src={p.img} {...cmsImg(p.img, SIZES.card)} alt="" loading="lazy" />}</div>
              <p className="pbv-rest__l">{p.label}</p>
              <p className="pbv-rest__t">{p.title}</p>
            </a>
          </li>
        ))}
      </ul>}
    </div>
  );
}
