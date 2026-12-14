"use client";
// History X's hero art, "Growth rings" (Lawrence's mock, Dec 14 2026; D501): a tree's cross section in plaster, held in a green glass rim, inside a drawn
// isometric frame. It grows from a sapling's section to the full one as a real time-lapse (r02, after Lawrence found the canvas growth fake: "it needs to
// grow like a time lapse cut away of natural tree growing over the years"): a Seedance 2.5 render, first frame a sapling's section, last frame the mock's
// disc. Rings form at the rim season by season, the glass bark swells and cracks open, and the heartwood darkens from the centre (the deeper rings
// darker: Lawrence). It plays once, after the page's arrival and once the art is in view, and holds on the grown disc (no loop, so no pause button).
//   0.3 s       the sapling holds while the lines start, so it registers before it grows (critic v03)
//   0.3–hold    the clip (1080p finish of draft d01), cut where the disc is grown and the heartwood darkest (its own growth curve: quick at first, easing out as the tree matures)
//   0.15–1.5 s  the frame draws on round the sapling, line by line, 140 ms apart; the lines then follow the disc's measured size every frame
// The clip's paper is white and the clip multiplies onto the page's paper. The frame's lines are SVG, masked by the disc's silhouette (the final one,
// fitted to each frame's measured box) so they pass behind it. The track (rings-track.ts) is measured from the clip by
// 03_design/history-hero/r02-timelapse/process.py. Reduced motion, or a browser that won't autoplay: the held frame as a still. No JS: the same still.
// Decorative: the headline carries the meaning.
import { useEffect, useRef } from "react";
import { afterArrival } from "@/lib/motion/arrival";
import { prefersReducedMotion } from "@/lib/motion/loop";
import { TRACK } from "./rings-track";

const SRC = "/history/rings";
/** the plate (px of the full-size disc), the ring face's half-axes at full size */
const W = 2312, H = 1775, FA = 758.5, FB = 462.5;
/** the clip's frame on the plate: the plate padded to 4:3 */
const CX = -27.5, CW = 2367, CH = 1775;
/** the stage (the SVG's viewBox): the plate plus room for the frame */
const VX = -140, VY = -20, VW = 2500, VH = 1800;
/** the frame: half-diagonals of the iso square round the face (at full size), the section's thickness */
const A = FA * Math.SQRT2 * 1.07, B = FB * Math.SQRT2 * 1.07, T = 290;

type Pt = [number, number];
/** a cubic-bezier easing, as CSS's */
function bez(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (t: number) => ((ax * t + bx) * t + cx) * t, Y = (t: number) => ((ay * t + by) * t + cy) * t, dX = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const d = X(t) - x; if (Math.abs(d) < 1e-5) break; const s = dX(t); if (Math.abs(s) < 1e-6) break; t -= d / s; }
    return Y(Math.min(1, Math.max(0, t)));
  };
}
const DRAW = bez(0.095, 0.355, 0.137, 1);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, t0: number, d: number) => clamp((t - t0) / d);

/** the clip's state at media time t (s), between measured frames: the disc's scale, its pith, the silhouette's box (plate px) */
function track(t: number) {
  const n = TRACK.k.length, u = Math.min(n - 1, Math.max(0, t * TRACK.fps)), i = Math.min(n - 2, Math.floor(u)), w = u - i;
  const l = (a: readonly number[]) => a[i] + (a[i + 1] - a[i]) * w;
  return { k: l(TRACK.k), px: l(TRACK.px), py: l(TRACK.py), box: [l(TRACK.x0), l(TRACK.y0), l(TRACK.x1), l(TRACK.y1)] as const };
}

