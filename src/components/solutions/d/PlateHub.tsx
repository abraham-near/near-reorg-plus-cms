"use client";
// Solutions D's hero art (Dec 14 2026, D505, v05): the iso hub render (its floor lines taken out) with its drawing (HubVector.tsx) registered on it, in
// one svg (the plate's px, sliced like object-fit: cover from the right). Lawrence, on v04's radial wipe: the pieces turn one by one, and the graphic
// lines draw themselves on as the page opens. (v04: _archive/near-reorg-plus-cms/src/components/solutions/d/2026-12-14-PlateHub-v04-radial-wipe.tsx)
//   - The page opens: the render fades up while the floor's lines (the four orbits, then the spokes, out from the centre) draw themselves on over it,
//     many at once (each orbit both ways round from its back point), in about 1.4 s; the dashed arcs and marks fade in last.
//   - The first scroll (24 px on wide screens; on phones, once the hub's middle is 60% down the screen): each piece of the render turns into its
//     drawing on its own, the centre first, then out across the orbits, 90 ms apart: its patch of render fades away while its drawing fills in, then
//     its edges ink themselves on and it settles a few px; what's left of the render (its paper, the soft shadows) fades out across the turn. Back at the top,
//     the pieces turn back (faster).
//   - Once every piece is drawn, green signals run out from the centre to the stations, one at a time, while it is in view.
// Each piece has two soft holes, in two masks: one over its patch of the render (closed until it turns), one over the floor's lines where the render's
// piece stands (open until it turns, so no orbit crosses a rendered block).
// Line weights are set in screen px: the svg keeps --u (plate px per screen px) current, so a line drawing on by its dash stays a hairline at any size.
// Reduced motion: the render and its floor lines, drawn; nothing moves.
import { useEffect, useRef } from "react";
import { useScrollMotion, type MotionCtx } from "@/lib/motion/scroll";
import { P, f, whileNear } from "../b/kit";
import { Floor, PLATE, Pieces, RINGS, STATIONS, TURN } from "./HubVector";

const $$ = <T extends Element>(el: ParentNode, s: string) => [...el.querySelectorAll<T>(s)];

