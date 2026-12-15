"use client";
// The Foundation page's transparency drawing, round 1 of alternates (Lawrence 2026-12-12, "design some alternate isometric styled designs and animations
// for this section, show me 3"). Three single ideas in the page's iso hand (../b/iso.ts: 2:1, white tops, grey sides, #111 hairlines, a dotted floor,
// one green accent), each with its own motion. Notes: NEARGIT/03_design/foundation-transparency/r01-iso-alternates/notes.md.
//   A · One way out: the glass Stiftung has one slot; a green rail runs from it past the ecosystem's tiles. Coins leave one at a time, each lands on a
//       tile, turns green, and the tile grows. Once the vault is empty it lowers ("make ourselves smaller"), then everything resets.
//   B · Every layer in view: the Foundation as an exploded axonometric of glass plates (Swiss law, Purpose, Council, Assets) bound by a green thread.
//       Arrives closed, then lifts apart; a pulse climbs the thread while it is in view.
//   C · Open for inspection: the glass box's lid lifts and its four walls fall open flat; ruled records write on to each wall, then it closes again.
// Coins are placed by their transform attribute, so motion never tweens a coin's own transform (a wrapper moves instead).
// The markup is each drawing's finished frame (reduced motion, no JS). The motion drives a small state and redraws the geometry from it.
import { useRef, type ReactNode } from "react";
import { useScrollMotion, type Mount, type MotionCtx } from "@/lib/motion/scroll";
import { P, f, coin, floorDots, box, INK, TOP, SIDE_L, SIDE_R, GREEN, onTop, type V } from "../b/iso";
import "./tr-art.css";

/* ───────────────────────── the hand ───────────────────────── */
type W = [number, number, number];
type G = MotionCtx["gsap"];
const U = 40;
const sp = (w: W): V => { const p = P(w[0], w[1], w[2]); return [p[0] * U, p[1] * U]; };
const pt = (w: W) => { const p = sp(w); return `${f(p[0])},${f(p[1])}`; };
const poly = (ws: W[]) => ws.map(pt).join(" ");
const path = (ws: W[], close = false) => "M" + ws.map(pt).join("L") + (close ? "Z" : "");
const segs = (pairs: [W, W][]) => pairs.map(([a, b]) => `M${pt(a)}L${pt(b)}`).join("");
const $$ = <T extends Element = SVGElement>(el: ParentNode, s: string) => [...el.querySelectorAll<T>(s)];
const byI = <T extends Element>(els: T[]) => els.sort((a, b) => Number(a.getAttribute("data-i")) - Number(b.getAttribute("data-i")));

function vbOf(ws: W[], pad: number, extra: { l?: number; r?: number; t?: number; b?: number } = {}) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const w of ws) { const [x, y] = sp(w); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  x0 -= pad + (extra.l ?? 0); x1 += pad + (extra.r ?? 0); y0 -= pad + (extra.t ?? 0); y1 += pad + (extra.b ?? 0);
  return `${f(x0)} ${f(y0)} ${f(x1 - x0)} ${f(y1 - y0)}`;
}
/** a box's visible edges: its silhouette and the three edges that meet at its front corner */
function boxEdges(x0: number, y0: number, z0: number, dx: number, dy: number, dz: number) {
  const x1 = x0 + dx, y1 = y0 + dy, z1 = z0 + dz;
  return path([[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y1, z1]], true)
    + path([[x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) + path([[x1, y1, z1], [x1, y1, z0]]);
}
const dotsIn = (x0: number, y0: number, x1: number, y1: number, step = 0.7) => floorDots(x0, y0, x1, y1, U, step);

/** a coin drawn at the origin (moved by its transform), with a green face that fades in over the white one */
function coinShape(r: number, h: number) { return coin(0, 0, 0, r, h, U); }
function CoinAt({ c, at, g = 0, k = 0, o = 1, i, className = "" }: { c: ReturnType<typeof coinShape>; at: V; g?: number; k?: number; o?: number; i?: number; className?: string }) {
  return (
    <g className={`tr-coin ${className}`} data-i={i} transform={`translate(${f(at[0])} ${f(at[1])})`} opacity={o}>
      <path d={c.side} fill={SIDE_R} stroke={INK} strokeLinejoin="round" />
      <ellipse cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx)} ry={f(c.ry)} fill={TOP} stroke={INK} />
      <ellipse className="tr-coin__g" cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx)} ry={f(c.ry)} fill={GREEN} stroke={INK} opacity={g} />
      <ellipse cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx * 0.6)} ry={f(c.ry * 0.6)} fill="none" stroke={INK} />
      <ellipse className="tr-coin__k" cx={f(c.cx)} cy={f(c.cy)} rx={f(c.rx * 0.6)} ry={f(c.ry * 0.6)} fill="none" stroke={GREEN} strokeWidth={2} opacity={k} />
    </g>
  );
}
/** the page's chip (Art.tsx): black, a green dot, mono caps; (x, y) is its left middle */
const chipW = (label: string) => 32 + label.length * 8.4;
function Chip({ at, label, className = "", i, dot = GREEN }: { at: V; label: string; className?: string; i?: number; dot?: string }) {
  const w = chipW(label), h = 22, [x, y] = at;
  return (
    <g className={`fb-schip tr-chip ${className}`} data-i={i} data-cx={f(x + w / 2)} data-cy={f(y)}>
      <g className="fb-schip__in">
        <rect x={f(x)} y={f(y - h / 2)} width={f(w)} height={h} fill={INK} />
        <circle className="fb-schip__dot" cx={f(x + 12)} cy={f(y)} r={4} fill={dot} />
        <text x={f(x + 23)} y={f(y + 4)} className="fb-schip__t" fill="#F5F4F1" data-t={label.toUpperCase()}>{label.toUpperCase()}</text>
      </g>
    </g>
  );
}
const Svg = ({ vb, className, label, children }: { vb: string; className: string; label: string; children: ReactNode }) => (
  <svg className={`fb-art tr-art ${className}`} viewBox={vb} role="img" aria-label={label} focusable="false">{children}</svg>
);

/* shared motion bits */
const draw = (gsap: G, els: Element[]) => gsap.set(els, { strokeDasharray: "1 1", strokeDashoffset: 1 });
function chipsIn(gsap: G, tl: gsap.core.Timeline, chips: SVGElement[], at: number, gap = 0.12, type = false) {
  chips.forEach((c, k) => {
    gsap.set(c, { svgOrigin: `${c.dataset.cx} ${c.dataset.cy}`, scale: 0.88, opacity: 0 });
    const dot = c.querySelector(".fb-schip__dot"), t = c.querySelector<SVGTextElement>(".fb-schip__t");
    if (dot) gsap.set(dot, { scale: 0, transformOrigin: "50% 50%" });
    const s = at + k * gap;
    if (type) tl.set(c, { opacity: 1 }, s + 0.12).to(c, { scale: 1, duration: 0.35, ease: "power3.out" }, s + 0.12);
    else tl.to(c, { scale: 1, opacity: 1, duration: 0.5, ease: "power3.out" }, s);
    if (dot) tl.to(dot, { scale: 1, duration: 0.45, ease: "back.out(2.2)" }, s + 0.2);
    if (type && t) {   // small mono type types on, 60 ms a letter; nothing shows on its first frame
      const full = t.dataset.t || "", p = { n: 0 };
      t.textContent = "";
      tl.to(p, { n: full.length, duration: full.length * 0.06, ease: "none", onUpdate: () => { t.textContent = full.slice(0, Math.floor(p.n)); } }, s + 0.12);
    }
  });
}
/** plays `loop` only while the figure is on screen, once `ready` */
function whileSeen(fig: Element, loop: gsap.core.Timeline) {
  let ready = false, seen = false;
  const sync = () => (ready && seen ? loop.play() : loop.pause());
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }, { threshold: 0.15 });
  io.observe(fig);
  return { start: () => { ready = true; sync(); }, stop: () => io.disconnect() };
}