// ---------------------------------------------------------------- the frame (SVG, in plate px)
const lerp = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const f = (n: number) => n.toFixed(1);
const line = (a: Pt, b: Pt) => `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`;
/** an open arrowhead at `tip`, pointing away from `from` */
function arrow(tip: Pt, from: Pt, size = 38) {
  const ang = Math.atan2(tip[1] - from[1], tip[0] - from[0]), sp = 0.4;
  const l: Pt = [tip[0] - size * Math.cos(ang - sp), tip[1] - size * Math.sin(ang - sp)];
  const r: Pt = [tip[0] - size * Math.cos(ang + sp), tip[1] - size * Math.sin(ang + sp)];
  return `M${f(l[0])} ${f(l[1])}L${f(tip[0])} ${f(tip[1])}L${f(r[0])} ${f(r[1])}`;
}
/** a small cross on the frame's two axes */
function cross(c: Pt, u: number, n = 20) {
  const dx = A / Math.hypot(A, B), dy = B / Math.hypot(A, B), m = n * u;
  return `M${f(c[0] - dx * m)} ${f(c[1] - dy * m)}L${f(c[0] + dx * m)} ${f(c[1] + dy * m)}M${f(c[0] - dx * m)} ${f(c[1] + dy * m)}L${f(c[0] + dx * m)} ${f(c[1] - dy * m)}`;
}
/** the frame's paths round a disc of scale k whose pith is at (px, py), each drawn on to its share in `p` */
function frame(k: number, px: number, py: number, p: number[]) {
  const P = (x: number, y: number, dy = 0): Pt => [px + x * k, py + (y + dy) * k];
  const Lt = P(-A, 0), Tt = P(0, -B), Rt = P(A, 0), Bt = P(0, B);
  const Lb = P(-A, 0, T), Bb = P(0, B, T), Rb = P(A, 0, T), Tb = P(0, -B, T);
  const draw = (a: Pt, b: Pt, len: number, u: number) => (u > 0 ? line(a, lerp(a, lerp(a, b, len), u)) : "");
  const head = 38 * clamp((p[0] - 0.6) / 0.4);
  return {
    // the dimension: the back-left edge, drawn from its middle outward, arrowheads growing in at both ends
    dim: (p[0] > 0 ? line(lerp(Lt, Tt, 0.5 - p[0] / 2), lerp(Lt, Tt, 0.5 + p[0] / 2)) : "") + (p[0] > 0.6 ? arrow(Lt, Tt, head) + arrow(Tt, Lt, head) : ""),
    solid: draw(Tt, Rt, 0.42, p[1]) + draw(Lt, Bt, 0.2, p[2]) + draw(Bb, Rb, 1, p[3]) + draw(Rb, Tb, 0.16, p[5]),
    dash: draw(Lb, Bb, 1, p[4]),
    ticks: cross(Tt, clamp(p[1] * 1.6)) + cross(Rb, clamp(p[5] * 1.6)),
  };
}
/** each line's share drawn, w s after the clip starts */
const lines = (w: number) => [0, 1, 2, 3, 4, 5].map((i) => DRAW(seg(w, 0.15 + i * 0.14, 0.6)));

