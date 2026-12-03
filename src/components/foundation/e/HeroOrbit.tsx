"use client";
// Foundation's hero drawing: the Figma art (TJ38G7245lEghviUBaCTFJ 1202:610, "E_orbita"), inlined from ./orbit-art.ts (scripts/iso-prep-foundation.mjs then
// scripts/iso-clean.mjs). A dotted disc; on it an orbit ring with four nodes, a crew on a pedestal by each node and two at the sides, the green
// glass core in the middle with its cube; two green satellites off the rim on dotted leads; the members (the grey rings and the green one) around it.
// The loop (12 s, ../../../lib/motion/loop.ts; it runs on its own, no scroll or pointer, and ends where it starts):
//   · the disc's dot field drifts one lattice step along its iso axis, so it slides and lands on itself;
//   · two green pulses run the orbit ring (one lap per loop, half a lap apart); as a pulse passes a node, that node's dotted lead to its crew lights;
//   · the crews ride up and down a few units, out of phase, like boats at a quay; the cube in the core rises and settles twice;
//   · each satellite sends a packet down its lead to the rim (twice per loop), and floats a little;
//   · the green member breathes and rings out twice; the grey members bob, out of phase.
// Reduced motion: the art as drawn, still. Decorative (aria-hidden): the headline carries the meaning.
import { useRef } from "react";
import { useLoop, cyc, wave, bump, setT, setO, type Loop } from "@/lib/motion/loop";
import { ART } from "./orbit-art";

const T = 12;
const NS = "http://www.w3.org/2000/svg";
const GREEN = "#00DC8D";
// the orbit ring (B_orbita's ellipse): centre and radii, and its four nodes' angles (where the leads start)
const O = { cx: 728.95, cy: 576.1, rx: 357.9, ry: 206.6 };
const NODE_A = [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4];
// the disc's lattice step (scripts/iso-prep-foundation.mjs)
const STEP: [number, number] = [22.583, 13.04];
// the crews' centres (C_crews), to sort its anonymous parts into crews; the last is the core
const CREWS: [number, number][] = [[550, 380], [908, 380], [1087, 545], [370, 520], [908, 740], [550, 730], [729, 500]];

const dot = (r: number, fill: string) => { const c = document.createElementNS(NS, "circle"); c.setAttribute("r", String(r)); c.setAttribute("fill", fill); return c; };
const angDist = (a: number, b: number) => { let d = Math.abs(a - b) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return d; };