/* ═════════════════════════ A · One way out ═════════════════════════ */
const A = { L: 2.8, H: 2.4, Hs: 1.0, slot: 1.4, rail: 4.3, end: 8.7, base: 0.25, T: 1.0, R: 0.4, CH: 0.15 };
const A_COIN = coinShape(A.R, A.CH);
const A_ST: [number, number][] = [[0.85, 0.8], [1.95, 0.95], [1.0, 1.95]];
// departure order: always the top of a stack (stack, level)
const A_ORDER: [number, number][] = [[0, 1], [1, 1], [2, 0], [0, 0], [1, 0]];
const A_HOME = A_ORDER.map(([s, l]) => [A_ST[s][0], A_ST[s][1], l * A.CH] as W);
// the ecosystem's tiles, in the order the rail reaches them; row 1 stands in front of the rail; h: its height once funded
const A_TILES = [
  // behind the rail they grow tall; in front of it they stay low, so the rail is never hidden
  { x: 3.9, y: 3.0, row: 0, h: 1.2 }, { x: 4.7, y: 4.8, row: 1, h: 0.6 }, { x: 5.5, y: 3.0, row: 0, h: 1.4 }, { x: 6.3, y: 4.8, row: 1, h: 0.7 },
  { x: 7.1, y: 3.0, row: 0, h: 1.0 },
];
const A_DOTS: [number, number, number, number] = [-0.7, -0.7, 9.2, 6.4];
type CoinA = { x: number; y: number; z: number; o: number; g: number; k: number; on: number };   // g: green face (in transit), k: green ring (funded)
type StateA = { H: number; coins: CoinA[]; tiles: { h: number; o: number }[] };
const aState = (delivered: number, tileH = A.base): StateA => ({
  H: A.H,
  coins: A_HOME.map((w, i) => i < delivered
    ? { x: A_TILES[i].x + A.T / 2, y: A_TILES[i].y + A.T / 2, z: 0, o: 1, g: 0, k: 1, on: i }
    : { x: w[0], y: w[1], z: w[2], o: 1, g: 0, k: 0, on: -1 }),
  tiles: A_TILES.map((t, i) => ({ h: i < delivered ? t.h : tileH, o: 1 })),
});
const A_FINISHED = aState(3);
const aLayer = (c: CoinA) => c.on >= 0 ? (A_TILES[c.on].row ? 2 : 1) : c.y <= A.L && c.x <= A.L ? 0 : c.y > A.rail + 0.01 ? 2 : 1;
function geomA(s: StateA) {
  const b = box(0, 0, 0, A.L, A.L, s.H, U);
  return {
    glass: b,
    edges: boxEdges(0, 0, 0, A.L, A.L, s.H),
    back: segs([[[0, 0, 0], [0, 0, s.H]], [[0, 0, 0], [A.L, 0, 0]], [[0, 0, 0], [0, A.L, 0]]]),
    chipY: (s.H - A.H) * -U,
    coins: s.coins.map((c) => {
      const z = c.on >= 0 ? s.tiles[c.on].h : c.z, at = sp([c.x, c.y, z]);
      return { at, o: c.o, g: c.g, k: c.k, layer: aLayer(c), key: c.x + c.y + z * 0.01 };
    }),
    tiles: s.tiles.map((t, i) => {
      const T = A_TILES[i], h = Math.max(t.h, 0.001);
      return { ...box(T.x, T.y, 0, A.T, A.T, h, U), e: boxEdges(T.x, T.y, 0, A.T, A.T, h), o: t.o };
    }),
  };
}
const A_RAIL = path([[A.slot, A.L, 0], [A.slot, A.rail, 0], [A.end, A.rail, 0]]);
const A_VB = vbOf([[A_DOTS[0], A_DOTS[1], 0], [A_DOTS[2], A_DOTS[1], 0], [A_DOTS[0], A_DOTS[3], 0], [A_DOTS[2], A_DOTS[3], 0], [0, 0, A.H]], 14, { t: 44, r: 8 });

function TileA({ g, i }: { g: ReturnType<typeof geomA>["tiles"][number]; i: number }) {
  return (
    <g className="tr-tile" data-i={i} opacity={g.o}>
      <polygon className="tr-tile__r" points={g.r} fill={SIDE_R} />
      <polygon className="tr-tile__l" points={g.l} fill={SIDE_L} />
      <polygon className="tr-tile__t" points={g.t} fill={TOP} />
      <path className="tr-tile__e" d={g.e} fill="none" stroke={INK} strokeLinejoin="round" />
    </g>
  );
}
function ArtA() {
  const g = geomA(A_FINISHED), ref = useRef<HTMLElement>(null);
  useScrollMotion(ref, mountA);
  const coins = (layer: number) => g.coins.map((c, i) => ({ c, i })).filter(({ c }) => c.layer === layer).sort((a, b) => a.c.key - b.c.key)
    .map(({ c, i }) => <CoinAt key={i} i={i} c={A_COIN} at={c.at} g={c.g} k={c.k} o={c.o} />);
  const tiles = (row: number) => A_TILES.map((t, i) => ({ t, i })).filter(({ t }) => t.row === row).map(({ i }) => <TileA key={i} g={g.tiles[i]} i={i} />);
  const top = sp([0, 0, A.H]), end = sp([A.end, A.rail, 0]);
  return (
    <figure ref={ref} className="fb-tr__art tr-fig" data-tr="a">
      <Svg vb={A_VB} className="tr-art--a" label="The Swiss Stiftung's funds leave its glass vault one way only, along a single green rail, to the projects of the ecosystem">
        <path className="tr-dots" d={dotsIn(...A_DOTS)} stroke={INK} strokeOpacity={0.42} strokeLinecap="round" />
        <polygon className="tr-a-base" points={box(0, 0, 0, A.L, A.L, 0.001, U).t} fill="#FFFFFF" fillOpacity={0.55} />
        <path className="tr-a-back" d={g.back} fill="none" stroke={INK} strokeOpacity={0.4} strokeDasharray="2 3" />
        <g className="tr-layer" data-l="0">{coins(0)}</g>
        <g className="tr-a-glass">
          <polygon className="tr-a-gr" points={g.glass.r} fill="#FFFFFF" fillOpacity={0.16} />
          <polygon className="tr-a-gl" points={g.glass.l} fill="#FFFFFF" fillOpacity={0.26} />
          <polygon className="tr-a-gt" points={g.glass.t} fill="#FFFFFF" fillOpacity={0.3} />
        </g>
        <polygon className="tr-a-slot" points={poly([[A.slot - 0.48, A.L, 0], [A.slot + 0.48, A.L, 0], [A.slot + 0.48, A.L, 0.3], [A.slot - 0.48, A.L, 0.3]])} fill={PAPER_SOFT} stroke={INK} />
        <path className="tr-a-edges tr-draw" d={g.edges} pathLength={1} fill="none" stroke={INK} strokeLinejoin="round" />
        {tiles(0)}
        <path className="tr-a-rail tr-draw" d={A_RAIL} pathLength={1} fill="none" stroke={GREEN} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round" />
        <circle className="tr-a-railend" cx={f(end[0])} cy={f(end[1])} r={3.2} fill={GREEN} />
        <g className="tr-layer" data-l="1">{coins(1)}</g>
        {tiles(1)}
        <g className="tr-layer" data-l="2">{coins(2)}</g>
        <g className="tr-a-chip1" transform={`translate(0 ${f(g.chipY)})`}><Chip at={[top[0] - chipW("Swiss Stiftung") / 2, top[1] - 30]} label="Swiss Stiftung" /></g>
        <Chip at={[end[0] + 12, end[1]]} label="Purpose" />
      </Svg>
    </figure>
  );
}
const PAPER_SOFT = "#FBFBFA";

