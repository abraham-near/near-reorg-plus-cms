"use client";
// The Chain Abstraction hero, version B (2026-12-14): the "Celestial" handoff (04_references/raw/2026-12-14-chain-abstraction-celestial-handoff), its
// example.html markup on the site's hero. A 210svh track pins the 100svh hero for 110svh of scroll: six orbits fade in round the emerald centre,
// settle into one plane, their beads turn to glass and line up; scrolling turns it all to flat vectors and merges the paths into one expanding orbit.
// The page renders the copy (children, on the server); this adds the track, the art box and the pause control; ./celestial-scene.ts draws.
// - The still (still.webp, the aligned scene at 3.6 s) shows until the canvas runs, and stays for reduced motion, a failed load or no scripts.
// - The scroll height is reserved in the server's markup (data-ca-loading; without scripts, <noscript> gives it back) and given back if the
//   textures fail, so a reload that restores the scroll position lands where it was.
import { useEffect, useRef, type ReactNode } from "react";
import { mountCelestial } from "./celestial-scene";
import "./celestial.css";

const BASE = "/chain-abstraction/celestial/";

export function HeroCelestial({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null), hero = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null), pause = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const scene = mountCelestial({ track: track.current!, hero: hero.current!, canvas: canvas.current!, pause: pause.current, assetBase: BASE });
    let live = true;
    scene.ready.then((ok) => { if (!ok && live) window.dispatchEvent(new Event("resize")); });   // the page's scroll measurements see the height change
    return () => { live = false; scene.dispose(); };
  }, []);
  return (
    <div ref={track} className="ca-cel" data-ca-track="" data-ca-loading="">
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ca .ca-cel[data-ca-loading]{height:auto}.ca .ca-cel[data-ca-loading] .ca-cel__art img{visibility:visible}</style>" }} />
      <section ref={hero} className="pf-hero ca-hero ca-cel__hero" aria-labelledby="ca-h1" data-ca-hero="">
        {children}
        <div className="ca-cel__frame">
          <div className="ca-cel__art" data-ca-art="" aria-hidden="true">
            {/* a plain <img>: the renderer's own frame (5:4), never resized by an image optimizer */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}still.webp`} width={1512} height={1210} alt="" decoding="async" />
            <canvas ref={canvas} data-ca-orbits="" width={1000} height={800} />
          </div>
        </div>
        <button ref={pause} type="button" className="ui-btn ui-btn--sec ui-btn--sm ca-cel__pause" data-ca-pause="" hidden><span>Pause animation</span></button>
      </section>
    </div>
  );
}
