"use client";
// Foundation E, section 7 ("Built by an ecosystem, not a company"), an option for the dApps grid (Lawrence 2026-12-12, from his isometric sketch with
// Sweat Economy, Aurora and Paras): live projects built on NEAR, each its own district on one dotted floor. Drawn in the site's isometric hand
// (Foundation C's iso.ts via Community B's kit: 2:1 iso, white tops, light grey sides, ink hairlines), so it sits with History, Community and Solutions.
// Hover (Lawrence 2026-12-12): marks rest in one colour (black); a district under the pointer rises, its mark turns to the official colours and its
// line, dot and name appear. Touch screens (no hover) show every line and name. Each district: a plinth on the floor, a raised two-step stack above
// it with the project's OFFICIAL logo file laid flat on its top face (never redrawn:
// public/foundation/ecosystem/, sources in 04_references/raw/2026-12-12-ecosystem-logos/SOURCES.md), a dotted plumb line down to its name. Between the
// districts, small clusters of towers: the hundreds of other apps. Builds once as it arrives (kit.ts buildTimeline); reduced motion: the finished frame.
// Layouts: "a" three districts in a row (his sketch); "b" six set close and unevenly in one block among unmarked districts, bare plinths and towers
// (Lawrence 2026-12-12: the even zigzag "doesn't feel natural"; closer together like the sketch, blank squares for a vast ecosystem), names on one
// baseline under it. Local option: /foundation-art/ecosystem.
import { useRef, useState, type ReactNode } from "react";
import { useScrollMotion, type MotionCtx } from "@/lib/motion/scroll";
import { P, f, box, corners, vbox, onTop, type V } from "../../community/b/kit";
import { grid } from "../c/iso";
import { Slab } from "../../community/b/parts";
import "./eco-iso.css";

export type EcoBrand = {
  name: string;
  src: string;          // the official file, as published (public/foundation/ecosystem/…): shown in colour on hover
  mono?: string;        // its one-colour version, shown at rest (public/foundation/ecosystem/mono/…)
  bg?: string;          // the plate's colour when the mark is drawn for a coloured ground (none: the mark sits on the white top)
  pad?: number;         // the mark's inset in the plate, as a share of its side (0.18 by default; below 0 for a file drawn with wide margins)
  href?: string;
};
type B6 = [number, number, number, number, number, number];
type Place = { x: number; y: number; s?: number; h?: number };   // a district's centre on the floor; s scales it, h its stack's height
type Blank = Place & { bare?: boolean };   // a district with no mark (the rest of the ecosystem): its stack with an empty top, or (bare) its plinth alone
/** places on a city-block grid (pitch 118): districts nearly touch, like his sketch */
const G = 118;
const gp = (i: number, j: number, s: number, h?: number) => ({ x: i * G, y: j * G, s, h });
const bare = (i: number, j: number, s: number): Blank => ({ ...gp(i, j, s), bare: true });
const tw = (i: number, j: number, s: number) => [i * G, j * G, s] as [number, number, number];

const cornersOf = (b: B6): V[] => corners(box(...b));
const pct = (v: number, a: number, w: number) => `${(((v - a) / w) * 100).toFixed(3)}%`;