const mountA: Mount = (root, { gsap, reduced }) => {
  const svg = root.querySelector("svg"); if (!svg) return;
  const coinEls = byI($$<SVGGElement>(svg, ".tr-coin")), layers = byI($$<SVGGElement>(svg, ".tr-layer").map((l) => { l.setAttribute("data-i", l.dataset.l || "0"); return l; }));
  const home = coinEls.map((c) => c.parentNode as SVGGElement);
  const restore = () => coinEls.forEach((c, i) => home[i].appendChild(c));
  if (reduced) return;
  const glass = { r: svg.querySelector(".tr-a-gr")!, l: svg.querySelector(".tr-a-gl")!, t: svg.querySelector(".tr-a-gt")! };
  const edges = svg.querySelector(".tr-a-edges")!, back = svg.querySelector(".tr-a-back")!, chip1 = svg.querySelector(".tr-a-chip1")!;
  const tiles = byI($$<SVGGElement>(svg, ".tr-tile")).map((t) => ({ g: t, r: t.querySelector(".tr-tile__r")!, l: t.querySelector(".tr-tile__l")!, t: t.querySelector(".tr-tile__t")!, e: t.querySelector(".tr-tile__e")! }));
  const faces = coinEls.map((c) => c.querySelector(".tr-coin__g")!), rings = coinEls.map((c) => c.querySelector(".tr-coin__k")!);
  const at = coinEls.map((c) => c.parentNode as SVGGElement);
  const S = aState(0, 0); S.tiles.forEach((t) => (t.o = 0)); S.coins.forEach((c) => { c.o = 0; c.z += 1.2; });

  const apply = () => {
    const g = geomA(S);
    glass.r.setAttribute("points", g.glass.r); glass.l.setAttribute("points", g.glass.l); glass.t.setAttribute("points", g.glass.t);
    edges.setAttribute("d", g.edges); back.setAttribute("d", g.back); chip1.setAttribute("transform", `translate(0 ${f(g.chipY)})`);
    g.tiles.forEach((t, i) => {
      const el = tiles[i]; el.r.setAttribute("points", t.r); el.l.setAttribute("points", t.l); el.t.setAttribute("points", t.t); el.e.setAttribute("d", t.e);
      el.g.setAttribute("opacity", f(t.o));
    });
    let moved = false;
    g.coins.forEach((c, i) => {
      coinEls[i].setAttribute("transform", `translate(${f(c.at[0])} ${f(c.at[1])})`); coinEls[i].setAttribute("opacity", f(c.o)); faces[i].setAttribute("opacity", f(c.g)); rings[i].setAttribute("opacity", f(c.k));
      if (at[i] !== layers[c.layer]) { at[i] = layers[c.layer]; moved = true; }
    });
    if (moved) layers.forEach((l) => g.coins.map((c, i) => ({ c, i })).filter(({ i }) => at[i] === l).sort((a, b) => a.c.key - b.c.key).forEach(({ i }) => l.appendChild(coinEls[i])));
  };
  apply();

  // the arrival: the floor, the vault draws, the tiles rise, the rail draws out from the slot, the funds drop in, the chips
  const fig = root, intro = gsap.timeline({ paused: true, onUpdate: apply });
  const dots = svg.querySelector(".tr-dots"), base = svg.querySelector(".tr-a-base"), rail = svg.querySelector(".tr-a-rail"), railEnd = svg.querySelector(".tr-a-railend");
  const glassEls = [glass.r, glass.l, glass.t], slot = svg.querySelector(".tr-a-slot");
  gsap.set([dots, base, back, slot, railEnd, ...glassEls], { opacity: 0 }); draw(gsap, [edges, rail!]);
  intro.to([dots, base], { opacity: 1, duration: 0.7, ease: "power2.out" }, 0)
    .to(edges, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0.15)
    .to([back, slot], { opacity: 1, duration: 0.6 }, 0.7)
    .to(glassEls, { opacity: 1, duration: 0.9, ease: "sine.out" }, 0.8);
  S.tiles.forEach((t, i) => intro.to(t, { h: A.base, o: 1, duration: 0.55, ease: "power3.out" }, 0.6 + i * 0.07));
  intro.to(rail, { strokeDashoffset: 0, duration: 1.0, ease: "power2.inOut" }, 1.0).to(railEnd, { opacity: 1, duration: 0.3 }, 1.85);
  [...S.coins].map((c, i) => ({ c, i })).sort((a, b) => A_HOME[a.i][2] - A_HOME[b.i][2])
    .forEach(({ c, i }, k) => intro.to(c, { z: A_HOME[i][2], o: 1, duration: 0.5, ease: "power3.out" }, 1.1 + k * 0.07));
  chipsIn(gsap, intro, $$(svg, ".tr-chip"), 1.8, 0.233, true);

  // the loop: one coin at a time leaves by the one slot (green while it travels), runs the rail and steps onto the next tile, which grows; each landing
  // holds 1.5 s before the next coin leaves. Once the vault is empty it lowers: the hero's "make ourselves smaller". Then everything resets.
  const loop = gsap.timeline({ paused: true, repeat: -1, onUpdate: apply });
  let t = 0;
  S.coins.forEach((c, i) => {
    const T = A_TILES[i], tx = T.x + A.T / 2, ty = T.y + A.T / 2, d = 0.9 + ((tx - A.slot) / (A.end - A.slot)) * 0.5;
    const run = t + 1.45, step = run + d, land = step + 0.55;
    loop.to(c, { z: A_HOME[i][2] + 1.5, duration: 0.55, ease: "power2.out" }, t)
      .to(c, { x: A.slot, y: A.L - 0.5, duration: 0.6, ease: "power2.inOut" }, t + 0.4)
      .to(c, { z: 0, duration: 0.5, ease: "power2.in" }, t + 0.55)
      .to(c, { y: A.rail, duration: 0.42, ease: "power2.inOut" }, t + 1.03)
      .to(c, { g: 1, duration: 0.25, ease: "power2.out" }, t + 1.1)
      .to(c, { x: tx, duration: d, ease: "power3.inOut" }, run)
      .to(c, { y: ty, z: A.base, duration: 0.55, ease: "power3.inOut" }, step)
      .set(c, { on: i }, land)
      .to(c, { g: 0, k: 1, duration: 0.3, ease: "power2.out" }, land)
      .to(S.tiles[i], { h: T.h, duration: 0.8, ease: "power3.out" }, land + 0.233);
    t = land + 1.5;
  });
  const small = t;   // the vault is empty: it makes itself smaller
  loop.to(S, { H: A.Hs, duration: 1.3, ease: "power3.inOut" }, small);
  const reset = small + 1.3 + 2.4;
  S.tiles.forEach((tile, i) => loop.to(tile, { h: A.base, duration: 0.9, ease: "power3.inOut" }, reset + i * 0.06));
  S.coins.forEach((c) => loop.to(c, { o: 0, duration: 0.8, ease: "power2.inOut" }, reset));
  loop.to(S, { H: A.H, duration: 1.0, ease: "power3.inOut" }, reset + 0.6);
  S.coins.forEach((c, i) => loop.set(c, { on: -1, x: A_HOME[i][0], y: A_HOME[i][1], z: A_HOME[i][2] + 1.2, g: 0, k: 0 }, reset + 0.85));
  [...S.coins].map((c, i) => ({ c, i })).sort((a, b) => A_HOME[a.i][2] - A_HOME[b.i][2])
    .forEach(({ c, i }, k) => loop.to(c, { z: A_HOME[i][2], o: 1, duration: 0.5, ease: "power3.out" }, reset + 1.3 + k * 0.07));
  loop.to({}, { duration: 1.6 }, reset + 1.3 + S.coins.length * 0.07 + 0.5);

  const seen = whileSeen(fig, loop);
  intro.eventCallback("onComplete", () => seen.start());
  const st = new IntersectionObserver(([e]) => { if (e.intersectionRatio > 0.25) { intro.play(); st.disconnect(); } }, { threshold: [0, 0.25] });
  st.observe(fig);
  return () => { seen.stop(); st.disconnect(); restore(); };
};

