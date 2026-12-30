"use client";
// The Protocol hero (Lawrence 2026-12-12, D490): the "Entrance" handoff (04_references/raw/2026-12-12-protocol-entrance-handoff), in place of the
// shards drawing. A 180svh wrapper (160svh on phones) with a sticky 100svh stage: the copy stays put while the emerald glass shard forks on scroll;
// the stage lets go at about 74 % (68 % on phones) so the figures arrive before the two waves finish separating. The page renders the copy (children, on the server); this adds the
// wrapper and the canvas, and the engine (./wave-scene.ts) draws, never React.
import { useEffect, useRef, type ReactNode } from "react";
import { mountWave } from "./wave-scene";

export function HeroWave({ children }: { children: ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const copy = stage.current!.querySelector<HTMLElement>(".pf-hero__text")!;
    const stop = mountWave({ wrap: wrap.current!, stage: stage.current!, canvas: canvas.current!, copy });
    window.dispatchEvent(new Event("resize"));   // the page's scroll measurements see the extra height
    return stop;
  }, []);
  return (
    <div ref={wrap} className="pf-wave">
      <section ref={stage} className="pf-hero pf-hero--wave" aria-labelledby="pf-h1">
        <canvas ref={canvas} className="pf-wave__art" aria-hidden="true" />
        {children}
      </section>
    </div>
  );
}
