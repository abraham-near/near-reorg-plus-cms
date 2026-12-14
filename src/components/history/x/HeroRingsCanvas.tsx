"use client";
// SUPERSEDED by HeroRings.tsx (the Seedance time-lapse, r02): r01, the canvas growth Lawrence found fake. Kept, unused, as a way back.
// History X's hero art, "Growth rings" (Lawrence's mock, Dec 14 2026; D501): a tree's cross section in plaster, held in a green glass rim, inside a drawn
// isometric frame. It grows from a young section to the full one: a young tree's section IS the inner rings of the old one, so the ring face stays put
// and only the edge moves outward (new rings appear at the rim), the glass rim and the frame grow with it, and the heartwood darkens from the centre as
// it ages (the deeper rings darker: Lawrence). Once, after the page's arrival and once the art is in view, 4 s in all, then it holds (no loop, so no
// pause button is needed).
//   0–0.8 s      the young section (34 %) comes in: a long ease-out, fading up from paper
//   0.25–1.4 s   the frame draws on around it, line by line, 140 ms apart
//   1.1–3.7 s    growth to full size, a heavy ease-in-out; the frame leads by 120 ms (lagging, it fell inside the slab mid-growth: critic v01),
//                the heartwood follows 300 ms behind
// Layers (public/history/rings, built from the mock by 03_design/history-hero/r01-growth-rings/): body (the whole object, divided by the paper so the
// paper is white; drawn on a white canvas set to multiply, so it sits on the site's paper), face (the ring face's mask), dark (the heartwood's multiply
// map: a flat warm tone plus deeper grooves), occlude (the object's silhouette, so the frame's lines pass behind it). The lines are SVG, redrawn per frame.
// Reduced motion: the final frame, still. No JS: the poster (the final frame without the lines). Decorative: the headline carries the meaning.
import { useEffect, useRef } from "react";
import { afterArrival } from "@/lib/motion/arrival";
import { prefersReducedMotion } from "@/lib/motion/loop";

const SRC = "/history/rings";
/** the plate (px of the layers at full size), the ring face's centre (the pith) and its half-axes */
const W = 2312, H = 1775, PX = 1069.5, PY = 730.5, FA = 758.5, FB = 462.5;
/** the heartwood map's box on the plate */
const DARK = [462, 360, 1214, 740] as const;
/** the stage (the SVG's viewBox): the plate plus room for the frame */
const VX = -140, VY = -20, VW = 2500, VH = 1800;
/** the frame: half-diagonals of the iso square round the face, the section's thickness */
const A = FA * Math.SQRT2 * 1.07, B = FB * Math.SQRT2 * 1.07, T = 290;
const S0 = 0.34;
/** the heartwood at full size: its radius (of the face's half-axis) and its fall-off (stop, strength) */
const HEART = 0.7;
const HEART_STOPS: [number, number][] = [[0, 1], [0.4, 0.9], [0.75, 0.4], [1, 0]];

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
const ENTER = bez(0.139, 0.559, 0.413, 0.999), DRAW = bez(0.095, 0.355, 0.137, 1), GROW = bez(0.5, 0, 0.15, 1);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const seg = (t: number, t0: number, d: number) => clamp((t - t0) / d);

/** the state at time t (s); t = Infinity: the final frame */
function at(t: number) {
  const grow = (u: number) => S0 + (1 - S0) * GROW(seg(u, 1.1, 2.6));
  const s = t < 1.1 ? 0.27 + (S0 - 0.27) * ENTER(seg(t, 0, 0.8)) : grow(t);
  const sf = t < 0.98 ? 0.27 + (S0 - 0.27) * ENTER(seg(t - 0.1, 0, 0.8)) : grow(t + 0.12);
  const heart = clamp((grow(t - 0.3) - S0) / (1 - S0));
  const alpha = ENTER(seg(t, 0, 0.5));
  const lines = [0, 1, 2, 3, 4, 5].map((i) => DRAW(seg(t, 0.25 + i * 0.14, 0.6)));
  return { s, sf, heart, alpha, lines, done: t >= 4.0 };
}

// ---------------------------------------------------------------- the frame (SVG, in plate px)
const P = (x: number, y: number, k: number, dy = 0): Pt => [PX + x * k, PY + (y + dy) * k];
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
/** the frame's paths at size k, each drawn on to its share in `p` */
function frame(k: number, p: number[]) {
  const Lt = P(-A, 0, k), Tt = P(0, -B, k), Rt = P(A, 0, k), Bt = P(0, B, k);
  const Lb = P(-A, 0, k, T), Bb = P(0, B, k, T), Rb = P(A, 0, k, T), Tb = P(0, -B, k, T);
  const draw = (a: Pt, b: Pt, len: number, u: number) => (u > 0 ? line(a, lerp(a, lerp(a, b, len), u)) : "");
  return {
    // the dimension: the back-left edge, arrowheads at both ends once drawn
    dim: (p[0] > 0 ? line(lerp(Lt, Tt, 0.5 - p[0] / 2), lerp(Lt, Tt, 0.5 + p[0] / 2)) : "") + (p[0] > 0.6 ? arrow(Lt, Tt, 38 * clamp((p[0] - 0.6) / 0.4)) + arrow(Tt, Lt, 38 * clamp((p[0] - 0.6) / 0.4)) : ""),
    solid: draw(Tt, Rt, 0.42, p[1]) + draw(Lt, Bt, 0.2, p[2]) + draw(Bb, Rb, 1, p[3]) + draw(Rb, Tb, 0.16, p[5]),
    dash: draw(Lb, Bb, 1, p[4]),
    ticks: cross(Tt, clamp(p[1] * 1.6)) + cross(Rb, clamp(p[5] * 1.6)),
  };
}