/** one district: its plinth, the raised stack with the mark on top, the plumb line; returns the drawing, its extent and where its label hangs */
function district(b: EcoBrand, p: Place, k: number, drop: number, lift = 1, hot = false) {
  const s = p.s ?? 1, R = 64 * s, r1 = 50 * s, r2 = 44 * s, z1 = 70 * s * (p.h ?? 1) * lift, h1 = 10 * s, h2 = 8 * s, top = z1 + h1 + h2;
  const base: B6 = [p.x - R, p.y - R, 2 * R, 2 * R, 0, 10 * s];
  const s1: B6 = [p.x - r1, p.y - r1, 2 * r1, 2 * r1, z1, h1];
  const s2: B6 = [p.x - r2, p.y - r2, 2 * r2, 2 * r2, z1 + h1, h2];
  const plate = 2 * r2 - 24 * s, pad = (b.pad ?? 0.18) * plate, inset = 0.05 * plate;   // one mark size at rest and on hover; the brand plate a touch inside the top
  const up = 18 * s;   // how far the stack rises on hover (user units)
  const a = P(p.x + r1, p.y + r1, base[5]), c = P(p.x + r1, p.y + r1, z1 + up);   // the plumb line, from the risen stack's front corner down to the plinth
  const foot = P(p.x + R, p.y + R, 0), dot: V = [foot[0], foot[1] + drop];   // …and on down from the plinth's front corner to the name
  const g: ReactNode = (
    <g key={`d${k}`} className={`ei-d ei-d--named${hot ? " is-hot" : ""}`} data-k={k}>
      <Slab b={base} />
      <path className="ei-plumb ei-rv" d={`M${f(a[0])},${f(a[1])}V${f(c[1])}`} />
      <g className="d-p">
        <g className="ei-lift" style={{ ["--ei-up" as string]: `${f(-up)}px` }}>
          <Slab b={s1} />
          <Slab b={s2} />
          <g className="ei-mark" transform={onTop(p.x - r2 + 12 * s, p.y - r2 + 12 * s, top)}>
            {/* at rest the one-colour mark on the white top; on hover the official colours (and the brand plate where the file needs one) */}
            {b.bg && <rect className="ei-col" x={f(inset)} y={f(inset)} width={f(plate - 2 * inset)} height={f(plate - 2 * inset)} fill={b.bg} />}
            {b.mono && <image className="ei-mono" href={b.mono} x={f(pad)} y={f(pad)} width={f(plate - 2 * pad)} height={f(plate - 2 * pad)} preserveAspectRatio="xMidYMid meet" />}
            <image className={b.mono ? "ei-col" : undefined} href={b.src} x={f(pad)} y={f(pad)} width={f(plate - 2 * pad)} height={f(plate - 2 * pad)} preserveAspectRatio="xMidYMid meet" />
          </g>
        </g>
      </g>
      <path className="ei-plumb ei-rv" d={`M${f(foot[0])},${f(foot[1])}V${f(dot[1])}`} />
      <circle className="ei-dot ei-rv ei-rv--dot" cx={f(dot[0])} cy={f(dot[1])} r="4.5" />
    </g>
  );
  return { g, depth: p.x + p.y, pts: [...cornersOf(base), ...cornersOf(s2), dot], dot, name: b.name, href: b.href };
}

/** a district without a mark (the projects not named here): its plinth, and unless bare, one thin slab sitting on it. Never the raised stack:
    that marks a named project only (critic, 2026-12-12: raised blanks competed with the logos) */
function blank(p: Blank, k: number) {
  const s = p.s ?? 1, R = 64 * s, r = 46 * s;
  const base: B6 = [p.x - R, p.y - R, 2 * R, 2 * R, 0, 10 * s];
  const lid: B6 = [p.x - r, p.y - r, 2 * r, 2 * r, base[5], 9 * s * (p.h ?? 1)];
  return {
    g: <g key={`b${k}`} className="ei-d ei-d--blank"><Slab b={base} />{!p.bare && <g className="d-p"><Slab b={lid} /></g>}</g>,
    depth: p.x + p.y, pts: p.bare ? cornersOf(base) : [...cornersOf(base), ...cornersOf(lid)],
  };
}

/** a cluster of towers on a small platform: the other apps. Five shapes (2 to 5 towers, mixed footprints, uneven heights), so no two read alike and
    none reads as a bar chart (critic, 2026-12-12). Each tower: [x, y, w, d, h] from the platform's centre, its min corner; footprints never overlap */
