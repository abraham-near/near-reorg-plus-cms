"use client";
// The Economics hero (D494, 2026-12-13): the approved "Graphic Handover" fan (04_references/raw/2026-12-13-economics-hero-handoff), in place of the
// Figma plinth (./HeroIso.tsx, kept but unused). A 146svh wrapper (123svh up to 860 px) pins the 100svh hero: the H1, lede and actions stay live HTML
// on the left (stacked above the fan on narrow screens); the fan on the right is the ray-traced Fan.mp4 projected onto live geometry, with the
// ground guides drawn live. Scrolling fades the copy, turns glass and porcelain to ink, centres and tilts the fan overhead and unrolls it into four
// groups of seven over the four facts below (#mature); every step reverses. The engine (./fan-scene.ts) draws, never React.
// - The still in the art's box is the film's first frame (still-0.webp; under reduced motion the composed pose, still-4.webp), shown until the first
//   frame is drawn, so a slow load never jumps.
// - The scroll height is reserved in the server's markup (data-fan-armed; without scripts <noscript> gives it back, and under reduced motion CSS does)
//   and given back if nothing can be drawn.
import { useEffect, useRef } from "react";
import { Accent, Button, TextLink } from "@/components/ui";
import { mountFan, type Film } from "./fan-scene";

const BASE = "/economics/fan/";
// Two encodes of the handoff's Fan.mp4 (2026-12-14): AV1 where it decodes in hardware, H.264 everywhere else (fan-scene.ts picks). New encodes
// get new names. They sit in public/ beside the stills (as Analytics' rise.mp4), not in the media bucket: the scene streams the film with
// fetch, and a same-origin file needs no CORS from the bucket (Dec 14). AV1 2.6 MB, H.264 4.3 MB; both fragmented, keyframes at 0 and 4 s.
const FILMS: Film[] = [
  { src: `${BASE}fan-v2-av1.mp4`, type: 'video/mp4; codecs="av01.0.12M.10"', efficient: true },
  // Dec 15, 2026: HEVC for Apple's hardware decoder (Macs and iPhones without AV1), 3.4 MB instead of H.264's 4.5 MB (VMAF 96 against it). No
  // B-frames, so its second fragment starts exactly at the 4 s seam (film-cuts.ts); with them it did not, and the scene could not cut it
  { src: `${BASE}fan-v2-hevc.mp4`, type: 'video/mp4; codecs="hvc1.1.6.L150.B0"', efficient: true },
  { src: `${BASE}fan-v2-h264.mp4`, type: 'video/mp4; codecs="avc1.640033"' },
];
type Action = { label: string; href: string; external?: boolean };
export type HeroFanProps = { id: string; title: string; accent?: string; lede: string; primary: Action; secondary: Action; next: string };

export function HeroFan({ id, title, accent, lede, primary, secondary, next }: HeroFanProps) {
  const pass = useRef<HTMLDivElement>(null), view = useRef<HTMLElement>(null), copy = useRef<HTMLDivElement>(null), object = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null), gpu = useRef<HTMLCanvasElement>(null), stage = useRef<HTMLCanvasElement>(null);
  const button = useRef<HTMLButtonElement>(null), pause = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const root = pass.current!;
    root.setAttribute("data-fan-armed", "");   // again after a remount (Strict Mode, a route back)
    const fan = mountFan({
      pass: root, view: view.current!, copy: copy.current!, object: object.current!, video: video.current!, gpu: gpu.current!, stage: stage.current!,
      button: button.current, pause: pause.current, base: BASE, films: FILMS,
      metrics: () => document.querySelector<HTMLElement>(`#${next} .ui-row`),
      next: () => document.getElementById(next),
    });
    let live = true;
    fan.ready.then((ok) => {
      if (ok || !live) return;
      root.removeAttribute("data-fan-armed");   // nothing to draw: the still stays, the page closes up under it
      window.dispatchEvent(new Event("resize"));
    });
    return () => { live = false; fan.destroy(); root.removeAttribute("data-fan-armed"); };
  }, [next]);

  return (
    <div ref={pass} className="ex-fan" data-fan-armed="">
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.ec-x .ex-fan[data-fan-armed]{height:auto}</style>" }} />
      <header ref={view} className="ui-hero ex-fan__view">
        <div ref={copy} className="ui-hero__text">
          <h1 id={id} className="ui-hero__h t-h1"><Accent text={title} accent={accent} square /></h1>
          <p className="ui-hero__lede t-lede">{lede}</p>
          <div className="ui-hero__actions">
            <Button href={primary.href} external={primary.external}>{primary.label}{primary.external ? <span className="sr-only"> (opens another site)</span> : null}</Button>
            <TextLink href={secondary.href} external={secondary.external}>{secondary.label}{secondary.external ? <span className="sr-only"> (opens another site)</span> : null}</TextLink>
          </div>
        </div>
        <div ref={object} className="ex-fan__object">
          <picture>
            <source media="(prefers-reduced-motion: reduce)" srcSet={`${BASE}still-4.webp`} />
            {/* a plain <picture>: the film's own 5:4 frame, never resized by an image optimizer */}
            <img src={`${BASE}still-0.webp`} width={1600} height={1280} alt="" decoding="async" fetchPriority="high" />
          </picture>
        </div>
        <video ref={video} className="ex-fan__film" muted playsInline preload="none" aria-hidden="true" tabIndex={-1} />
        <canvas ref={gpu} className="ex-fan__gpu" aria-hidden="true" />
        <canvas ref={stage} className="ex-fan__stage" role="img" aria-label="A wave of green rises around a fan and opens into four groups of fins" />
        <button ref={pause} type="button" className="ui-btn ui-btn--sec ui-btn--sm ex-fan__pause" hidden><span>Pause motion</span></button>
        <button ref={button} className="ex-fan__advance" type="button" aria-label="Scroll to the foundation section">
          <svg width="17" height="22" viewBox="0 0 17 22" aria-hidden="true" focusable="false"><path d="M8.5 2v17M2 12l6.5 7 6.5-7" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg>
        </button>
      </header>
    </div>
  );
}