function make(svg: SVGSVGElement): Loop | null {
  const q = (n: string) => svg.querySelector<SVGGElement>(`[data-n="${n}"]`);
  const field = svg.querySelector<SVGRectElement>('[data-n="A1_puntos"] rect');
  const orbit = q("B_orbita"), crews = q("C_crews"), sats = q("D_satelites");
  if (!field || !orbit || !crews || !sats) return null;

  // the orbit's leads: its mid-sized parts (the ring is the biggest, the node dots the smallest), matched to the nearest node
  const parts = Array.from(orbit.children) as SVGGraphicsElement[];
  const box = (e: SVGGraphicsElement) => e.getBBox();
  const leads: (SVGGraphicsElement | null)[] = [null, null, null, null];
  for (const e of parts) {
    const b = box(e);
    if (b.width < 40 || b.width > 400) continue;
    const a = Math.atan2((b.y + b.height / 2 - O.cy) / O.ry, (b.x + b.width / 2 - O.cx) / O.rx);
    let best = 0;
    NODE_A.forEach((n, i) => { if (angDist(a, n) < angDist(a, NODE_A[best])) best = i; });
    leads[best] = e;
  }
  const pulses = [dot(7, GREEN), dot(7, GREEN)];
  pulses.forEach((p) => orbit.appendChild(p));

  // the crews: C_crews' parts are anonymous, so each goes to the nearest crew centre, wrapped in a <g> we can move
  const groups = CREWS.map(() => document.createElementNS(NS, "g"));
  const kids = Array.from(crews.children) as SVGGraphicsElement[];
  const home = kids.map((e) => { const b = box(e); const x = b.x + b.width / 2, y = b.y + b.height / 2; let k = 0, d = Infinity; CREWS.forEach(([cx, cy], i) => { const dd = (x - cx) ** 2 + (y - cy) ** 2; if (dd < d) { d = dd; k = i; } }); return k; });
  // each crew's <g> takes the place of its first part, so the crews keep the art's painting order
  kids.forEach((e, i) => { const g = groups[home[i]]; if (!g.parentNode) crews.insertBefore(g, e); g.appendChild(e); });
  // the core's cube: its small parts above the glass floor (the cube sits at ~(729, 548))
  const core = groups[CREWS.length - 1];
  const cube = document.createElementNS(NS, "g");
  for (const e of Array.from(core.children) as SVGGraphicsElement[]) {
    const b = box(e);
    if (b.width <= 72 && b.height <= 84 && b.x >= 690 && b.y >= 505) { if (!cube.parentNode) core.insertBefore(cube, e); cube.appendChild(e); }   // in the glass, before its front walls
  }

  // the satellites: their leads (the two dotted lines, mid-sized) run cube → rim; a packet rides each
  const sKids = Array.from(sats.children) as SVGGraphicsElement[];
  const R = { x0: 1346, y0: 557, x1: 1226, y1: 487 }, L = { x0: 134, y0: 675, x1: 254, y1: 604 };
  const satR = document.createElementNS(NS, "g"), satL = document.createElementNS(NS, "g");
  for (const e of sKids) { const b = box(e); if (b.width < 60) (b.x > 700 ? satR : satL).appendChild(e); }
  sats.append(satR, satL);
  const packets = [dot(4.5, GREEN), dot(4.5, GREEN)];
  packets.forEach((p) => sats.appendChild(p));

  // the members
  const lead = q("Ellipse 1"), greys = ["Ellipse 2", "Ellipse 3", "Ellipse 4", "Ellipse 5"].map(q);
  const ring = lead?.cloneNode() as SVGCircleElement | undefined;
  if (lead && ring) { ring.removeAttribute("id"); ring.removeAttribute("data-n"); ring.setAttribute("fill", "none"); ring.setAttribute("stroke", GREEN); ring.setAttribute("stroke-width", "3"); lead.before(ring); }
  for (const e of [ring, lead, ...greys]) if (e) { e.style.transformBox = "fill-box"; e.style.transformOrigin = "50% 50%"; }

  const frame = (t: number) => {
    // the field: one lattice step per loop
    const f = cyc(t, T);
    setT(field, `translate(${(STEP[0] * f).toFixed(2)}px, ${(STEP[1] * f).toFixed(2)}px)`);

    // the pulses and the leads they light
    const lit = [0, 0, 0, 0];
    pulses.forEach((p, k) => {
      const a = 2 * Math.PI * cyc(t, T, k / 2);
      setT(p, `translate(${(O.cx + O.rx * Math.cos(a)).toFixed(1)}px, ${(O.cy + O.ry * Math.sin(a)).toFixed(1)}px)`);
      NODE_A.forEach((n, i) => { const d = angDist(a, n); if (d < 0.9) lit[i] = Math.max(lit[i], Math.cos((d / 0.9) * (Math.PI / 2)) ** 2); });
    });
    leads.forEach((e, i) => setO(e, 0.45 + 0.55 * lit[i]));

    // the crews ride; the core's cube rises twice
    groups.forEach((g, i) => { if (i < CREWS.length - 1) setT(g, `translate(0px, ${(-5 * (0.5 + 0.5 * wave(t, T, i / 6))).toFixed(2)}px)`); });
    setT(cube, `translate(0px, ${(-16 * bump(cyc(t, T, 0, 2), 0.1, 0.9)).toFixed(2)}px)`);

    // the satellites float; their packets run cube → rim, twice per loop
    setT(satR, `translate(0px, ${(4 * wave(t, T, 0.1)).toFixed(2)}px)`);
    setT(satL, `translate(0px, ${(4 * wave(t, T, 0.6)).toFixed(2)}px)`);
    [R, L].forEach((ln, k) => {
      const p = cyc(t, T, k * 0.25, 2), u = Math.min(1, p / 0.7);
      setT(packets[k], `translate(${(ln.x0 + (ln.x1 - ln.x0) * u).toFixed(1)}px, ${(ln.y0 + (ln.y1 - ln.y0) * u).toFixed(1)}px)`);
      setO(packets[k], bump(p, 0, 0.75));
    });

    // the members: the green one breathes and rings out; the greys bob
    const b = 0.5 + 0.5 * wave(t, T, 0.75, 2);
    setT(lead, `scale(${(1 + 0.04 * b).toFixed(4)})`);
    const r = cyc(t, T, 0, 2);
    setT(ring, `scale(${(1 + 0.55 * r).toFixed(4)})`);
    setO(ring, 0.6 * (1 - r) * Math.min(1, r * 8));
    greys.forEach((g, i) => setT(g, `translate(0px, ${(-6 * wave(t, T, i / 4 + 0.15)).toFixed(2)}px)`));
  };
  // back to the art as drawn (the regrouping included), so a second mount (React's dev double effect) starts from the same markup
  const reset = () => { svg.innerHTML = ART.svg; };
  return { T, frame, reset };
}

export function HeroOrbit() {
  const ref = useRef<SVGSVGElement>(null);
  useLoop(ref, make);
  return (
    <div className="fe-art fe-orbit" aria-hidden="true">
      {/* the Figma frame cropped to the drawing (the satellites on the sides, the green member on top, the grey ones under the rim) */}
      <svg ref={ref} className="fe-orbit__svg" viewBox="50 120 1390 830" fill="none" focusable="false" dangerouslySetInnerHTML={{ __html: ART.svg }} />
    </div>
  );
}