const SHAPES: [number, number, number, number, number][][] = [
  [[-24, -24, 16, 16, 18], [0, -24, 14, 14, 32], [-24, 0, 14, 20, 10], [2, 4, 20, 16, 24]],
  [[-20, -20, 22, 22, 34], [8, 6, 14, 14, 16]],
  [[-26, -26, 12, 12, 14], [-10, -26, 12, 12, 26], [-26, -8, 14, 14, 22], [-6, -6, 18, 18, 34], [16, 8, 10, 12, 12]],
  [[-22, -20, 24, 12, 12], [-22, 0, 12, 20, 28], [4, 2, 16, 16, 20]],
  [[-24, -24, 12, 24, 24], [-8, -24, 20, 12, 14], [-8, -6, 12, 12, 30], [10, 8, 12, 12, 18]],
];
function cluster(x: number, y: number, k: number, s = 1) {
  const pl: B6 = [x - 30 * s, y - 30 * s, 60 * s, 60 * s, 0, 6 * s];
  const tw: B6[] = SHAPES[k % SHAPES.length].map(([dx, dy, w, d, h]) => [x + dx * s, y + dy * s, w * s, d * s, pl[5], h * s] as B6)
    .sort((a, b) => a[0] + a[2] / 2 + a[1] + a[3] / 2 - (b[0] + b[2] / 2 + b[1] + b[3] / 2));   // back to front
  return {
    g: <g key={`c${k}`} className="ei-c">{[<Slab key="p" b={pl} />, ...tw.map((t, i) => <g key={i} className="d-p"><Slab b={t} /></g>)]}</g>,
    depth: x + y, pts: [...cornersOf(pl), ...tw.flatMap(cornersOf)],
  };
}

type Layout = { places: Place[]; clusters: [number, number][] | [number, number, number][]; blanks?: Blank[]; drop: number; band?: number; lift?: number; dropOdd?: number; cs?: number; floor: [number, number, number, number] };
/** phones: three marks set close with their blank districts and towers, the same block's grammar at a size the marks and names hold */
const BM = {
  places: [gp(-1, 2, 0.84, 1.1), gp(0, 0, 0.88, 1.3), gp(2, 0, 0.82, 1)],
  blanks: [bare(-1, 1, 0.66), bare(1, 0, 0.7), bare(0, -1, 0.6), bare(1, -1, 0.55)],
  clusters: [tw(0, 1, 0.95), tw(-1, 0, 0.85), tw(2, 1, 0.85)],
};
/** the same, seen from the other side (u runs the other way), so the phone's second row is not the first again */
const flip = (m: typeof BM, sign: 1 | -1): Layout => ({
  places: m.places.map((p) => sign > 0 ? p : { ...p, x: p.y, y: p.x }),
  blanks: m.blanks.map((p) => sign > 0 ? p : { ...p, x: p.y, y: p.x }),
  clusters: m.clusters.map(([x, y, s]) => (sign > 0 ? [x, y, s] : [y, x, s]) as [number, number, number]),
  drop: 0, band: 30, lift: 0.7, floor: [-2.6 * G, -2.6 * G, 3.6 * G, 3.6 * G],
});
const LAYOUTS: Record<"a" | "am" | "b" | "bm" | "bn", Layout> = {
  bm: flip(BM, 1),
  bn: flip(BM, -1),
  // three in a row along the screen, the middle one forward (his sketch); towers in the gaps, behind and in front
  a: {
    places: [{ x: 0, y: 0 }, { x: 230, y: -170 }, { x: 400, y: -400 }],
    clusters: [[45, -165], [190, -10], [245, -365], [395, -215]],
    drop: 70, floor: [-170, -560, 560, 170],
  },
  // phones: A without the stagger (the middle name would sit alone below the others at that size)
  am: {
    places: [{ x: 0, y: 0 }, { x: 170, y: -170 }, { x: 340, y: -340 }],
    clusters: [[5, -165], [165, -5], [175, -335], [335, -175]],
    drop: 56, floor: [-170, -520, 520, 170],
  },
  // six in one dense block like his sketch: districts on a city-block grid, nearly touching, tower clusters in the notches (critic 2026-12-12:
  // the looser scatter still read as even). Grouped, not spaced: a pair, a three, one apart, at different depths, sizes and stack heights.
  // Only the named are raised; the rest of the ecosystem is flat plinths. Every name on one baseline under the block, each plumb line
  // dropping down an open street to it (no district in front of any line)
  b: {
    places: [gp(-1, 3, 0.78, 1.05), gp(-2, 1, 0.8, 1.3), gp(1, 2, 0.74, 0.95), gp(0, 0, 0.8, 1.35), gp(2, 1, 0.74, 1.1), gp(2, -1, 0.76, 1.2)],
    blanks: [bare(0, 2, 0.66), bare(-2, 2, 0.6), bare(1, 0, 0.72), bare(0, -1, 0.6), bare(3, -1, 0.55), bare(1, 3, 0.55), bare(-1, 0, 0.55)],
    clusters: [tw(-1, 1, 0.95), tw(1, -1, 0.9), tw(2, 0, 0.85), tw(0, 1, 0.9), tw(3, 1, 0.8)],
    drop: 0, band: 34, lift: 0.6, floor: [-3.6 * G, -2.6 * G, 4.6 * G, 4.6 * G],
  },
};