function mount(root: HTMLElement, { gsap, ScrollTrigger, reduced }: MotionCtx) {
  const svg = root.querySelector<SVGSVGElement>(".sd-svg");
  if (!svg || reduced) return;
  const img = svg.querySelector<SVGImageElement>(".sd-img");
  const floor = svg.querySelector<SVGGElement>(".sd-floor");
  const rings = $$<SVGElement>(svg, ".sd-floor .sd-ring"), spokes = $$<SVGElement>(svg, ".sd-floor .sd-spoke"), marks = $$<SVGElement>(svg, ".sd-floor .sd-fade");
  const sigs = $$<SVGCircleElement>(svg, ".sd-sigs circle");

  /* ── the page opens: the render fades up, the floor draws itself on ── */
  const intro = gsap.timeline();
  if (img) intro.fromTo(img, { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power2.out" }, 0);
  // autoRound off: gsap otherwise rounds the dash offset to 0 or 1 and every line pops on whole (critic, v05)
  gsap.set([...rings, ...spokes], { strokeDasharray: "1 1", strokeDashoffset: 1, autoRound: false });
  if (marks.length) gsap.set(marks, { opacity: 0 });
  if (floor) gsap.set(floor, { opacity: 1 });
  // each orbit's two halves draw together, both ways round from its back point; the orbits 90 ms apart, then the spokes out from the centre
  intro.to(rings, { strokeDashoffset: 0, autoRound: false, duration: 0.9, ease: "power2.inOut", stagger: (i: number) => Math.floor(i / 2) * 0.09 }, 0.15)
    .to(spokes, { strokeDashoffset: 0, autoRound: false, duration: 0.6, ease: "power2.out", stagger: 0.035 }, 0.35);
  if (marks.length) intro.to(marks, { opacity: 1, duration: 0.6, ease: "power1.out", stagger: 0.1 }, 0.9);

  /* ── the turn: piece by piece ── */
  const turn = gsap.timeline({ paused: true });
  TURN.forEach((pc, n) => {
    const g = svg.querySelector<SVGGElement>(`.sd-pc[data-i="${pc.i}"]`);
    const imgHole = svg.querySelector(`.sd-hole-img[data-i="${pc.i}"]`), floorHole = svg.querySelector(`.sd-hole-floor[data-i="${pc.i}"]`);
    if (!g) return;
    const edges = $$<SVGElement>(g, "[pathLength]"), faces = $$<SVGElement>(g, ".d-f polygon, .sd-gl polygon, .sd-cy, .sd-cy__t, .sd-disc, .sd-disc__t");
    const soft = $$<SVGElement>(g, ".sd-gl__h, .sd-ant");
    gsap.set(edges, { strokeDasharray: "1 1", strokeDashoffset: 1, autoRound: false });
    if (faces.length) gsap.set(faces, { fillOpacity: 0 });
    if (soft.length) gsap.set(soft, { opacity: 0 });
    gsap.set(g, { opacity: 1, y: -10 });
    const t = n * 0.09;
    if (imgHole) turn.to(imgHole, { opacity: 1, duration: 0.7, ease: "power2.inOut" }, t);
    if (floorHole) turn.to(floorHole, { opacity: 0, duration: 0.5, ease: "power2.inOut" }, t + 0.1);
    // the piece fills in as its render fades, then its edges ink themselves on: it turns, not a wireframe snapping over the render
    if (faces.length) turn.to(faces, { fillOpacity: 1, duration: 0.5, ease: "power1.out" }, t + 0.1);
    turn.to(edges, { strokeDashoffset: 0, autoRound: false, duration: 0.7, ease: "power2.out", stagger: Math.min(0.03, 0.3 / (edges.length || 1)) }, t + 0.2)
      .to(g, { y: 0, duration: 0.8, ease: "power3.out" }, t + 0.05);
    if (soft.length) turn.to(soft, { opacity: 1, duration: 0.4, ease: "power1.out" }, t + 0.45);
  });
  // what's left of the render (its paper, the soft shadows round the pieces) fades out across the turn, so no piece ends in a halo of its own hole
  if (img) turn.to(img, { opacity: 0, duration: 0.5, ease: "power1.inOut" }, TURN.length * 0.09 + 0.1);   // after the last piece's hole opens, so no piece fades to a ghost before it turns
  // where: 24 px of scroll on wide screens, where the hub is in view from the start; on phones, where it sits under the copy, once its middle is
  // 60% down the screen
  const at = () => { const b = svg.getBoundingClientRect(); return Math.max(24, b.top + window.scrollY + b.height / 2 - window.innerHeight * 0.6); };
  ScrollTrigger.create({ start: at, end: "max", invalidateOnRefresh: true,
    onEnter: () => { intro.progress(1); turn.timeScale(1).play(); }, onLeaveBack: () => turn.timeScale(1.7).reverse() });

  /* ── the signals: once every piece is drawn ── */
  const paths = STATIONS.map((s) => {
    const back = s.w / 2 / Math.max(Math.abs(Math.cos(s.a)), Math.abs(Math.sin(s.a)));
    return { a: P(RINGS.core * Math.cos(s.a), RINGS.core * Math.sin(s.a)), b: P(s.x - Math.cos(s.a) * back, s.y - Math.sin(s.a) * back) };
  });
  const order = STATIONS.map((_, k) => k).sort((p, q) => STATIONS[p].a - STATIONS[q].a);
  const GAP = 0.7, RUN = 1.6, CYCLE = order.length * GAP;
  const out = (u: number) => 1 - Math.pow(1 - u, 3);
  return whileNear(gsap, svg, (time) => {
    const on = turn.progress() === 1;
    order.forEach((k, n) => {
      const c = sigs[k]; if (!c) return;
      const u = (((time - n * GAP) % CYCLE) + CYCLE) % CYCLE / RUN;
      if (!on || u > 1) { c.style.opacity = "0"; return; }
      const e = out(u), { a, b } = paths[k];
      c.setAttribute("cx", f(a[0] + (b[0] - a[0]) * e)); c.setAttribute("cy", f(a[1] + (b[1] - a[1]) * e));
      c.style.opacity = f(Math.min(1, u * 6, (1 - u) * 5));
    });
  });
}

export function PlateHub({ plate }: { plate: string }) {
  const ref = useRef<HTMLElement>(null);
  useScrollMotion(ref, mount);
  // --u: plate px per screen px (the svg is sliced like cover), so lines can be set in screen px
  useEffect(() => {
    const svg = ref.current?.querySelector<SVGSVGElement>(".sd-svg");
    if (!svg) return;
    const set = () => { const b = svg.getBoundingClientRect(); if (b.width) svg.style.setProperty("--u", f(1 / Math.max(b.width / PLATE.w, b.height / PLATE.h))); };
    set();
    const ro = new ResizeObserver(set); ro.observe(svg);
    return () => ro.disconnect();
  }, []);
  const hole = (cls: string, pc: (typeof TURN)[number], open: boolean) => (
    <ellipse key={pc.i} className={cls} data-i={pc.i} cx={f(pc.hole.cx)} cy={f(pc.hole.cy)} rx={f(pc.hole.rx)} ry={f(pc.hole.ry)} fill="url(#sd-g-hole)" opacity={open ? 1 : 0} />
  );
  return (
    <figure ref={ref} className="sd-plate" aria-hidden="true">
      <noscript dangerouslySetInnerHTML={{ __html: "<style>.so-x--plate .sd-img,.so-x--plate .sd-floor{opacity:1}</style>" }} />
      <svg className="sd-svg" viewBox={`0 0 ${PLATE.w} ${PLATE.h}`} preserveAspectRatio="xMaxYMid slice" focusable="false">
        <defs>
          {/* a soft-edged hole: solid in its middle 40%, fading to nothing at its rim */}
          <radialGradient id="sd-g-hole"><stop offset="0.4" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          <mask id="sd-m-img" maskUnits="userSpaceOnUse" x="0" y="0" width={PLATE.w} height={PLATE.h}>
            <rect width={PLATE.w} height={PLATE.h} fill="#fff" />{TURN.map((pc) => hole("sd-hole-img", pc, false))}
          </mask>
          {/* wide screens: the floor's lines fade out left of the hub, so the far orbit doesn't run behind the end of the lede (critic, v05) */}
          <linearGradient id="sd-g-left" gradientUnits="userSpaceOnUse" x1="1150" x2="1420" y1="0" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <mask id="sd-m-floor" maskUnits="userSpaceOnUse" x="0" y="0" width={PLATE.w} height={PLATE.h}>
            <rect className="sd-m-floor__base" width={PLATE.w} height={PLATE.h} fill="#fff" />{TURN.slice(1).map((pc) => hole("sd-hole-floor", pc, true))}
          </mask>
        </defs>
        <image className="sd-img" href={plate} width={PLATE.w} height={PLATE.h} mask="url(#sd-m-img)" />
        <g mask="url(#sd-m-floor)"><Floor /></g>
        <Pieces />
      </svg>
    </figure>
  );
}