/* ═════════════════════════ B · Every layer in view ═════════════════════════ */
const B = { S: 4.0, T: 0.28, G: 1.45, N: 4, R: 0.36, CH: 0.13 };
const B_COIN = coinShape(B.R, B.CH);
const B_LABELS = ["Swiss law", "Purpose", "Oversight", "Assets"];   // words from the section's copy only
const bTop = (k: number) => k * (B.T + B.G) + B.T, bBot = (k: number) => k * (B.T + B.G);
const B_THREAD_END = bTop(3) + 1.15;
const B_C: W = [B.S / 2, B.S / 2, 0];
const B_DOT = "#6E6E6B";   // a label's dot at rest: grey, green only while the pulse passes its plate
const B_STACKS = [{ x: 0.95, y: 2.1, n: 3 }, { x: 2.9, y: 1.0, n: 4 }, { x: 2.45, y: 3.1, n: 2 }];   // clear of the thread, which rises from the centre
const B_DOTS: [number, number, number, number] = [-1.0, -1.0, 5.0, 5.0];
const B_VB = vbOf([[B_DOTS[0], B_DOTS[1], 0], [B_DOTS[2], B_DOTS[1], 0], [B_DOTS[0], B_DOTS[3], 0], [B_DOTS[2], B_DOTS[3], 0], [0, 0, B_THREAD_END], [B.S, 0, 0]], 14, { r: 150, t: 12 });

// plate-top details, in a plate's own flat coordinates (U to a unit): the seal on Swiss law, the milestones on Purpose, the sweep in Oversight's lens
const B_SEAL: V = [3.3 * U, 3.25 * U];
const B_MILES = [0.3, 0.55, 0.8];
const B_SWEEP0 = -0.6;   // the hand's angle at rest (radians, clockwise from the plate's x axis)
function sweepD(a: number) {
  const c = (B.S * U) / 2, r = 1.18 * U, w = 0.75;   // the wedge trails the hand by w radians
  const p = (t: number) => `${f(c + r * Math.cos(t))},${f(c + r * Math.sin(t))}`;
  return { hand: `M${f(c)},${f(c)}L${p(a)}`, wedge: `M${f(c)},${f(c)}L${p(a - w)}A${f(r)},${f(r)} 0 0 1 ${p(a)}Z` };
}
/** where the front corner guide (x = y = S) is at height z, on screen, before the plates' offsets */
const B_BEAD_TOP = bTop(3), B_BEAD_BOT = bBot(0);
function PlateTop({ k }: { k: number }) {
  const o = sp([0, 0, bTop(k)]), S = B.S * U, u = U;
  if (k === 0) {   // Swiss law: a page of ruled text, sealed in its front corner with the Swiss cross
    const L = [2.9, 2.4, 2.75, 1.9, 2.6, 2.2, 1.4];
    const sc = B_SEAL, sr = 0.34 * u, a = 0.07 * u, b = 0.2 * u;
    return <>
      <g transform={onTop(o)} className="tr-b-rules" stroke={INK} strokeOpacity={0.5} strokeLinecap="round">
        <path d={`M${f(0.5 * u)},${f(0.55 * u)}h${f(1.1 * u)}`} strokeWidth={3} strokeOpacity={0.8} vectorEffect="none" />
        {L.map((l, j) => <path key={j} d={`M${f(0.5 * u)},${f((1.05 + j * 0.4) * u)}h${f(l * u)}`} />)}
      </g>
      <g transform={onTop(o)} className="tr-b-seal">
        <circle cx={f(sc[0])} cy={f(sc[1])} r={f(sr)} fill="#FFFFFF" stroke={INK} />
        <circle cx={f(sc[0])} cy={f(sc[1])} r={f(sr * 0.78)} fill="none" stroke={INK} strokeOpacity={0.35} strokeDasharray="1.5 2" />
        <path className="tr-b-cross" d={`M${f(sc[0] - a)},${f(sc[1] - b)}h${f(2 * a)}v${f(b - a)}h${f(b - a)}v${f(2 * a)}h${f(a - b)}v${f(b - a)}h${f(-2 * a)}v${f(a - b)}h${f(a - b)}v${f(-2 * a)}h${f(b - a)}Z`} fill={INK} />
        <circle className="tr-b-stamp" cx={f(sc[0])} cy={f(sc[1])} r={f(sr)} fill="none" stroke={GREEN} strokeWidth={1.4} opacity={0} />
      </g>
    </>;
  }
  if (k === 1) {   // Purpose: one line, one direction (ink: the thread and one ringed coin are the only green at rest)
    // along the plate's front band, the part no plate above covers, so it reads as this plate's own
    const y = S - 0.6 * u, x0 = 0.7 * u, x1 = S - 0.7 * u;
    return <g transform={onTop(o)} className="tr-b-purpose">
      <circle cx={f(x0)} cy={f(y)} r={4} fill={INK} />
      <path d={`M${f(x0)},${f(y)}H${f(x1)}`} stroke={INK} strokeWidth={1.6} strokeLinecap="round" vectorEffect="none" />
      {/* a green glint that runs the line while the pulse passes this plate; invisible at rest */}
      <path className="tr-b-aim tr-draw" d={`M${f(x0)},${f(y)}H${f(x1)}`} pathLength={1} stroke={GREEN} strokeWidth={2.6} strokeLinecap="round" fill="none" opacity={0} />
      <path d={`M${f(x1 - 0.4 * u)},${f(y - 0.3 * u)}L${f(x1)},${f(y)}L${f(x1 - 0.4 * u)},${f(y + 0.3 * u)}`} fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" vectorEffect="none" />
      {/* milestones on the way: they light green, one after another, as the glint passes */}
      {B_MILES.map((m, j) => <circle key={j} className="tr-b-mile" data-i={j} cx={f(x0 + (x1 - x0) * m)} cy={f(y)} r={3} fill="#FFFFFF" stroke={INK} strokeWidth={1.2} />)}
    </g>;
  }
  if (k === 2) {   // Oversight: a lens with its cross hairs, the thread at its centre
    const c = S / 2, r = 1.25 * u, t = 0.35 * u;
    return <g transform={onTop(o)} className="tr-b-lens" fill="none" stroke={INK}>
      <circle cx={f(c)} cy={f(c)} r={f(r)} />
      <circle className="tr-b-scan" cx={f(c)} cy={f(c)} r={f(0.85 * u)} strokeOpacity={0.4} strokeDasharray="2 3" />
      <path d={`M${f(c - r - t)},${f(c)}h${f(2 * t)}M${f(c + r - t)},${f(c)}h${f(2 * t)}M${f(c)},${f(c - r - t)}v${f(2 * t)}M${f(c)},${f(c + r - t)}v${f(2 * t)}`} />
      {/* the lens's sweep: a hand and the faint wedge it leaves, turning slowly while in view (at rest, its finished angle) */}
      <path className="tr-b-wedge" d={sweepD(B_SWEEP0).wedge} fill={GREEN} fillOpacity={0.1} stroke="none" />
      <path className="tr-b-hand" d={sweepD(B_SWEEP0).hand} stroke={GREEN} strokeOpacity={0.7} strokeWidth={1.3} strokeLinecap="round" vectorEffect="none" />
    </g>;
  }
  return null;
}
function Plate({ k }: { k: number }) {
  const z0 = bBot(k), b = box(0, 0, z0, B.S, B.S, B.T, U), corner = sp([B.S, 0, z0 + B.T / 2]);
  const hidden = segs([[[0, 0, z0], [B.S, 0, z0]], [[0, 0, z0], [0, B.S, z0]], [[0, 0, z0], [0, 0, z0 + B.T]]]);
  return (
    <g className="tr-plate" data-i={k}>
      <path className="tr-b-hidden" d={hidden} fill="none" stroke={INK} strokeOpacity={0.35} strokeDasharray="2 3" />
      <polygon points={b.r} fill={SIDE_R} fillOpacity={0.82} />
      <polygon points={b.l} fill={SIDE_L} fillOpacity={0.82} />
      <polygon className="tr-b-top" points={b.t} fill="#FFFFFF" fillOpacity={0.62} />
      <PlateTop k={k} />
      <path className="tr-b-edges tr-draw" d={boxEdges(0, 0, z0, B.S, B.S, B.T)} pathLength={1} fill="none" stroke={INK} strokeLinejoin="round" />
      <polygon className="tr-b-flash" points={b.t} fill="none" stroke={GREEN} strokeWidth={1.6} opacity={0} />
      {k === 3 && B_STACKS.map((s, j) => (
        <g key={j} className="tr-b-stack">{Array.from({ length: s.n }, (_, l) => <CoinAt key={l} c={B_COIN} at={sp([s.x, s.y, bTop(3) + l * B.CH])} k={j === 1 && l === s.n - 1 ? 1 : 0} />)}</g>
      ))}
      <path className="tr-b-lead" d={`M${f(corner[0] + 6)},${f(corner[1])}h26`} stroke={INK} strokeOpacity={0.5} strokeDasharray="2 2" />
      <Chip at={[corner[0] + 36, corner[1]]} label={B_LABELS[k]} i={k} dot={B_DOT} />
    </g>
  );
}
/** gap k's vertical lines (the thread and, below the top plate, the three corner guides), their ends offset on screen by d0 (plate k) and d1
 *  (plate k + 1, or the thread's end above the top plate), so the gaps stretch and close as the plates breathe */
