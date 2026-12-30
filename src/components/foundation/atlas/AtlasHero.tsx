"use client";
// The Foundation page's hero (/near-foundation, Lawrence 2026-12-12, D485): the NEAR Atlas 4K handoff (04_references/raw/2026-12-12-atlas-4k-handoff),
// rebuilt in the site. A 240svh section with a sticky 100svh stage: the white porcelain Matterhorn pulls back into one contour map, then the
// Foundation's height moves into six peaks joined by a network, as the copy moves through three chapters. The engine (atlas-engine.ts) owns the
// canvases; React renders the copy once and never on scroll. The type is the site's (the type roles); the drawing and its motion are the handoff's.
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReduced } from "@/lib/motion/scroll";
import { stepWheel } from "@/lib/motion/wheel";
import { mountAtlas } from "./atlas-engine";
import "./atlas.css";

export const ATLAS = {
  chapters: [
    { title: ["The NEAR", "Foundation"], accent: "Foundation", body: "We’re a Swiss nonprofit supporting open infrastructure for the agent economy. Our mission is to put it in the hands of the people who use it." },
    { title: ["Our goal is", "to make", "ourselves smaller."], accent: "smaller.", body: "Most organizations measure success by how much they grow. We measure ours by how much the ecosystem can do without us." },
    { title: ["A network that", "can stand on its own."], accent: "stand on its own.", body: "Over time, funding, coordination and responsibility move to independent teams and decentralized infrastructure." },
  ],
  steps: ["Foundation", "Our purpose", "Our commitment"],
  marks: ["FOUNDATION", "COMMUNITY"] as [string, string],
  height: "/foundation/atlas/height.bin",
  plate: "/foundation/atlas/matterhorn-v2.webp",   // Dec 15, 2026: q88, 468 -> 356 KB (SSIM 0.988), full size (the engine may zoom in)
};

/** a title line with its Kepler phrase (the phrase that ends the line) */
function Line({ text, accent }: { text: string; accent: string }) {
  const at = text.endsWith(accent) ? text.length - accent.length : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<span className="accent">{accent}</span></>;
}

export function AtlasHero() {
  const section = useRef<HTMLElement>(null), stage = useRef<HTMLDivElement>(null);
  const land = useRef<HTMLCanvasElement>(null), flat = useRef<HTMLCanvasElement>(null), over = useRef<HTMLCanvasElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const s = section.current!, pin = stage.current!;
    const off = mountAtlas({
      section: s, stage: pin, land: land.current!, flat: flat.current!, over: over.current!,
      copies: Array.from(s.querySelectorAll<HTMLElement>(".fa__copy")), steps: Array.from(s.querySelectorAll<HTMLButtonElement>(".fa__step")),
      bar: bar.current!,
    }, { height: ATLAS.height, plate: ATLAS.plate, marks: ATLAS.marks });
    // the wheel steps from the mountain to the contour map and to the peaks: where each is drawn out in the engine's progress
    const span = (): [number, number] => { const top = s.getBoundingClientRect().top + window.scrollY; return [top, top + s.offsetHeight - pin.offsetHeight]; };
    const offWheel = stepWheel({ gsap, ScrollTrigger, reduced: prefersReduced() }, span, () => { const [a, b] = span(); return [0, 0.49, 0.96].map((p) => Math.round(a + (b - a) * p)); });
    return () => { offWheel(); off?.(); };
  }, []);

  return (
    <section ref={section} className="fa" id="fa-story" aria-labelledby="fa-h1">
      <div ref={stage} className="fa__stage">
        <canvas ref={land} className="fa__land" aria-hidden="true" />
        <canvas ref={flat} className="fa__land" aria-hidden="true" hidden />
        <canvas ref={over} className="fa__over" aria-hidden="true" />
        {ATLAS.chapters.map((ch, i) => {
          const H = i === 0 ? "h1" : "h2";
          return (
            <div key={i} className={`fa__copy${i === 0 ? " is-first" : ""}`} aria-hidden={i === 0 ? "false" : "true"}>
              <H id={i === 0 ? "fa-h1" : undefined} className={`fa__h ${i === 0 ? "t-display" : "t-h1"}`}>
                {ch.title.map((t, k) => <span key={k} className="fa__l"><Line text={t} accent={ch.accent} />{i === 0 && k === ch.title.length - 1 && <span className="fa__dot" aria-hidden="true" />}</span>)}
              </H>
              <p className="fa__p t-lede">{ch.body}</p>
            </div>
          );
        })}
        {/* the bar: the three chapters (the handoff's scroll button and play preview are out, Lawrence Dec 12) */}
        <div ref={bar} className="fa__bar t-mono">
          <div className="fa__steps" role="group" aria-label="Chapters">
            {ATLAS.steps.map((s) => <button key={s} type="button" className="fa__step" aria-label={s} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

/** the terrain's attribution (the handoff asks for it on the page that shows the terrain); never after the close, where the footer covers it */
export function AtlasCredits() {
  return (
    <details className="fa-credits t-small">
      <summary>Terrain credits</summary>
      <p>Adapted from <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen Terrain Tiles</a>, accessed 12 December 2026. Europe terrain data produced using Copernicus data and information funded by the European Union – EU-DEM layers. GMTED2010 and SRTM courtesy of USGS and NASA. <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Data credits</a>.</p>
    </details>
  );
}
