// Quantum Security's hero drawing, loaded after the arrival (HeroLattice.tsx renders its box; shared/iso/ArrivingIso.tsx loads this, draws it in, then
// loops): the Figma art (node 1280:185, "Q2_reticula_cilindro"; ./hero-art.ts, cleaned with the export's backdrop "Fondo_color" renamed "fondo" so
// scripts/iso-clean.mjs drops it and the drawing sits on the page's paper). A round white dish on the dotted floor with a dashed ring, a lattice of
// white nodes standing on it (the lattice of lattice-based, post-quantum cryptography) with one node ringed in green (the account's key), and a curved
// wall of green glass wrapping it (the shield), open at the back right.
// The loop (T = 14 s of beats, played PACE = 1.2 times as fast, so 11.7 s on screen; src/lib/motion/loop.ts; no scroll, no pointer). Dec 7 review: the
// wall turns, so the lattice at its middle shows:
//   the wall turns round the dish, softly and without stopping, one whole turn a loop at an even speed; its opening faces us halfway through (5.25 s);
//   the key rotates, also without stopping: the green ring hops round one face of the lattice, node to node along its edges (down-left, up, up-right,
//     down home), twice round a loop, eight hops back to back of 1.75 s each. Each edge it crosses lights green as it goes and fades after; the ring
//     gives a small pulse as it leaves each node;
//   all the time: the lattice's nodes breathe (a slow 4 % swell, rippling down the lattice twice a loop) and the dish's dashed ring crawls round by two
//     dashes a loop (it is redrawn as one dashed ellipse, so a whole-dash offset lands on itself).
// The wall is drawn here, not taken from the Figma export, so it can turn: the export's faceted cylinder measured (the WALL constants: a 252° arc of 36
// facets of 7°, 403 tall, its glass 12 units thick) and rebuilt each frame at its turn, the facets facing us drawn on the outside, the far ones on the
// inside, with the same fills and outlines. At turn 0 it is the export, to within a fraction of a unit.
// The glass (client, Dec 3): FROST = what stands behind the front of the wall is seen frosted: a blurred copy of the floor, the dish and the lattice
// (as drawn: that copy never changes, so nothing in it asks for a new blur) clipped to the front panels (the clip follows the turn), and over it a blurred twin of the moving pieces (the key and
// its lit edges) that gets the same transforms each frame. GRAIN = a faint fixed grain on the whole wall: feTurbulence noise, drawn once into an
// image (an SVG data URL) and tiled with a pattern, so it is not re-filtered when the scene under it moves. Either can be switched off below.
// Transforms, opacity and stroke-dashoffset move, and the wall's paths are rewritten as it turns. make() reads and writes only inside the svg it is given (ArrivingIso has just put ART.svg in):
// the extra pieces are added then, from the markup and the constants below; no layout reads. reset() puts the markup back as drawn. Reduced motion:
// the art, still (ArrivingIso). Decorative: the headline carries the meaning.
import { bump, ramp, setO, setT, wave, type Loop } from "@/lib/motion/loop";
import { ART } from "./hero-art";

export { ART };

/** frosted glass: the lattice behind the wall's front panels is seen blurred */
const FROST = true;
/** a faint grain on the glass wall */
const GRAIN = true;

