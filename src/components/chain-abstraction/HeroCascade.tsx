"use client";
// The Chain Abstraction hero (D493, 2026-12-13): the "Cascade" handoff (04_references/raw/2026-12-13-chain-abstraction-cascade-handoff), in place of
// the Figma isometric (./HeroIso.tsx, kept but unused). On wide screens a 274svh wrapper pins the 100svh stage for 174svh of scroll: the copy stays
// put while the porcelain block, glass column and six rings open on a timed clock, then turn to linework, rise into a stack and converge into one
// emerald halo, reversibly, on native scroll. On portrait phones and tablets the copy scrolls away and only the art is pinned, full width; on short
// landscape screens nothing is pinned (the opening and the orbit play). The page renders the copy (children, on the server); this adds the wrapper,
// the art box and the pause control; the engine (./cascade-scene.ts) draws, never React.
// - The still under the canvas is the opening's first frame (blank.webp), so a slow load never shows the finished scene and then rewinds; under
//   reduced motion it is the assembled scene (center.webp), the first of the three stills, and it turns to that too if the art fails to load.
//   Up to 800 px wide both come from the m/ set (75 %).
// - The scroll height is reserved in the server's markup (data-cascade-armed; without scripts, <noscript> gives it back) and given back if the art
//   cannot run, so a reload that restores the scroll position lands where it was.
import { useEffect, useRef, type ReactNode } from "react";
import { mountCascade } from "./cascade-scene";

const BASE = "/chain-abstraction/cascade/";
const SMALL = "(max-width: 800px)";
const STILL = "(prefers-reduced-motion: reduce)";

export function HeroCascade({ children }: { children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), pin = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const root = wrap.current!;
    root.setAttribute("data-cascade-armed", "");   // again after a remount (Strict Mode, a route back)
    const hero = mountCascade({
      root, stage: stage.current!, canvas: canvas.current!, pin: pin.current, button: button.current,
      assetBase: matchMedia(SMALL).matches ? `${BASE}m/` : BASE,
    });
    let live = true;
    hero.ready.then((ok) => {
      if (ok || !live) return;
      // no animation: the still turns to the assembled scene (not the opening's blank block) and the page closes up under it
      root.querySelectorAll<HTMLSourceElement>("picture source").forEach((s) => { s.srcset = s.srcset.replace("blank.webp", "center.webp"); });
      const img = root.querySelector<HTMLImageElement>("picture img");
      if (img) img.src = img.src.replace("blank.webp", "center.webp");
      root.removeAttribute("data-cascade-armed");
      window.dispatchEvent(new Event("resize"));   // the page's scroll measurements see the change
    });
    return () => { live = false; hero.destroy(); root.removeAttribute("data-cascade-armed"); };
  }, []);
  return (
    <div ref={wrap} className="ca-cascade" data-cascade="" data-cascade-armed="">
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ca .ca-cascade[data-cascade-armed]{height:auto}.ca .ca-cascade[data-cascade-armed] .ca-cascade__frame{height:auto}</style>" }} />
      <section ref={stage} className="pf-hero ca-hero ca-cascade__stage" aria-labelledby="ca-h1" data-cascade-stage="">
        {children}
        <div className="ca-cascade__frame">
          <div ref={pin} className="ca-cascade__pin">
            <div className="ca-cascade__art" aria-hidden="true">
              <picture>
                <source media={`${STILL} and ${SMALL}`} srcSet={`${BASE}m/center.webp`} />
                <source media={STILL} srcSet={`${BASE}center.webp`} />
                <source media={SMALL} srcSet={`${BASE}m/blank.webp`} />
                {/* a plain <picture>: the renderer's own frame (5:4, the atlas's coordinates), never resized by an image optimizer */}
                <img src={`${BASE}blank.webp`} width={1300} height={1040} alt="" decoding="async" />
              </picture>
              <canvas ref={canvas} width={1000} height={800} />
            </div>
            <button ref={button} type="button" className="ui-btn ui-btn--sec ui-btn--sm ca-cascade__toggle" hidden><span>Pause motion</span></button>
          </div>
        </div>
      </section>
    </div>
  );
}
