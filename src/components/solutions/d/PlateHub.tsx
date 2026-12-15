"use client";
// Solutions D's hero art (Dec 14 2026, D505, v05): the iso hub render (its floor lines taken out) with its drawing (HubVector.tsx) registered on it, in
// one svg (the plate's px, sliced like object-fit: cover from the right). Lawrence, on v04's radial wipe: the pieces turn one by one, and the graphic
// lines draw themselves on as the page opens. (v04: _archive/near-reorg-plus-cms/src/components/solutions/d/2026-12-14-PlateHub-v04-radial-wipe.tsx)
//   - The page opens: the render fades up while the floor's lines (the four orbits, then the spokes, out from the centre) draw themselves on over it,
//     many at once (each orbit both ways round from its back point), in about 1.4 s; the dashed arcs and marks fade in last.
//   - The first scroll (24 px on wide screens; on phones, once the hub's middle is 60% down the screen): each piece of the render turns into its
//     drawing on its own, the centre first, then out across the orbits, 55 ms apart (v06, Dec 15): its lines trace themselves over the render, and
//     while they draw the render dissolves into the drawing under them; about 1 s in all. v09: the lines fade up as they draw. Back at the top, the pieces turn back (faster).
//   - v10 (Dec 15, Lawrence: "can we rotate the vector lines around the center while we scroll down?"): once drawn, the hub turns with the scroll,
//     60° clockwise by the time the hero has scrolled away (90° crowded: critic), like a carousel: each station rides its orbit and stays square to the grid,
//     the spokes, arcs, marks and signals turn with them, the orbits (circles) stay. Smoothed (1.1 s, power2.out), and held at nothing until the
//     turn into the drawing has run (then spun from there), so the render is never left behind; back at the top it is at rest again before the render returns. A station
//     that swings round into the copy fades out (with its spoke and signal) before it can touch a line of text.
//   - Once every piece is drawn, green signals run out from the centre to the stations, one at a time, while it is in view.
// Each piece has two soft holes, in two masks: one over its patch of the render (closed until it turns), one over the floor's lines where the render's
// piece stands (open until it turns, so no orbit crosses a rendered block). The floor and the signals are also always masked by the centre's exact
// outline, so no line shows through the glass core (v11).
// Line weights are set in screen px: the svg keeps --u (plate px per screen px) current, so a line drawing on by its dash stays a hairline at any size.
// Reduced motion: the render and its floor lines, drawn; nothing moves.
import { useEffect, useRef } from "react";
import { useScrollMotion, type MotionCtx } from "@/lib/motion/scroll";
import { P, f, whileNear } from "../b/kit";
import { CORE, CoreCutout, Floor, HUB, PLATE, T, Pieces, RINGS, STATIONS, TURN, floorPaths, spokeEnd, turned } from "./HubVector";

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

  /* ── the turn: piece by piece (v06) ── */
  // Lawrence, on v05 (fill, then ink): too slow, and each piece went to a blank white blob before its lines came. Now each piece's lines trace
  // themselves over its render first, and the render dissolves into the drawing underneath them while they are still drawing: the render's patch
  // and the drawing's fills cross on one tween, so the piece is never empty and nothing jumps (no settle move: the lines stay on the render).
  const STEP = 0.055;
  const turn = gsap.timeline({ paused: true });
  TURN.forEach((pc, n) => {
    const g = svg.querySelector<SVGGElement>(`.sd-pc[data-i="${pc.i}"]`);
    const imgHole = svg.querySelector(`.sd-hole-img[data-i="${pc.i}"]`), floorHole = svg.querySelector(`.sd-hole-floor[data-i="${pc.i}"]`);
    if (!g) return;
    const edges = $$<SVGElement>(g, "[pathLength]"), faces = $$<SVGElement>(g, ".d-f polygon, .sd-gl polygon, .sd-cy, .sd-cy__t, .sd-disc__u, .sd-disc, .sd-disc__t, .sd-logo");
    const soft = $$<SVGElement>(g, ".sd-gl__h, .sd-ant");
    gsap.set(edges, { strokeDasharray: "1 1", strokeDashoffset: 1, opacity: 0, autoRound: false });
    if (faces.length) gsap.set(faces, { fillOpacity: 0 });
    if (soft.length) gsap.set(soft, { opacity: 0 });
    gsap.set(g, { opacity: 1 });
    const t = n * STEP, x = t + 0.12;
    // 1. the lines trace the rendered piece
    const ST = Math.min(0.02, 0.2 / (edges.length || 1));
    turn.to(edges, { strokeDashoffset: 0, autoRound: false, duration: 0.45, ease: "power2.out", stagger: ST }, t);
    // ...and fade up while they draw (v09, Lawrence: "have the lines fade up while drawing on to soften the impact of them appearing"): each line
    // starts faint and reaches full ink a little after it is drawn, on a gentle curve, so no stroke lands at full strength
    turn.to(edges, { opacity: 1, duration: 0.55, ease: "sine.inOut", stagger: ST }, t);
    // 2. under them, the render dissolves into the drawing: one curve for both, so it is a crossfade, never paper
    const X = { duration: 0.38, ease: "sine.inOut" };
    if (imgHole) turn.to(imgHole, { opacity: 1, ...X }, x);
    if (faces.length) turn.to(faces, { fillOpacity: 1, ...X }, x);
    // the floor's lines come back where the piece stood only once it is nearly drawn, or an orbit shows through it half-faded (critic, v07)
    if (floorHole) turn.to(floorHole, { opacity: 0, duration: 0.2, ease: "power1.in" }, x + 0.3);
    if (soft.length) turn.to(soft, { opacity: 1, duration: 0.3, ease: "power1.out" }, t + 0.2);
  });
  // what's left of the render (its paper, the soft shadows round the pieces) goes with the last piece's dissolve
  if (img) turn.to(img, { opacity: 0, duration: 0.4, ease: "sine.inOut" }, (TURN.length - 1) * STEP + 0.12);
  // where: 24 px of scroll on wide screens, where the hub is in view from the start; on phones, where it sits under the copy, once its middle is
  // 60% down the screen
  const at = () => { const b = svg.getBoundingClientRect(); return Math.max(24, b.top + window.scrollY + b.height / 2 - window.innerHeight * 0.6); };
  ScrollTrigger.create({ start: at, end: "max", invalidateOnRefresh: true,
    onEnter: () => { stopWait(); if (intro.progress() < 1) intro.timeScale(4); turn.timeScale(1).play(); },
    // v10: back at the top, the render returns only once the hub has turned back to rest (at most a second), so it lands on its drawing
    onLeaveBack: () => { stopWait(); const t0 = gsap.ticker.time; waitRest = () => { if (Math.abs(spin.a) < 0.005 || gsap.ticker.time - t0 > 1.1) { stopWait(); turn.timeScale(1.7).reverse(); } }; gsap.ticker.add(waitRest); } });
  // (in seconds, not frames: a 120 Hz screen runs twice the frames; critic, v10)
  let waitRest: (() => void) | null = null;
  function stopWait() { if (waitRest) gsap.ticker.remove(waitRest); waitRest = null; }

  /* ── v10: the hub turns with the scroll, once drawn ── */
  // 60°: past it the small cubes land on the big front block and the cluster and lab run off the right edge, with the hub mostly scrolled away (critic)
  const SPIN = Math.PI / 3;
  const dashEl = svg.querySelector(".sd-floor .sd-dash"), markEl = svg.querySelector(".sd-floor .sd-tick");
  const core = svg.querySelector<SVGGElement>(`.sd-pc[data-i="${CORE.i}"]`), host = core?.parentNode, sigsG = svg.querySelector(".sd-sigs");
  const pcs = STATIONS.map((s) => ({ s, g: svg.querySelector<SVGGElement>(`.sd-pc[data-i="${s.i}"]`) }));
  let shown = 0, paths = sigPaths(0);
  const apply = (th: number) => {
    if (Math.abs(th - shown) < 1e-5) return;
    shown = th;
    const fp = floorPaths(th);
    dashEl?.setAttribute("d", fp.dash); markEl?.setAttribute("d", fp.marks);
    spokes.forEach((el, k) => el.setAttribute("d", fp.spokes[k]));
    // each station rides its orbit (a move on the floor: the same shift at every height); then back to front again, as the drawing stacks them
    const depth: [number, SVGGElement][] = core ? [[0, core]] : [];
    pcs.forEach(({ s, g }) => {
      if (!g) return;
      const [x, y] = turned(s.x, s.y, th), [X, Y] = P(x, y), [X0, Y0] = P(s.x, s.y);
      if (th === 0) g.removeAttribute("transform"); else g.setAttribute("transform", `translate(${f(X - X0)} ${f(Y - Y0)})`);
      depth.push([x + y, g]);
    });
    depth.sort((p, q) => p[0] - q[0]);
    // a station that swings round into the copy fades as its outline comes within FADE of a line of text, and is gone by the time it touches;
    // its spoke and signal go with it (at rest none is near: the lab moved for that, v09)
    const tb = textBoxes();
    pcs.forEach(({ s, g }, k) => {
      if (!g) return;
      const [x, y] = turned(s.x, s.y, th), [X, Y] = P(x, y), [X0, Y0] = P(s.x, s.y);
      const cx = s.hole.cx + X - X0, cy = s.hole.cy + (Y - Y0) * HUB.k, hw = s.hole.rx / 1.4, hh = s.hole.ry / 1.44;
      let d = 0;
      const F = fadeR;
      for (const r of tb) d = Math.max(d, Math.min(Math.min(cx + hw, r.x1 + F) - Math.max(cx - hw, r.x0 - F), Math.min(cy + hh, r.y1 + F) - Math.max(cy - hh, r.y0 - F)));
      // squared, so a station is mostly gone before it is near: a see-through station beside text reads as a bug (critic, v10)
      const o = th === 0 ? 1 : Math.pow(1 - Math.min(1, Math.max(0, d) / F), 2);
      fade[k] = o;
      g.style.opacity = f(o);
      const sp = spokes[TURN.indexOf(s) - 1]; if (sp) sp.style.opacity = f(o);
    });
    const now = [...svg.querySelectorAll<SVGGElement>(".sd-pc")];
    if (host && sigsG && depth.some(([, g], k) => now[k] !== g)) depth.forEach(([, g]) => host.insertBefore(g, sigsG));
    paths = sigPaths(th);
  };
  // the copy in the plate's px: each line of the heading and the lede as set (not their boxes, which run wider), and each button; kept current on
  // refresh (they move with the svg on scroll)
  // the margin: 90 screen px, in plate px (measured with the copy)
  let fadeR = 120;
  const fade = STATIONS.map(() => 1);
  const hero = root.closest(".ui-hero");
  const copyRects = () => {
    const out: DOMRect[] = [];
    hero?.querySelectorAll(".ui-hero__h, .ui-hero__lede").forEach((el) => { const r = document.createRange(); r.selectNodeContents(el); out.push(...r.getClientRects()); });
    hero?.querySelectorAll(".ui-hero__actions > *").forEach((el) => out.push(el.getBoundingClientRect()));
    return out.filter((r) => r.width > 0 && r.height > 0);
  };
  let boxes: { x0: number; y0: number; x1: number; y1: number }[] | null = null;
  const textBoxes = () => {
    if (boxes) return boxes;
    const ctm = svg.getScreenCTM(), m = ctm?.inverse();
    if (!ctm || !m) return [];
    fadeR = 90 / ctm.a;
    boxes = copyRects().map((r) => {
      const a = new DOMPoint(r.left, r.top).matrixTransform(m), b = new DOMPoint(r.right, r.bottom).matrixTransform(m);
      return { x0: a.x, y0: a.y, x1: b.x, y1: b.y };
    });
    return boxes;
  };
  const onRefresh = () => { boxes = null; };
  ScrollTrigger.addEventListener("refresh", onRefresh);
  const spin = { a: 0 };
  // power2 over 1.1 s: power3 restarts at its steepest on every wheel notch and surges (critic, v10)
  const toSpin = gsap.quickTo(spin, "a", { duration: 1.1, ease: "power2.out", onUpdate: () => apply(spin.a) });
  // held at nothing until the turn into the drawing has run (scaling by its progress moved drawings off their renders: critic, v10), then
  // spun over what is left of the range from where the page stood when it finished, so the hub never swings by itself
  let s0 = -1, endY = 1;
  const drive = () => {
    if (turn.progress() < 1) { s0 = -1; toSpin(0); return; }
    if (s0 < 0) s0 = window.scrollY;
    toSpin(SPIN * Math.min(1, Math.max(0, (window.scrollY - s0) / Math.max(1, endY - s0))));
  };
  ScrollTrigger.create({ start: at, end: () => { const b = svg.getBoundingClientRect(); return b.bottom + window.scrollY; }, invalidateOnRefresh: true,
    onUpdate: (st) => { endY = st.end; drive(); }, onRefresh: (st) => { endY = st.end; }, onLeaveBack: () => drive() });
  turn.eventCallback("onComplete", () => { s0 = window.scrollY; drive(); });
  turn.eventCallback("onUpdate", () => { if (turn.progress() < 1) drive(); });

  /* ── the signals: once every piece is drawn ── */
  function sigPaths(th: number) {
    return STATIONS.map((s) => {
      const [ex, ey] = spokeEnd(s, th), L = Math.hypot(ex, ey);
      return { a: P((RINGS.core * ex) / L, (RINGS.core * ey) / L), b: P(ex, ey) };
    });
  }
  const order = STATIONS.map((_, k) => k).sort((p, q) => STATIONS[p].a - STATIONS[q].a);
  const GAP = 0.7, RUN = 1.6, CYCLE = order.length * GAP;
  const out = (u: number) => 1 - Math.pow(1 - u, 3);
  const stop = whileNear(gsap, svg, (time) => {
    const on = turn.progress() === 1;
    order.forEach((k, n) => {
      const c = sigs[k]; if (!c) return;
      const u = (((time - n * GAP) % CYCLE) + CYCLE) % CYCLE / RUN;
      if (!on || u > 1) { c.style.opacity = "0"; return; }
      const e = out(u), { a, b } = paths[k];
      c.setAttribute("cx", f(a[0] + (b[0] - a[0]) * e)); c.setAttribute("cy", f(a[1] + (b[1] - a[1]) * e));
      c.style.opacity = f(Math.min(1, u * 6, (1 - u) * 5) * fade[k]);
    });
  });
  return () => { stop?.(); stopWait(); ScrollTrigger.removeEventListener("refresh", onRefresh); };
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
          {/* a soft-edged hole: solid in its middle 55%, fading to nothing at its rim (0.4 left each piece's outline as a ghost; 0.65 makes halos: critic, v06) */}
          <radialGradient id="sd-g-hole"><stop offset="0.55" stopColor="#000" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
          <mask id="sd-m-img" maskUnits="userSpaceOnUse" x="0" y="0" width={PLATE.w} height={PLATE.h}>
            <rect width={PLATE.w} height={PLATE.h} fill="#fff" />{TURN.map((pc) => hole("sd-hole-img", pc, false))}
          </mask>
          {/* wide screens: the floor's lines fade out left of the hub, so the far orbit doesn't run behind the end of the lede (critic, v05) */}
          <linearGradient id="sd-g-left" gradientUnits="userSpaceOnUse" x1="1150" x2="1420" y1="0" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" /></linearGradient>
          <mask id="sd-m-floor" maskUnits="userSpaceOnUse" x="0" y="0" width={PLATE.w} height={PLATE.h}>
            <rect className="sd-m-floor__base" width={PLATE.w} height={PLATE.h} fill="#fff" />{TURN.slice(1).map((pc) => hole("sd-hole-floor", pc, true))}
            {/* the centre's outline, always: no orbit, spoke or tick shows through the glass core, in the render or the drawing (Lawrence, v11) */}
            <g transform={T} fill="#000">{<CoreCutout />}</g>
          </mask>
          {/* the same outline for the signals, which live inside the hub's transform (so this mask is in its px, with no transform of its own) */}
          <mask id="sd-m-core" maskUnits="userSpaceOnUse" x="-3000" y="-2000" width="6000" height="4000">
            <rect x="-3000" y="-2000" width="6000" height="4000" fill="#fff" /><g fill="#000"><CoreCutout /></g>
          </mask>
        </defs>
        <image className="sd-img" href={plate} width={PLATE.w} height={PLATE.h} mask="url(#sd-m-img)" />
        <g mask="url(#sd-m-floor)"><Floor /></g>
        <Pieces />
      </svg>
    </figure>
  );
}