const NS = "http://www.w3.org/2000/svg";
const T = 14;
/** the beats below are written in seconds of the Dec 3 loop; it plays them this many times as fast (Nikita, Dec 7: the heroes waited too long) */
const PACE = 1.2;
/** the frost's blur (drawing units; the drawing shows at ~0.37 css px a unit on desktop) */
const FROST_SD = 6;
/** the grain's strength */
const GRAIN_O = 0.07;
/** the key's face of the lattice, in hop order: home (the green ring), down-left, up, up-right, home again (every edge is 129.3 long) */
const PATH: [number, number][] = [[868.3, 541.3], [756.3, 605.9], [756.3, 476.6], [868.3, 412], [868.3, 541.3]];
const EDGE = 129.3;
const LAPS = 2, HOP = T / (4 * LAPS);   // eight hops a loop, back to back
const LIFT = 14;                                // how high a hop arcs
/** the wall, measured from the export: centre, the top and bottom rims' y, the outside and inside radii, the arc (deg) and its facets */
const WALL = { cx: 868.3, top: 308.6, bot: 711.9, out: [430.6, 248.6], in: [418.2, 241.4], from: 9, facets: 36, step: 7 } as const;
/** the dish's dashed ring (Figma: 188 dashes of ~4.6 round an ellipse, the first centred on its right end) */
const RING = { cx: 868.3, cy: 711.9, rx: 455.9, ry: 263.3, n: 188, dash: 0.376 };
const PAPER = "#F5F4F1";

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const D2R = Math.PI / 180;
const f1 = (n: number) => n.toFixed(1);
/** a point on one of the wall's rims: angle (deg), y of the rim, radii */
const at = (deg: number, y: number, r: readonly [number, number]) => `${f1(WALL.cx + r[0] * Math.cos(deg * D2R))} ${f1(y + r[1] * Math.sin(deg * D2R))}`;
/** a run of points along a rim from a to b (deg), every facet corner between them included */
const arcPts = (a: number, b: number, y: number, r: readonly [number, number], corners: number[]) => {
  const ks = [a, ...corners.filter((c) => (a < b ? c > a && c < b : c < a && c > b)), b];
  if (a > b) ks.sort((x, z) => z - x); else ks.sort((x, z) => x - z);
  return ks.map((k) => at(k, y, r));
};
/** where sin(deg) changes sign (0° and 180° on each turn) inside [a, b]: the wall's silhouettes */
const turns = (a: number, b: number) => { const o: number[] = []; for (let k = Math.ceil(a / 180) * 180; k < b; k += 180) if (k > a) o.push(k); return o; };
const facing = (deg: number) => Math.sin(deg * D2R) > 0;   // the outside faces us (the near half)

/** the wall at turn phi (deg): its fills (the bottom and top rims, the far facets inside, the near facets outside) and its outlines, as path data */
function wallAt(phi: number) {
  const a0 = WALL.from + phi, a1 = a0 + WALL.facets * WALL.step;
  const corners = Array.from({ length: WALL.facets + 1 }, (_, k) => a0 + k * WALL.step);
  const quad = (a: number, b: number, r: readonly [number, number]) => `M${at(a, WALL.top, r)}L${at(b, WALL.top, r)}L${at(b, WALL.bot, r)}L${at(a, WALL.bot, r)}Z`;
  let near = "", far = "";
  for (let k = 0; k < WALL.facets; k++) {
    const a = corners[k], b = corners[k + 1];
    if (facing((a + b) / 2)) near += quad(a, b, WALL.out); else far += quad(a, b, WALL.in);
  }
  const rim = (y: number) => `M${[...arcPts(a0, a1, y, WALL.out, corners), ...arcPts(a1, a0, y, WALL.in, corners)].join("L")}Z`;
  // outlines: both top rims, end to end; the bottom rims where they are seen (the outside's near half, the inside's far half); the ends' caps and
  // edges; the silhouettes where the outside turns away
  const sil = turns(a0, a1);
  const spans = (want: boolean) => {
    const cuts = [a0, ...sil, a1], o: [number, number][] = [];
    for (let i = 0; i < cuts.length - 1; i++) if (facing((cuts[i] + cuts[i + 1]) / 2) === want) o.push([cuts[i], cuts[i + 1]]);
    return o;
  };
  const run = (a: number, b: number, y: number, r: readonly [number, number]) => `M${arcPts(a, b, y, r, corners).join("L")}`;
  let lines = run(a0, a1, WALL.top, WALL.out) + run(a0, a1, WALL.top, WALL.in);
  spans(true).forEach(([a, b]) => { lines += run(a, b, WALL.bot, WALL.out); });
  spans(false).forEach(([a, b]) => { lines += run(a, b, WALL.bot, WALL.in); });
  const v = (deg: number, r: readonly [number, number]) => `M${at(deg, WALL.top, r)}L${at(deg, WALL.bot, r)}`;
  // the two cut ends: the glass's thickness as a face of its own (outside and inside edges, top and bottom caps), so the wall reads as a solid sheet
  let ends = "";
  for (const e of [a0, a1]) {
    ends += `M${at(e, WALL.top, WALL.out)}L${at(e, WALL.top, WALL.in)}L${at(e, WALL.bot, WALL.in)}L${at(e, WALL.bot, WALL.out)}Z`;
    lines += `M${at(e, WALL.top, WALL.out)}L${at(e, WALL.top, WALL.in)}M${at(e, WALL.bot, WALL.out)}L${at(e, WALL.bot, WALL.in)}`;
    lines += v(e, WALL.out) + v(e, WALL.in);
  }
  sil.forEach((k) => { lines += v(k, WALL.out) + v(k, WALL.in); });
  return { near, far, ends, top: rim(WALL.top), bot: rim(WALL.bot), lines };
}
/** the wall's turn at t (deg, the way the drawing's angles run: from the right, towards us): one whole turn a loop, at an even speed */
const turnAt = (t: number) => (360 * t) / T;

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}
/** a copy with no ids or layer names (so queries and url(#…) keep finding the originals) */
function bare<E extends Element>(e: E) {
  const c = e.cloneNode(true) as E;
  [c, ...c.querySelectorAll("[id], [data-n]")].forEach((x) => { x.removeAttribute("id"); x.removeAttribute("data-n"); });
  return c;
}
/** a node's centre from its path (Figma draws each circle from its bottom point: "M cx cy+r C …") */
function centre(p: Element, r: number): [number, number] {
  const n = (p.getAttribute("d") ?? "").match(/-?\d*\.?\d+/g)?.map(Number) ?? [0, 0];
  return [n[0], n[1] - r];
}