export function HeroRings() {
  const box = useRef<HTMLDivElement>(null);
  const vid = useRef<HTMLVideoElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = box.current, v = vid.current, sv = svg.current;
    if (!el || !v || !sv) return;
    let dead = false, raf = 0, t0 = 0;
    const paths = { dim: sv.querySelector<SVGPathElement>("[data-l=dim]")!, solid: sv.querySelector<SVGPathElement>("[data-l=solid]")!,
      dash: sv.querySelector<SVGPathElement>("[data-l=dash]")!, ticks: sv.querySelector<SVGPathElement>("[data-l=ticks]")! };
    const occ = sv.querySelector<SVGImageElement>("[data-l=occ]")!;
    let io: IntersectionObserver | undefined;
    /** resolves once the art is well on screen: 80% of it above the bottom 15% of the window (or, if it is taller than that band, the band filled).
     *  At 0.4 of the box, phones started the growth with only the frame's tip showing (critic v03) */
    const inView = (n: Element) => new Promise<void>((ok) => {
      io = new IntersectionObserver((es) => {
        for (const e of es) {
          const band = (e.rootBounds?.height ?? window.innerHeight);
          if (e.isIntersecting && e.intersectionRect.height >= Math.min(0.8 * e.boundingClientRect.height, 0.9 * band)) { io?.disconnect(); ok(); return; }
        }
      }, { threshold: [0, 0.2, 0.4, 0.6, 0.7, 0.8, 0.9, 1], rootMargin: "0px 0px -15% 0px" });
      io.observe(n);
    });

    /** the lines and the silhouette at media time t, drawn on to w s after the start */
    const render = (t: number, w: number) => {
      const s = track(t), fr = frame(s.k, s.px, s.py, lines(w)), [x0, y0, x1, y1] = s.box, F = TRACK.full;
      paths.dim.setAttribute("d", fr.dim); paths.solid.setAttribute("d", fr.solid);
      paths.dash.setAttribute("d", fr.dash); paths.ticks.setAttribute("d", fr.ticks);
      // the final silhouette, fitted to this frame's box
      const sx = (x1 - x0) / (F[2] - F[0]), sy = (y1 - y0) / (F[3] - F[1]);
      occ.setAttribute("transform", `translate(${f(x0 - F[0] * sx)} ${f(y0 - F[1] * sy)}) scale(${sx.toFixed(4)} ${sy.toFixed(4)})`);
    };
    /** the held state: the still in place of the clip, the lines drawn */
    const still = () => { el.dataset.still = ""; render(TRACK.hold, Infinity); };

    (async () => {
      if (prefersReducedMotion()) { still(); el.dataset.live = ""; return; }   // the clip never loads (preload none)
      v.preload = "auto"; v.load();
      render(0, 0);
      await afterArrival();
      el.dataset.live = "";   // the sapling fades up; it grows once seen (on phones the art is below the fold: critic v01)
      await inView(el);
      if (dead) return;
      if (v.readyState < 2) await new Promise<void>((ok) => v.addEventListener("loadeddata", () => ok(), { once: true }));
      if (dead) return;
      // the sapling's beat: the lines start, the young section registers, then it grows (critic v03: it faded in already growing)
      const beat = performance.now();
      const pre = (now: number) => { if (dead) return; render(0, (now - beat) / 1000); if (now - beat < 300) raf = requestAnimationFrame(pre); };
      raf = requestAnimationFrame(pre);
      await new Promise((ok) => setTimeout(ok, 300));
      if (dead) return;
      cancelAnimationFrame(raf);
      try { await v.play(); } catch { still(); return; }   // no autoplay (low-power mode, a blocked policy): the grown disc, still
      const tick = (now: number) => {
        if (dead) return;
        if (!t0) t0 = beat;
        const t = v.currentTime;
        if (t >= TRACK.hold - 0.02 || v.ended) { v.pause(); render(TRACK.hold, Infinity); return; }
        render(t, (now - t0) / 1000);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    })().catch(() => { /* the clip failed: the poster stays */ });

    return () => { dead = true; cancelAnimationFrame(raf); io?.disconnect(); v.pause(); };
  }, []);

  const pc = (val: number, of: number) => `${((val / of) * 100).toFixed(3)}%`;
  const place = { left: pc(CX - VX, VW), top: pc(-VY, VH), width: pc(CW, VW), height: pc(CH, VH) };
  return (
    <div ref={box} className="hx-rings" aria-hidden="true">
      {/* the still: the held frame (reduced motion, no autoplay; without JS, the copy in noscript); plain images, next/image adds nothing here */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="hx-rings__plate hx-rings__still" src={`${SRC}/${TRACK.still}`} alt="" style={place} decoding="async" loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <noscript><img className="hx-rings__plate" src={`${SRC}/${TRACK.still}`} alt="" style={place} /></noscript>
      <video ref={vid} className="hx-rings__plate hx-rings__clip" style={place} muted playsInline preload="none" poster={`${SRC}/${TRACK.first}`}
        disablePictureInPicture disableRemotePlayback tabIndex={-1}>
        <source src={`${SRC}/${TRACK.clip.phone}`} type="video/mp4" media="(max-width: 859px)" />
        <source src={`${SRC}/${TRACK.clip.wide}`} type="video/mp4" />
      </video>
      <svg ref={svg} className="hx-rings__frame" viewBox={`${VX} ${VY} ${VW} ${VH}`} fill="none" focusable="false">
        <defs>
          <mask id="hx-rings-occ" maskUnits="userSpaceOnUse" x={VX} y={VY} width={VW} height={VH}>
            <rect x={VX} y={VY} width={VW} height={VH} fill="#fff" />
            <image data-l="occ" href={`${SRC}/occlude.webp`} width={W} height={H} preserveAspectRatio="none" />
          </mask>
        </defs>
        <g mask="url(#hx-rings-occ)">
          <path data-l="dim" />
          <path data-l="solid" />
          <path data-l="dash" className="hx-rings__dash" />
          <path data-l="ticks" />
        </g>
      </svg>
    </div>
  );
}
