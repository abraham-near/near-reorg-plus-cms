"use client";
// The Chain Abstraction hero (2026-12-15, D506; /chain-abstraction since Dec 15, Lawrence's choice): "Linear", Lawrence's brief on the Celestial's
// language. Seven lines in an isometric view; porcelain spheres run down them offset and at their own speeds, one green glass sphere among them;
// when the second wave comes in the green one leads and slows, and the others ease up beside it, turning green as they line up (nothing ever
// speeds up); scrolling turns it graphic and merges the lines into one. ./linear-scene.ts draws; the track, the layout and the pause control
// are the Celestial's (./HeroCelestial.tsx, ./celestial.css: the same classes), so the two versions sit on the page the same way.
// - The still (linear/still.webp, the aligned row) shows until the canvas runs, and stays for reduced motion, a failed load or no scripts.
// - The textures are the Celestial's (celestial/crystal, porcelain, caustic).
import { useEffect, useRef, type ReactNode } from "react";
import { mountLinear } from "./linear-scene";
import "./celestial.css";

const TEXTURES = "/chain-abstraction/celestial/", STILL = "/chain-abstraction/linear/still-v2.webp";

export function HeroLinear({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null), pause = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const scene = mountLinear({ track: track.current!, hero: hero.current!, canvas: canvas.current!, pause: pause.current, assetBase: TEXTURES });
    let live = true;
    scene.ready.then((ok) => { if (!ok && live) window.dispatchEvent(new Event("resize")); });   // the page's scroll measurements see the height change
    return () => { live = false; scene.dispose(); };
  }, []);
  return (
    <div ref={track} className="ca-cel ca-lin" data-ca-track="" data-ca-loading="">
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ca .ca-cel[data-ca-loading]{height:auto}.ca .ca-cel[data-ca-loading] .ca-cel__art img{visibility:visible}</style>" }} />
      <section ref={hero} className="pf-hero ca-hero ca-cel__hero" aria-labelledby="ca-h1" data-ca-hero="">
        {children}
        <div className="ca-cel__frame">
          <div className="ca-cel__art" data-ca-art="" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={STILL} width={1512} height={1210} alt="" decoding="async" />
            <canvas ref={canvas} data-ca-orbits="" width={1000} height={800} />
          </div>
        </div>
        <button ref={pause} type="button" className="ui-btn ui-btn--sec ui-btn--sm ca-cel__pause" data-ca-pause="" hidden><span>Pause animation</span></button>
      </section>
    </div>
  );
}