function gapD(k: number, d0 = 0, d1 = 0) {
  const a = bTop(k), b = k < 3 ? bBot(k + 1) : B_THREAD_END;
  const v = (x: number, y: number) => { const p = sp([x, y, a]), q = sp([x, y, b]); return `M${f(p[0])},${f(p[1] + d0)}L${f(q[0])},${f(q[1] + d1)}`; };
  return { thread: v(B_C[0], B_C[1]), guides: k < 3 ? ([[B.S, 0], [B.S, B.S], [0, B.S]] as [number, number][]).map(([x, y]) => v(x, y)).join("") : "" };
}
function Gap({ k }: { k: number }) {
  // between plate k and k + 1: the corner guides and the green thread; drawn after plate k and before k + 1, so the glass above dims what it covers
  const d = gapD(k);
  return (
    <g className="tr-gap" data-i={k}>
      {d.guides && <path className="tr-b-guide" d={d.guides} fill="none" stroke={INK} strokeOpacity={0.45} strokeDasharray="2 3" />}
      <path className="tr-b-thread tr-draw" d={d.thread} pathLength={1} stroke={GREEN} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  );
}
function ArtB() {
  const ref = useRef<HTMLElement>(null);
  useScrollMotion(ref, mountB);
  const end = sp([B_C[0], B_C[1], B_THREAD_END]), start = sp([B_C[0], B_C[1], bTop(0)]);
  return (
    <figure ref={ref} className="fb-tr__art tr-fig" data-tr="b">
      <Svg vb={B_VB} className="tr-art--b" label="The Foundation drawn as an exploded stack of glass layers, Swiss law, purpose, oversight and the assets, every layer in view and bound by one green thread">
        <path className="tr-dots" d={dotsIn(...B_DOTS)} stroke={INK} strokeOpacity={0.42} strokeLinecap="round" />
        {[0, 1, 2, 3].map((k) => <g key={k}><Plate k={k} /><Gap k={k} /></g>)}
        <g className="tr-b-crown">
          <circle className="tr-b-end" cx={f(end[0])} cy={f(end[1])} r={4.5} fill={GREEN} stroke={INK} />
          <circle className="tr-b-ping" cx={f(end[0])} cy={f(end[1])} r={4.5} fill="none" stroke={GREEN} strokeWidth={1.5} opacity={0} />
        </g>
        {/* the pulse's soft trail: two smaller, fainter dots a beat behind it */}
        <circle className="tr-b-trail" cx={f(start[0])} cy={f(start[1])} r={3.6} fill={GREEN} opacity={0} />
        <circle className="tr-b-trail" cx={f(start[0])} cy={f(start[1])} r={2.6} fill={GREEN} opacity={0} />
        <circle className="tr-b-pulse" cx={f(start[0])} cy={f(start[1])} r={6} fill={GREEN} stroke={INK} opacity={0} />
        {/* audit beads: once the pulse is up, three ink beads come back down the front corner to the base; invisible at rest */}
        {[0, 1, 2].map((j) => { const p = sp([B.S, B.S, B_BEAD_TOP]); return <circle key={j} className="tr-b-bead" cx={f(p[0])} cy={f(p[1])} r={2.6} fill={INK} opacity={0} />; })}
      </Svg>
    </figure>
  );
}
// The motion (r03, 2026-12-14: a quick, soft arrival; a richer loop; the drawing's shapes unchanged, three details added on the plates).
//   Arrival (about 2.3 s): the floor, the edges draw, the glass fills, the block opens from the top, the thread draws up, the labels type on.
//   In view, always: the plates breathe (Swiss law, the base, stays still; each plate above floats a little more, out of phase), the thread and the
//   corner guides stretch with them; the Oversight lens's sweep turns and its dashed ring scans.
//   In view, every ~6 s: Swiss law's seal stamps a green ring and a pulse with a soft trail leaves it up the thread. Each plate it passes rises a
//   touch and settles, its edge glows and its label's dot answers; Purpose's glint runs the arrow and lights its milestones; the lens's sweep
//   brightens; at the top the ring opens and the asset stacks hop. Then three audit beads come back down the front corner to the base.
const B_BOB = [0, 2, 3, 4];        // breathing amplitude per plate, in drawing units (1 ≈ 1.4 px at the section's size)
const B_LIFT = [1.5, 3, 3.5, 4];   // the extra rise as the pulse passes
const mountB: Mount = (root, { gsap, reduced }) => {
  const svg = root.querySelector("svg"); if (!svg || reduced) return;
  const plates = byI($$<SVGGElement>(svg, ".tr-plate"));
  const chips = byI($$<SVGGElement>(svg, ".tr-chip")), leads = $$(svg, ".tr-b-lead");
  const edges = $$(svg, ".tr-b-edges"), guides = $$(svg, ".tr-b-guide");
  const gaps = byI($$<SVGGElement>(svg, ".tr-gap")).map((g) => ({ thread: g.querySelector(".tr-b-thread")!, guide: g.querySelector(".tr-b-guide") }));
  const threads = gaps.map((g) => g.thread);
  const crown = svg.querySelector(".tr-b-crown")!, end = svg.querySelector(".tr-b-end");
  const ping = svg.querySelector<SVGCircleElement>(".tr-b-ping")!, pulse = svg.querySelector<SVGCircleElement>(".tr-b-pulse")!;
  const trail = $$<SVGCircleElement>(svg, ".tr-b-trail"), beads = $$<SVGCircleElement>(svg, ".tr-b-bead");
  const aim = svg.querySelector(".tr-b-aim"), scan = svg.querySelector(".tr-b-scan"), stacks = $$<SVGGElement>(svg, ".tr-b-stack");
  const miles = byI($$<SVGCircleElement>(svg, ".tr-b-mile")), stamp = svg.querySelector(".tr-b-stamp"), cross = svg.querySelector(".tr-b-cross");
  const hand = svg.querySelector(".tr-b-hand")!, wedge = svg.querySelector(".tr-b-wedge")!;
  const faces = plates.map((p) => $$(p, ":scope > polygon:not(.tr-b-flash), :scope > g:not(.tr-chip):not(.tr-b-stack), :scope > .tr-b-hidden"));
  const coins = stacks.flatMap((s) => [...s.children]);
  const dots = svg.querySelector(".tr-dots");

  // live state: each plate's offset (b, the breath; l, the lift as the pulse passes), the sweep's angle, the beads' way down (u: 0 top, 1 base)
  const off = plates.map(() => ({ b: 0, l: 0 }));
  const sweep = { a: B_SWEEP0 };
  const way = beads.map(() => ({ u: 0 }));
  const dyAt = (dy: number[], z: number) => {
    for (let k = 0; k < 4; k++) {
      if (z <= bTop(k)) return dy[k];
      if (k < 3 && z < bBot(k + 1)) return dy[k] + (dy[k + 1] - dy[k]) * (z - bTop(k)) / (bBot(k + 1) - bTop(k));
    }
    return dy[3];
  };
  const apply = () => {
    const dy = off.map((o) => o.b + o.l);
    plates.forEach((p, k) => gsap.set(p, { y: dy[k] }));
    gaps.forEach((g, k) => {
      const d = gapD(k, dy[k], k < 3 ? dy[k + 1] : dy[3]);
      g.thread.setAttribute("d", d.thread); if (g.guide) g.guide.setAttribute("d", d.guides);
    });
    gsap.set(crown, { y: dy[3] });
    const s = sweepD(sweep.a); hand.setAttribute("d", s.hand); wedge.setAttribute("d", s.wedge);
    beads.forEach((b, j) => {
      const z = B_BEAD_TOP + (B_BEAD_BOT - B_BEAD_TOP) * way[j].u, p = sp([B.S, B.S, z]);
      b.setAttribute("cx", f(p[0])); b.setAttribute("cy", f(p[1] + dyAt(dy, z)));
    });
  };

  // closed: every plate sits on the one below (moved down by its gaps), the gaps hidden
  plates.forEach((p, k) => gsap.set(p, { y: k * B.G * U }));
  gsap.set([dots, end, ...leads, ...guides, ...faces.flat(), ...coins], { opacity: 0 }); draw(gsap, [...edges, ...threads]);
  if (aim) gsap.set(aim, { strokeDasharray: "0.18 1.4", strokeDashoffset: 0.18 });
  // the arrival: quick, every step overlapping the last, soft eases only
  const tl = gsap.timeline({ paused: true });
  tl.to(dots, { opacity: 1, duration: 0.5, ease: "sine.out" }, 0)
    .to(edges, { strokeDashoffset: 0, duration: 0.7, ease: "power2.inOut", stagger: 0.05 }, 0.05)
    .to(faces.flat(), { opacity: 1, duration: 0.55, ease: "sine.inOut" }, 0.3)
    .to(coins, { opacity: 1, duration: 0.3, ease: "sine.out", stagger: 0.025 }, 0.45);
  const open = 0.7, land: number[] = [];
  [3, 2, 1].forEach((k, j) => { tl.to(plates[k], { y: 0, duration: 0.95, ease: "power2.inOut" }, open + j * 0.12); land[k] = open + j * 0.12 + 0.95; });
  land[0] = open + 0.3;
  tl.to(guides, { opacity: 1, duration: 0.45, ease: "sine.out", stagger: 0.06 }, open + 0.65);
  threads.forEach((t, k) => tl.to(t, { strokeDashoffset: 0, duration: 0.18, ease: k === 3 ? "sine.out" : "none" }, open + 0.75 + k * 0.17));
  tl.to(end, { opacity: 1, duration: 0.3, ease: "sine.out" }, open + 0.75 + 4 * 0.17);
  const named = Math.max(...land) - 0.2;
  [0, 1, 2, 3].forEach((k) => tl.to(leads[k], { opacity: 1, duration: 0.35, ease: "sine.out" }, named + k * 0.1));
  chipsIn(gsap, tl, chips, named, 0.1, true);
  tl.to({}, { duration: 0.5 });   // a breath before the first pulse

  // always, while in view: the breath, the lens's sweep (one turn in 9 s) and its dashed ring's scan (dash period 5: a 50 offset loops seamlessly)
  const idle = gsap.timeline({ paused: true, onUpdate: apply });
  off.forEach((o, k) => { if (B_BOB[k]) idle.to(o, { b: -B_BOB[k], duration: 2.2 + k * 0.15, ease: "sine.inOut", yoyo: true, repeat: -1 }, k * 0.45); });
  idle.to(sweep, { a: B_SWEEP0 + Math.PI * 2, duration: 9, ease: "none", repeat: -1 }, 0);
  if (scan) idle.to(scan, { strokeDashoffset: -50, duration: 14, ease: "none", repeat: -1 }, 0);

  // every ~6 s
  const y0 = Number(pulse.getAttribute("cy")), y1 = Number(ping.getAttribute("cy"));
  const loop = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 1.6, onUpdate: apply });
  const flashes = byI($$<SVGPolygonElement>(svg, ".tr-b-flash").map((p, i) => { p.setAttribute("data-i", String(i)); return p; }));
  const lead = 0.35, climb = 2.2, climbEase = "sine.inOut";   // lead: the seal stamps before the pulse leaves
  // Swiss law's seal: a green ring opens from it, its cross blushes green
  if (stamp) loop.fromTo(stamp, { attr: { r: 0.34 * U }, opacity: 0.95 }, { attr: { r: 0.95 * U }, opacity: 0, duration: 1.1, ease: "sine.out", immediateRender: false }, 0);
  if (cross) loop.to(cross, { fill: GREEN, duration: 0.3, ease: "sine.out" }, 0).to(cross, { fill: INK, duration: 0.9, ease: "sine.inOut" }, 0.5);
  // the pulse climbs, its trail a beat behind
  [pulse, ...trail].forEach((c, j) => {
    const lag = lead + j * 0.08, peak = [1, 0.4, 0.2][j];
    loop.set(c, { attr: { cy: y0 }, opacity: 0 }, 0).to(c, { opacity: peak, duration: 0.3, ease: "sine.out" }, lag)
      .to(c, { attr: { cy: y1 }, duration: climb, ease: climbEase }, lag)
      .to(c, { opacity: 0, duration: 0.3, ease: "sine.in" }, climb + lag - 0.2);
  });
  const top = lead + climb;
  loop.fromTo(ping, { attr: { r: 4.5 }, opacity: 0.9 }, { attr: { r: 20 }, opacity: 0, duration: 1.2, ease: "sine.out", immediateRender: false }, top - 0.05);
  // where the pulse is at each plate's top: invert its ease numerically (good to a frame)
  const ease = gsap.parseEase(climbEase);
  chips.forEach((c, k) => {
    const want = (bTop(k) - bTop(0)) / (B_THREAD_END - bTop(0));
    let t = 0; while (t < 1 && ease(t) < want) t += 0.005;
    const dot = c.querySelector(".fb-schip__dot"), at = lead + t * climb;
    if (dot) loop.to(dot, { scale: 1.4, fill: GREEN, duration: 0.3, ease: "sine.out" }, at)
      .to(dot, { scale: 1, duration: 0.5, ease: "sine.inOut" }, at + 0.3).to(dot, { fill: B_DOT, duration: 0.7, ease: "sine.inOut" }, at + 0.6);
    // the plate rises a touch and its edge glows as the pulse passes, then both settle
    loop.to(off[k], { l: -B_LIFT[k], duration: 0.45, ease: "sine.out" }, at)
      .to(off[k], { l: 0, duration: 1.2, ease: "sine.inOut" }, at + 0.45)
      .to(flashes[k], { opacity: 0.85, duration: 0.35, ease: "sine.out" }, at + 0.1)
      .to(flashes[k], { opacity: 0, duration: 1.0, ease: "sine.inOut" }, at + 0.5);
    // Purpose: a glint runs the arrow, in the one direction, lighting its milestones as it reaches them
    if (k === 1 && aim) {
      loop.set(aim, { strokeDashoffset: 0.18 }, at).to(aim, { opacity: 1, duration: 0.25, ease: "sine.out" }, at)
        .to(aim, { strokeDashoffset: -1.2, duration: 1.1, ease: "power2.inOut" }, at).to(aim, { opacity: 0, duration: 0.3, ease: "sine.in" }, at + 0.85);
      miles.forEach((m, j) => loop.to(m, { fill: GREEN, duration: 0.25, ease: "sine.out" }, at + 0.3 + j * 0.2)
        .to(m, { fill: "#FFFFFF", duration: 0.8, ease: "sine.inOut" }, at + 1.3 + j * 0.12));
    }
    // Oversight: the sweep brightens as the pulse crosses the lens
    if (k === 2) loop.to(wedge, { attr: { "fill-opacity": 0.24 }, duration: 0.35, ease: "sine.out" }, at)
      .to(hand, { attr: { "stroke-opacity": 1 }, duration: 0.35, ease: "sine.out" }, at)
      .to(wedge, { attr: { "fill-opacity": 0.1 }, duration: 1.0, ease: "sine.inOut" }, at + 0.5)
      .to(hand, { attr: { "stroke-opacity": 0.7 }, duration: 1.0, ease: "sine.inOut" }, at + 0.5);
  });
  // Assets, as the ring opens: the stacks hop one after another and settle
  stacks.forEach((s, j) => loop.to(s, { y: -5, duration: 0.32, ease: "sine.out" }, top + 0.05 + j * 0.12)
    .to(s, { y: 0, duration: 0.7, ease: "power2.out" }, top + 0.37 + j * 0.12));
  // then the audit beads come back down the front corner, one after another, and fade at the base
  beads.forEach((b, j) => {
    const s = top + 0.4 + j * 0.28;
    loop.set(way[j], { u: 0 }, 0).set(b, { opacity: 0 }, 0)
      .to(b, { opacity: 0.85, duration: 0.3, ease: "sine.out" }, s)
      .to(way[j], { u: 1, duration: 1.7, ease: "sine.inOut" }, s)
      .to(b, { opacity: 0, duration: 0.35, ease: "sine.in" }, s + 1.45);
  });

  const seenIdle = whileSeen(root, idle), seen = whileSeen(root, loop);
  tl.eventCallback("onComplete", () => { seenIdle.start(); seen.start(); });
  const st = new IntersectionObserver(([e]) => { if (e.intersectionRatio > 0.25) { tl.play(); st.disconnect(); } }, { threshold: [0, 0.25] });
  st.observe(root);
  return () => { seenIdle.stop(); seen.stop(); st.disconnect(); };
};