export function HeroRingsCanvas() {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = box.current, canvas = cv.current, sv = svg.current;
    if (!el || !canvas || !sv) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let dead = false, raf = 0, t0 = 0, last = Infinity;
    const rm = prefersReducedMotion();
    const paths = { dim: sv.querySelector<SVGPathElement>("[data-l=dim]")!, solid: sv.querySelector<SVGPathElement>("[data-l=solid]")!,
      dash: sv.querySelector<SVGPathElement>("[data-l=dash]")!, ticks: sv.querySelector<SVGPathElement>("[data-l=ticks]")! };
    const occ = sv.querySelector<SVGImageElement>("[data-l=occ]")!;
    const off = document.createElement("canvas"), oc = off.getContext("2d")!;
    const off2 = document.createElement("canvas"), o2 = off2.getContext("2d")!;
    let io: IntersectionObserver | undefined;
    /** resolves once 40% of the art is on screen */
    const inView = (n: Element) => new Promise<void>((ok) => { io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io?.disconnect(); ok(); } }, { threshold: 0.4 }); io.observe(n); });
    let img: { body: HTMLImageElement; face: HTMLImageElement; dark: HTMLImageElement } | null = null;

    const size = () => {
      const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      // each canvas on its own: the main one may already be sized (an earlier mount of this effect, StrictMode) while these offscreen ones are new
      for (const c of [canvas, off, off2]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      return w;
    };

    const render = (t: number) => {
      if (!img) return;
      const st = at(t), k = canvas.width / W, { s, sf, heart, alpha } = st;
      const scaleAbout = (c: CanvasRenderingContext2D, q: number) => c.setTransform(k * q, 0, 0, k * q, k * PX * (1 - q), k * PY * (1 - q));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = alpha;
      // the object (glass rim, sides, shadow) at its size
      scaleAbout(ctx, s); ctx.drawImage(img.body, 0, 0, W, H);
      // the ring face: the face's mask at its size, filled with the rings as they are (they don't scale: the young section is the inner rings)
      oc.setTransform(1, 0, 0, 1, 0, 0); oc.globalCompositeOperation = "source-over"; oc.clearRect(0, 0, off.width, off.height);
      scaleAbout(oc, s); oc.drawImage(img.face, 0, 0, W, H);
      oc.globalCompositeOperation = "source-in"; oc.setTransform(k, 0, 0, k, 0, 0); oc.drawImage(img.body, 0, 0, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off, 0, 0);
      // the heartwood: the dark map through a radial fall-off round the pith, its radius growing with age
      if (heart > 0.001) {
        const R = FA * HEART * heart;
        o2.setTransform(1, 0, 0, 1, 0, 0); o2.globalCompositeOperation = "source-over"; o2.clearRect(0, 0, off2.width, off2.height);
        o2.setTransform(k, 0, 0, k * (FB / FA), k * PX, k * PY);
        const g = o2.createRadialGradient(0, 0, 0, 0, 0, R);
        HEART_STOPS.forEach(([o, v]) => g.addColorStop(o, `rgba(0,0,0,${(v * Math.min(1, heart * 1.4)).toFixed(3)})`));
        o2.fillStyle = g; o2.beginPath(); o2.arc(0, 0, R, 0, Math.PI * 2); o2.fill();
        o2.globalCompositeOperation = "source-in"; o2.setTransform(k, 0, 0, k, 0, 0); o2.drawImage(img.dark, DARK[0], DARK[1], DARK[2], DARK[3]);
        ctx.globalCompositeOperation = "multiply"; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(off2, 0, 0);
        ctx.globalCompositeOperation = "source-over";
      }
      // the frame
      const fr = frame(sf, st.lines);
      paths.dim.setAttribute("d", fr.dim); paths.solid.setAttribute("d", fr.solid);
      paths.dash.setAttribute("d", fr.dash); paths.ticks.setAttribute("d", fr.ticks);
      occ.setAttribute("transform", `translate(${f(PX * (1 - s))} ${f(PY * (1 - s))}) scale(${s.toFixed(4)})`);
      sv.style.opacity = String(alpha);
      last = t;
      return st.done;
    };

    const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.decoding = "async"; i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const ro = new ResizeObserver(() => { size(); if (img && last !== Infinity) render(last); else if (img) render(Infinity); });

    (async () => {
      if (!rm) { await afterArrival(); await inView(el); }   // on phones the art is below the fold: it grows when it is seen (critic v01)
      if (dead) return;
      const w = size() > 1300 ? 2312 : 1280;
      const [body, face, dark] = await Promise.all([load(`${SRC}/body-${w}.webp`), load(`${SRC}/face-${w}.webp`), load(`${SRC}/dark-${w}.webp`)]);
      await Promise.all([body, face, dark].map((i) => i.decode?.().catch(() => {})));
      if (dead) return;
      img = { body, face, dark };
      el.dataset.live = "";
      ro.observe(canvas);
      if (rm) { render(Infinity); return; }
      const tick = (now: number) => {
        if (dead) return;
        if (!t0) t0 = now;
        const done = render((now - t0) / 1000);
        if (!done) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    })().catch(() => { /* the layers failed to load: the box stays empty */ });

    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io?.disconnect(); };
  }, []);

  const pc = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;
  const place = { left: pc(-VX, VW), top: pc(-VY, VH), width: pc(W, VW), height: pc(H, VH) };
  return (
    <div ref={box} className="hx-rings" aria-hidden="true">
      {/* the poster is a plain still behind a noscript; next/image adds nothing here */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <noscript><img className="hx-rings__plate" src={`${SRC}/poster-1280.webp`} alt="" style={place} /></noscript>
      <canvas ref={cv} className="hx-rings__plate" style={place} />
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