/** the grain's tile: fractal noise, its brighter half as white specks and its darker half as dark ones (so it adds texture without tinting the glass) */
const NOISE = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><filter id="n" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' +
  '<feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch" result="t"/>' +
  '<feColorMatrix in="t" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  4 0 0 0 -2" result="w"/>' +
  '<feColorMatrix in="t" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -3 0 0 0 1.4" result="k"/>' +
  '<feMerge><feMergeNode in="w"/><feMergeNode in="k"/></feMerge></filter><rect width="256" height="256" filter="url(#n)"/></svg>');

export function make(svg: SVGSVGElement): Loop | null {
  const q = (n: string) => svg.querySelector<SVGGElement>(`[data-n="${n}"]`);
  const floor = q("Fondo"), base = q("Base"), ringG = q("Base_anillo"), lattice = q("Reticula"), edges = q("Reticula_aristas"), nodesG = q("Reticula_nodos");
  const keyFill = q("Nodo_centro"), glass = q("Cilindro_vidrio"), wall = q("Cilindro_vidrio_curvo");
  const nodes = nodesG ? [...nodesG.children] : [];
  const keyCap = nodes[nodes.length - 1];
  if (!floor || !base || !ringG || !lattice || !edges || !nodesG || !keyFill || !glass || !wall || !keyCap) return null;
  const added: Element[] = [];
  const add = <E extends Element>(e: E, parent: Element, before: Node | null = null) => { parent.insertBefore(e, before); added.push(e); return e; };
  const defs = add(el("defs", {}), svg, svg.firstChild);
  const P = "quantum-hero";

  // the wall, drawn here so it can turn (wallAt): the export's paths out, ours in, in the same order (the fills, then the outlines over them)
  wall.replaceChildren();
  const G = "#00DC8D", line = { stroke: "#111111", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round", fill: "none" };
  const wBot = add(el("path", { fill: G, "fill-opacity": 0.05 }), wall), wFar = add(el("path", { fill: G, "fill-opacity": 0.12 }), wall);
  const wNear = add(el("path", { fill: G, "fill-opacity": 0.12 }), wall), wEnds = add(el("path", { fill: G, "fill-opacity": 0.3 }), wall);
  const wTop = add(el("path", { fill: G, "fill-opacity": 0.07 }), wall);
  const wLines = add(el("path", line), wall);
  // the clips that follow it: the near facets (the frost shows through them), and every glass fill (the grain)
  const clipOf = (id: string) => { const c = add(el("clipPath", { id, clipPathUnits: "userSpaceOnUse" }), defs); const p = el("path", {}); c.appendChild(p); return p; };
  const cFront = clipOf(`${P}-front`), cWall = clipOf(`${P}-wall`);
  let phiNow = "";
  const drawWall = (phi: number) => {
    const k = phi.toFixed(2);
    if (k === phiNow) return;
    phiNow = k;
    const w = wallAt(phi);
    wBot.setAttribute("d", w.bot); wFar.setAttribute("d", w.far); wNear.setAttribute("d", w.near); wEnds.setAttribute("d", w.ends); wTop.setAttribute("d", w.top); wLines.setAttribute("d", w.lines);
    cFront.setAttribute("d", w.near || "M0 0Z"); cWall.setAttribute("d", w.bot + w.far + w.near + w.ends + w.top);
  };
  drawWall(0);

  // the frost's source: the scene under the glass as drawn (paper, floor, dish, lattice without the key), kept in <defs> and never touched again
  let frostSrc: SVGGElement | null = null;
  if (FROST) {
    const f = add(el("filter", { id: `${P}-frost`, filterUnits: "userSpaceOnUse", x: 380, y: 260, width: 980, height: 760, "color-interpolation-filters": "sRGB" }), defs);
    f.appendChild(el("feGaussianBlur", { stdDeviation: FROST_SD }));
    const g = add(el("filter", { id: `${P}-frost-twin`, x: "-50%", y: "-50%", width: "200%", height: "200%", "color-interpolation-filters": "sRGB" }), defs);
    g.appendChild(el("feGaussianBlur", { stdDeviation: FROST_SD }));
    frostSrc = el("g", { id: `${P}-frost-src` });
    frostSrc.appendChild(el("rect", { x: 380, y: 260, width: 980, height: 760, fill: PAPER }));
    [floor, base, lattice].forEach((x) => frostSrc!.appendChild(bare(x)));
    // the key is not in it: it moves (its frosted look is the twin below)
    const fn = frostSrc.lastElementChild?.lastElementChild;   // the copied Reticula_nodos
    if (fn) { fn.children[13]?.remove(); fn.lastElementChild?.remove(); }
    defs.appendChild(frostSrc);
  }

  // the key and the edges it lights: the trails under the nodes, the ring (its green disc and white cap) above them all
  const mkTrails = () => {
    const g = el("g", { "data-q": "trails" });
    for (let i = 0; i < PATH.length - 1; i++) {
      const [a, b] = [PATH[i], PATH[i + 1]];
      const p = el("path", { d: `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`, stroke: "#00DC8D", "stroke-width": 4.2, "stroke-linecap": "round" });
      p.style.strokeDasharray = `${EDGE} ${EDGE}`;
      g.appendChild(p);
    }
    return g;
  };
  const trailsG = add(mkTrails(), lattice, nodesG);
  const keyG = add(el("g", {}), lattice);
  keyG.append(keyFill, keyCap);
  const keys: Element[] = [keyG], trails: Element[][] = [[...trailsG.children]];

  // the dish's ring, redrawn as one dashed ellipse (the Figma dashes are separate strokes: they could not crawl)
  ringG.querySelector("path")?.remove();
  const ring = add(el("ellipse", { cx: RING.cx, cy: RING.cy, rx: RING.rx, ry: RING.ry, stroke: "#111111", "stroke-opacity": 0.6, "stroke-width": 1.8,
    "stroke-linecap": "round", pathLength: RING.n, "stroke-dasharray": `${RING.dash} ${1 - RING.dash}` }), ringG);

  // the frost: the blurred scene, then the blurred twin of the moving pieces, both seen only through the front panels, under the glass
  if (FROST) {
    const frost = add(el("g", { "clip-path": `url(#${P}-front)`, "data-q": "frost" }), glass.parentNode as Element, glass);
    frost.appendChild(el("use", { href: `#${P}-frost-src`, filter: `url(#${P}-frost)` }));
    const twin = el("g", { filter: `url(#${P}-frost-twin)` });
    const tt = bare(trailsG), tk = bare(keyG);
    twin.append(tt, tk);
    frost.appendChild(twin);
    keys.push(tk); trails.push([...tt.children]);
  }

  // over the glass fills, under its outlines: the grain
  if (GRAIN) {
    const over = add(el("g", { "clip-path": `url(#${P}-wall)` }), wall, wLines);
    const pat = add(el("pattern", { id: `${P}-grain`, patternUnits: "userSpaceOnUse", width: 560, height: 560 }), defs);
    pat.appendChild(el("image", { href: NOISE, width: 560, height: 560, preserveAspectRatio: "none" }));
    over.appendChild(el("rect", { x: 430, y: 55, width: 870, height: 915, fill: `url(#${P}-grain)`, opacity: GRAIN_O }));
  }

  // the nodes that breathe: all but the key's two (behind the near facets the frost's still copy covers them; as the wall turns they come out)
  const breathe = nodes.filter((n) => n !== keyCap && n !== keyFill).map((n) => {
    const [x, y] = centre(n, 17.6);
    (n as SVGElement).style.transformBox = "fill-box"; (n as SVGElement).style.transformOrigin = "50% 50%";
    return { n, ph: (y - 282.7) / 1100 + (x - 644.4) / 3600 };
  });
  keys.forEach((k) => { (k as SVGElement).style.transformBox = "fill-box"; (k as SVGElement).style.transformOrigin = "50% 50%"; });

  return {
    T: T / PACE,
    frame(time) {
      const t = time * PACE;
      // 2 the key's hops, back to back, and the edge under each lighting as it goes
      const j = Math.floor(t / HOP) % (4 * LAPS), u = t / HOP - Math.floor(t / HOP), e = ease(u);
      const [a, b] = [PATH[j % 4], PATH[(j % 4) + 1]];
      const dx = a[0] - PATH[0][0] + (b[0] - a[0]) * e, dy = a[1] - PATH[0][1] + (b[1] - a[1]) * e - Math.sin(Math.PI * u) * LIFT;
      const pulse = bump(u, 0, 0.35);
      const lit = [0, 0, 0, 0], drawn = [0, 0, 0, 0];
      for (let i = 0; i < 4; i++) {
        // the time since this edge's last crossing began (it is crossed once a lap)
        let since = Infinity;
        for (let l = 0; l < LAPS; l++) { let d = t - (i + 4 * l) * HOP; if (d < 0) d += T; since = Math.min(since, d); }
        if (since < HOP) { drawn[i] = ease(since / HOP); lit[i] = 0.15 + 0.85 * ramp(since / HOP, 0, 0.4); }
        else { drawn[i] = 1; lit[i] = 1 - ramp(since, HOP + 0.2, HOP + 1.4); }
      }
      const kt = `translate(${dx.toFixed(2)}px,${dy.toFixed(2)}px) scale(${(1 + 0.06 * pulse).toFixed(4)})`;
      keys.forEach((k) => setT(k, kt));
      trails.forEach((tr) => tr.forEach((p, i) => {
        setO(p, lit[i]);
        const off = (EDGE * (1 - drawn[i])).toFixed(1), s = (p as SVGElement).style;
        if (s.strokeDashoffset !== off) s.strokeDashoffset = off;
      }));
      // 1 the wall turns
      drawWall(turnAt(t));
      // the nodes breathe; the ring crawls
      breathe.forEach((b) => setT(b.n, `scale(${(1 + 0.02 * (1 - wave(t, T, b.ph, 2))).toFixed(4)})`));
      const off = (RING.dash / 2 - (2 * t) / T).toFixed(3);
      if (ring.style.strokeDashoffset !== off) ring.style.strokeDashoffset = off;
    },
    // the markup as drawn again (the added pieces, the moved key and every inline style gone), so a second mount starts clean
    reset() { svg.innerHTML = ART.svg; },
  };
}