/** one drawing and its names; `uid` keeps its mask's ids apart from the other drawings on the page; `cls` (ei-stage--m) marks the phone's rows */
function Scene({ brands, layout, uid, cls = "" }: { brands: EcoBrand[]; layout: keyof typeof LAYOUTS; uid: string; cls?: string }) {
  const L = LAYOUTS[layout];
  // hover (or a name's focus): that district rises, its mark turns to colour, its line and name appear; a short grace on leave so the pointer can
  // travel from the drawing down to the name
  const [hot, setHot] = useState<number | null>(null);
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const on = (k: number) => { clearTimeout(t.current); setHot(k); };
  const off = () => { clearTimeout(t.current); t.current = setTimeout(() => setHot(null), 280); };
  const cs = L.clusters.map(([x, y, s], i) => cluster(x, y, i, s ?? L.cs ?? 1));
  const bs = (L.blanks ?? []).map((p, i) => blank(p, i));
  const mk = (drop: (i: number, foot: number) => number) => L.places.slice(0, brands.length).map((p, i) => district(brands[i], p, i, drop(i, district(brands[i], p, i, 0, L.lift).dot[1]), L.lift, hot === i));
  // band: every name on one line under the whole block, each plumb line run down to it through the gaps
  const low = L.band == null ? 0 : Math.max(...[...mk(() => 0), ...cs, ...bs].flatMap((it) => it.pts.map((q) => q[1])));
  const ds = mk((i, foot) => (L.band != null ? low + L.band - foot : i % 2 && L.dropOdd ? L.dropOdd : L.drop));
  const items = [...ds, ...cs, ...bs].sort((a, b) => a.depth - b.depth);
  const [fx0, fy0, fx1, fy1] = L.floor;
  const vb = vbox([...items.flatMap((it) => it.pts)], 26);
  const floor = grid(fx0, fx1, fy0, fy1, 0, Math.round((fx1 - fx0) / 40), Math.round((fy1 - fy0) / 40));
  const fc = P((fx0 + fx1) / 2, (fy0 + fy1) / 2);
  return (
    <div className={`ei-stage ${cls}`}>
      <svg className="ei-svg" viewBox={vb.s} data-draw="self" aria-hidden="true" focusable="false"
        onPointerOver={(e) => { const el = (e.target as Element).closest<SVGGElement>(".ei-d--named"); if (el) on(+el.dataset.k!); else off(); }}
        onPointerLeave={off}
        onClick={(e) => { const el = (e.target as Element).closest<SVGGElement>(".ei-d--named"); const h = el && ds[+el.dataset.k!]?.href; if (h) window.open(h, "_blank", "noopener"); }}>
        <defs>
          <radialGradient id={`ei-fade-${uid}`} cx={f(fc[0])} cy={f(fc[1])} r={f(vb.w * 0.52)} gradientUnits="userSpaceOnUse" gradientTransform={`translate(${f(fc[0])} ${f(fc[1])}) scale(1 0.62) translate(${f(-fc[0])} ${f(-fc[1])})`}>
            <stop offset="0.55" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
          <mask id={`ei-mask-${uid}`} maskUnits="userSpaceOnUse" x={f(vb.x)} y={f(vb.y)} width={f(vb.w)} height={f(vb.h)}>
            <rect x={f(vb.x)} y={f(vb.y)} width={f(vb.w)} height={f(vb.h)} fill={`url(#ei-fade-${uid})`} />
          </mask>
        </defs>
        <g className="ei-floor d-floor" mask={`url(#ei-mask-${uid})`}>{floor.map((d, i) => <path key={i} d={d} />)}</g>
        {items.map((it) => it.g)}
      </svg>
      {/* the names, in HTML so they stay crisp and in the page's type; each hangs under its dot */}
      <ul className="ei-names">
        {ds.map((d, i) => (
          <li key={d.name} className={`ei-name${hot === i ? " is-hot" : ""}`} style={{ left: pct(d.dot[0], vb.x, vb.w), top: pct(d.dot[1], vb.y, vb.h) }}
            onPointerEnter={() => on(i)} onPointerLeave={off}>
            {d.href ? <a href={d.href} target="_blank" rel="noreferrer" onFocus={() => on(i)} onBlur={off}>{d.name}</a> : d.name}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EcoIso({ brands, layout = "a", label = "Projects built on NEAR" }: { brands: EcoBrand[]; layout?: "a" | "b"; label?: string }) {
  const ref = useRef<HTMLElement>(null);
  useScrollMotion(ref, mountEco);
  return (
    <figure ref={ref} className={`ei ei--${layout}`} aria-label={label}>
      <Scene brands={brands} layout={layout} uid={layout} />
      {/* phones: A without its stagger; B's six as two blocks of three (the second seen from the other side), so the marks and names keep their size */}
      <div className="ei-m" aria-hidden="true">
        <Scene brands={brands.slice(0, 3)} layout={layout === "b" ? "bm" : "am"} uid={`${layout}m1`} cls="ei-stage--m" />
        {layout === "b" && <Scene brands={brands.slice(3, 6).reverse()} layout="bn" uid={`${layout}m2`} cls="ei-stage--m" />}
      </div>
    </figure>
  );
}

/** each drawing builds once it is well in view: the floor fades, the plinths' edges draw and their faces fill, then each raised stack and tower rises
    12 px and turns opaque within 0.12 s (nothing hangs half-transparent over another: critic, 2026-12-12), then the plumb lines and dots, and only
    then, from the timeline's own end, the names (CSS, .is-in) */
function mountEco(root: HTMLElement, { gsap, ScrollTrigger, reduced }: MotionCtx) {
  const stages = [...root.querySelectorAll<HTMLElement>(".ei-stage")];
  if (reduced || !stages.length) return;
  const off = stages.map((st) => {
    const svg = st.querySelector("svg[data-draw]")!;
    // what rises arrives whole: its own faces and edges are not built separately
    svg.querySelectorAll(".d-p .d-f, .d-p .d-e").forEach((el) => el.classList.remove("d-f", "d-e"));
    const q = (sel: string) => [...svg.querySelectorAll<SVGElement>(sel)];
    const floor = q(".d-floor"), edges = q(".d-e"), fills = q(".d-f"), pops = q(".d-p"), accents = q(".d-o");
    const tl = gsap.timeline({ paused: true });
    // (a set may be empty: the named districts' lines and dots are not built here, they show on hover; GSAP warns on an empty target)
    const set = (els: SVGElement[], v: gsap.TweenVars) => { if (els.length) gsap.set(els, v); };
    set(floor, { opacity: 0 }); set(edges, { strokeDasharray: "1 1", strokeDashoffset: 1 }); set(fills, { opacity: 0 });
    set(pops, { y: 12, opacity: 0 }); set(accents, { opacity: 0 });
    if (floor.length) tl.to(floor, { opacity: 1, duration: 0.9, ease: "power2.out" }, 0);
    if (edges.length) tl.to(edges, { strokeDashoffset: 0, duration: 0.8, ease: "power2.inOut", stagger: 0.05 }, 0.1);
    if (fills.length) tl.to(fills, { opacity: 1, duration: 0.5, ease: "power2.out", stagger: 0.04 }, 0.45);
    pops.forEach((el, k) => {
      const at = 0.8 + k * Math.min(0.06, 1 / pops.length);
      tl.to(el, { y: 0, duration: 0.55, ease: "back.out(1.5)" }, at).to(el, { opacity: 1, duration: 0.12, ease: "none" }, at);
    });
    if (accents.length) tl.to(accents, { opacity: 1, duration: 0.4, ease: "power2.out", stagger: 0.03 }, ">-0.1");
    tl.call(() => st.classList.add("is-in"), [], ">-0.1");
    st.classList.add("is-armed");
    const t = ScrollTrigger.create({ trigger: svg, start: "top 80%", once: true, onEnter: () => tl.play() });
    return () => { t.kill(); tl.kill(); st.classList.remove("is-armed", "is-in"); };
  });
  return () => off.forEach((o) => o());
}