/* ═════════════════════════ C · Open for inspection ═════════════════════════ */
const K = { L: 3.4, H: 2.3, lift: 1.9 };
const K_WALLS = ["r", "l", "b1", "b2"] as const;   // x = L, y = L (the two in front), y = 0, x = 0 (the two behind)
type Wall = (typeof K_WALLS)[number];
const K_ROWS = [0.9, 2.8, 2.15, 2.6, 1.6, 2.4, 1.85];   // row 0 is the record's heading
const K_GREEN: Record<Wall, number> = { r: -1, l: 5, b1: -1, b2: -1 };   // one green record, on the front wall, written last
const K_COIN = coinShape(0.5, 0.2);
const K_STACKS = [{ x: 1.0, y: 1.05, n: 3 }, { x: 2.35, y: 0.95, n: 5 }, { x: 1.1, y: 2.35, n: 4 }, { x: 2.45, y: 2.35, n: 4 }];
const K_DOTS: [number, number, number, number] = [-K.H - 0.5, -K.H - 0.5, K.L + K.H + 0.5, K.L + K.H + 0.5];
function wp(w: Wall, a: number, h: number, t: number): W {
  const s = Math.sin((t * Math.PI) / 2), c = Math.cos((t * Math.PI) / 2);
  switch (w) {
    case "r": return [K.L + h * s, a, h * c];
    case "l": return [a, K.L + h * s, h * c];
    case "b1": return [a, -h * s, h * c];
    default: return [-h * s, a, h * c];
  }
}
type StateC = { lid: number; th: Record<Wall, number>; rows: Record<Wall, Record<number, number>>; ro: number };   // rows are objects, not arrays: gsap would take an array as a list of targets
const cState = (v: number): StateC => ({
  lid: v, ro: 1,
  th: { r: v, l: v, b1: v, b2: v },
  rows: Object.fromEntries(K_WALLS.map((w) => [w, Object.fromEntries(K_ROWS.map((_, j) => [j, v]))])) as Record<Wall, Record<number, number>>,
});
function geomC(s: StateC) {
  const zl = K.H + K.lift * s.lid;
  return {
    walls: K_WALLS.map((w) => {
      const t = s.th[w];
      return {
        pts: poly([wp(w, 0, 0, t), wp(w, K.L, 0, t), wp(w, K.L, K.H, t), wp(w, 0, K.H, t)]),
        fo: 0.34 + 0.6 * t,
        dash: (w === "b1" || w === "b2") && t < 0.12,
        rows: K_ROWS.map((len, j) => {
          const h = j === 0 ? K.H - 0.28 : K.H - 0.55 - (j - 1) * 0.28, r = s.rows[w][j];
          return { d: path([wp(w, 0.3, h, t), wp(w, 0.3 + Math.max(len * r, 0.001), h, t)]), o: r > 0.001 ? s.ro : 0 };
        }),
      };
    }),
    lid: poly([[0, 0, zl], [K.L, 0, zl], [K.L, K.L, zl], [0, K.L, zl]]),
    guides: segs(([[0, 0], [K.L, 0], [K.L, K.L], [0, K.L]] as [number, number][]).map(([x, y]) => [[x, y, K.H], [x, y, zl]] as [W, W])),
    go: Math.min(1, s.lid * 4),
    chipY: -K.lift * s.lid * U,
  };
}
const C_FINISHED = cState(1);
const C_VB = vbOf([[K_DOTS[0], K_DOTS[1], 0], [K_DOTS[2], K_DOTS[1], 0], [K_DOTS[0], K_DOTS[3], 0], [K_DOTS[2], K_DOTS[3], 0], [0, 0, K.H + K.lift]], 14, { t: 42 });

