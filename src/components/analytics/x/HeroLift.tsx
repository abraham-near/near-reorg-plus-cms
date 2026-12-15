"use client";
// The Analytics hero (D497, 2026-12-13): the approved "Lift" handoff (04_references/raw/2026-12-13-numbers-lift-handoff), in place of D's plinth
// (./HeroPlinth.tsx, kept but unused). A 210svh track pins the 100svh stage: the H1, lede and action stay the site's live HTML on the left (stacked
// above the sculpture up to 760 px); on the right Rise.mp4 plays once (the porcelain plinth, the columns growing left to right, the emerald glass) with
// the live SVG registered to the film's clock (the ground drawing, the points and the trend line). Scrolling turns it to illustration left to right
// (outlines first, then the flat fills; the glass reflections last), then lifts the green tips off at different speeds, stretching the line, until
// they leave the view as Core stats comes up. Every step reverses. The engine (./lift-scene.ts) draws, never React.
// - The box shows the film's first frame (still-0.webp) until the film has one; under reduced motion, or when playback is blocked or fails, the
//   finished still (still.webp) with the composed drawing over it, in normal page flow.
// - The scroll height is reserved in the server's markup (data-lift-armed); without scripts <noscript> gives it back, under reduced motion CSS does.
import { useEffect, useId, useRef } from "react";
import { Accent, Button } from "@/components/ui";
import { mountLift } from "./lift-scene";
import { filmSources } from "@/lib/media/films";

const BASE = "/analytics/lift/";
// Rise.mp4 in three encodes (scripts/encode-film.sh, Dec 15, 2026: 2.36 MB -> AV1 348 KB, HEVC 312 KB, H.264 836 KB, same 153 frames)
const RISE = filmSources(`${BASE}rise-v2`, { av1: "av01.0.13M.10", hevc: "hvc1.1.6.L153.B0", h264: "avc1.640034" });
type Action = { label: string; href: string; external?: boolean };
export type HeroLiftProps = { id: string; title: string; accent?: string; lede: string; primary: Action; next: string; nextLabel: string };

export function HeroLift({ id, title, accent, lede, primary, next, nextLabel }: HeroLiftProps) {
  const track = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), copy = useRef<HTMLDivElement>(null), art = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLImageElement>(null), film = useRef<HTMLVideoElement>(null), svg = useRef<SVGSVGElement>(null), cue = useRef<HTMLAnchorElement>(null);
  const prefix = "anl" + useId().replace(/[^a-zA-Z0-9]/g, "");
  useEffect(() => {
    const root = track.current!;
    root.setAttribute("data-lift-armed", "");   // again after a remount (Strict Mode, a route back)
    const v = film.current!;   // its source is attached by the engine, only where it will play (never under reduced motion)
    const destroy = mountLift({
      track: root, stage: stage.current!, copy: copy.current!, art: art.current!, still: still.current!, film: v, svg: svg.current!,
      cue: cue.current, stillSrc: `${BASE}still.webp`, films: RISE, prefix,
    });
    return () => destroy();
  }, [prefix]);

  return (
    <div ref={track} className="anl-lift" data-lift-armed="">
      <noscript dangerouslySetInnerHTML={{ __html: `<style>.an-x .anl-lift[data-lift-armed]{height:auto}.an-x .anl-lift__still{opacity:1!important}</style>` }} />
      <header ref={stage} className="ui-hero anl-lift__view">
        <div ref={copy} className="ui-hero__text">
          <h1 id={id} className="ui-hero__h t-h1"><Accent text={title} accent={accent} square /></h1>
          <p className="ui-hero__lede t-lede">{lede}</p>
          <div className="ui-hero__actions">
            <Button href={primary.href} external={primary.external}>{primary.label}{primary.external ? <span className="sr-only"> (opens another site)</span> : null}</Button>
          </div>
        </div>
        <div ref={art} className="anl-lift__art" aria-hidden="true">
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet={`${BASE}still-1200.webp 1200w, ${BASE}still.webp 2400w`} sizes="(max-width: 760px) 104vw, 56vw" />
            {/* a plain <picture>: the film's own 5:4 frame, never resized by an image optimizer. Until the film plays: its first frame (the empty plinth) */}
            <img ref={still} className="anl-lift__still" src={`${BASE}still-0.webp`} width={1600} height={1280} alt="" decoding="async" fetchPriority="high" />
          </picture>
          <noscript dangerouslySetInnerHTML={{ __html: `<img class="anl-lift__still" src="${BASE}still.webp" width="2400" height="1920" alt="" style="position:absolute;inset:0">` }} />
          <video ref={film} className="anl-lift__film" muted playsInline preload="auto" tabIndex={-1} disablePictureInPicture disableRemotePlayback />
          <svg ref={svg} className="anl-lift__svg" viewBox="-185.455 -431.5 700 560" fill="none" stroke="#292a26" strokeLinejoin="round" focusable="false" />
        </div>
        <a ref={cue} className="anl-lift__cue" href={`#${next}`}><span aria-hidden="true">
          <svg width="13" height="17" viewBox="0 0 17 22" focusable="false"><path d="M8.5 2v17M2 12l6.5 7 6.5-7" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
        </span>{nextLabel}</a>
      </header>
    </div>
  );
}