function WallC({ w, g }: { w: Wall; g: ReturnType<typeof geomC>["walls"][number] }) {
  return (
    <g className="tr-wall" data-w={w}>
      <polygon className="tr-wall__f" points={g.pts} fill="#FFFFFF" fillOpacity={g.fo} stroke={INK} strokeOpacity={g.dash ? 0.4 : 1} strokeDasharray={g.dash ? "2 3" : undefined} strokeLinejoin="round" />
      {g.rows.map((r, j) => (
        <path key={j} className="tr-wall__row" d={r.d} opacity={r.o} fill="none" strokeLinecap="round"
          stroke={j === K_GREEN[w] ? GREEN : INK} strokeOpacity={j === K_GREEN[w] ? 1 : j === 0 ? 0.85 : 0.45} strokeWidth={j === K_GREEN[w] ? 2.4 : j === 0 ? 3 : 1} />
      ))}
    </g>
  );
}
function ArtC() {
  const g = geomC(C_FINISHED), ref = useRef<HTMLElement>(null);
  useScrollMotion(ref, mountC);
  const wall = (w: Wall) => <WallC w={w} g={g.walls[K_WALLS.indexOf(w)]} />;
  const top = sp([0, 0, K.H]);
  const stacks = K_STACKS.map((s, i) => ({ ...s, i })).sort((a, b) => a.x + a.y - (b.x + b.y));
  return (
    <figure ref={ref} className="fb-tr__art tr-fig" data-tr="c">
      <Svg vb={C_VB} className="tr-art--c" label="The Foundation's glass box with its lid lifted and its four walls laid open flat, records written on every wall">
        <path className="tr-dots" d={dotsIn(...K_DOTS)} stroke={INK} strokeOpacity={0.42} strokeLinecap="round" />
        {wall("b1")}{wall("b2")}
        <polygon className="tr-c-base" points={poly([[0, 0, 0], [K.L, 0, 0], [K.L, K.L, 0], [0, K.L, 0]])} fill="#FFFFFF" fillOpacity={0.6} stroke={INK} strokeOpacity={0.5} />
        <g className="tr-c-funds">
          {stacks.map((s) => <g key={s.i} className="tr-c-stack">{Array.from({ length: s.n }, (_, k) => <g key={k} className="tr-c-drop"><CoinAt c={K_COIN} at={sp([s.x, s.y, k * 0.2])} g={s.i === 1 && k === s.n - 1 ? 1 : 0} /></g>)}</g>)}
        </g>
        {wall("r")}{wall("l")}
        <path className="tr-c-guides" d={g.guides} fill="none" stroke={INK} strokeOpacity={0.4} strokeDasharray="2 3" opacity={g.go} />
        <polygon className="tr-c-lid" points={g.lid} fill="#FFFFFF" fillOpacity={0.94} stroke={INK} strokeLinejoin="round" />
        <g className="tr-c-chip" transform={`translate(0 ${f(g.chipY)})`}><Chip at={[top[0] - chipW("Swiss Stiftung") / 2, top[1] - 30]} label="Swiss Stiftung" /></g>
      </Svg>
    </figure>
  );
}
const mountC: Mount = (root, { gsap, reduced }) => {
  const svg = root.querySelector("svg"); if (!svg || reduced) return;
  const walls = K_WALLS.map((w) => { const g = svg.querySelector(`.tr-wall[data-w="${w}"]`)!; return { f: g.querySelector(".tr-wall__f")!, rows: $$(g, ".tr-wall__row") }; });
  const lid = svg.querySelector(".tr-c-lid")!, guides = svg.querySelector(".tr-c-guides")!, chip = svg.querySelector(".tr-c-chip")!;
  const S = cState(0);
  const apply = () => {
    const g = geomC(S);
    g.walls.forEach((w, i) => {
      const el = walls[i];
      el.f.setAttribute("points", w.pts); el.f.setAttribute("fill-opacity", f(w.fo));
      el.f.setAttribute("stroke-opacity", w.dash ? "0.4" : "1");
      if (w.dash) el.f.setAttribute("stroke-dasharray", "2 3"); else el.f.removeAttribute("stroke-dasharray");
      w.rows.forEach((r, j) => { el.rows[j].setAttribute("d", r.d); el.rows[j].setAttribute("opacity", f(r.o)); });
    });
    lid.setAttribute("points", g.lid); guides.setAttribute("d", g.guides); guides.setAttribute("opacity", f(g.go));
    chip.setAttribute("transform", `translate(0 ${f(g.chipY)})`);
  };
  apply();

  // the arrival, as the glass Stiftung did: the floor, the box, the funds drop in, the chip
  const dots = svg.querySelector(".tr-dots"), base = svg.querySelector(".tr-c-base");
  const boxEls = [...walls.map((w) => w.f), lid], stacks = $$<SVGGElement>(svg, ".tr-c-stack");
  gsap.set([dots, base, ...boxEls], { opacity: 0 });
  stacks.forEach((s) => gsap.set(s.children, { y: -40, opacity: 0 }));
  const intro = gsap.timeline({ paused: true });
  intro.to([dots, base], { opacity: 1, duration: 0.7, ease: "power2.out" }, 0)
    .to(boxEls, { opacity: 1, duration: 0.8, ease: "sine.out", stagger: 0.08 }, 0.3);
  stacks.forEach((s, i) => intro.to(s.children, { y: 0, opacity: 1, duration: 0.5, ease: "power3.out", stagger: 0.07 }, 0.7 + i * 0.16));
  chipsIn(gsap, intro, $$(svg, ".tr-chip"), 1.4, 0, true);

  // the loop: the lid lifts, the walls fall open one after another (233 ms apart), records write on to each as it lands, hold, close, rest
  const loop = gsap.timeline({ paused: true, repeat: -1, onUpdate: apply });
  loop.to(S, { lid: 1, duration: 0.9, ease: "power3.inOut" }, 0);
  const order: Wall[] = ["r", "l", "b1", "b2"];
  order.forEach((w, i) => {
    const t = 0.55 + i * 0.233;
    loop.to(S.th, { [w]: 1, duration: 1.15, ease: "power3.inOut" }, t);
    K_ROWS.forEach((_, j) => loop.to(S.rows[w], { [j]: 1, duration: 0.38, ease: "power2.out" }, t + 1.0 + j * 0.08));
  });
  const close = 0.55 + 3 * 0.233 + 1.0 + 7 * 0.08 + 0.38 + 3.0;   // records held about 3 s
  loop.to(S, { ro: 0, duration: 0.35, ease: "power2.in" }, close);
  [...order].reverse().forEach((w, i) => loop.to(S.th, { [w]: 0, duration: 1.0, ease: "power3.inOut" }, close + 0.3 + i * 0.15));
  K_WALLS.forEach((w) => K_ROWS.forEach((_, j) => loop.set(S.rows[w], { [j]: 0 }, close + 0.36)));
  loop.set(S, { ro: 1 }, close + 0.4);
  loop.to(S, { lid: 0, duration: 0.8, ease: "power3.inOut" }, close + 1.55);
  loop.to({}, { duration: 2.2 }, close + 2.35);

  const seen = whileSeen(root, loop);
  intro.eventCallback("onComplete", () => seen.start());
  const st = new IntersectionObserver(([e]) => { if (e.intersectionRatio > 0.25) { intro.play(); st.disconnect(); } }, { threshold: [0, 0.25] });
  st.observe(root);
  return () => { seen.stop(); st.disconnect(); };
};

/* ───────────────────────── the switch ───────────────────────── */
export type TrOption = "a" | "b" | "c";
export function TrArt({ o }: { o: TrOption }) {
  return o === "a" ? <ArtA /> : o === "b" ? <ArtB /> : <ArtC />;
}
