// Economics X's hero drawing, loaded after the arrival (HeroIso.tsx renders its box; shared/iso/ArrivingIso.tsx loads this, draws it in, then loops): the
// Figma art (node 1237:56079, "R02_V3"; ./hero-art.ts). NEAR's economy on a plinth: a green glass base, a white slab on it, glass towers and white blocks
// round the edge (the things people use), the network's glass chip in the middle with its green stack of value, and small fichas (fees) between the blocks
// and the chip, each on its dotted guide.
// The loop (T = 15 s, src/lib/motion/loop.ts; no scroll, no pointer). Dec 7 review: the stack used to sink back into the chip, which read as money lost;
// now it grows from nothing and rises out of frame:
//   1 grow (0.8–9.7 s): the chip starts empty; one by one, twelve fichas slide from their blocks along their guides into the chip (the four take turns,
//     the back two passing under its glass, the front two fading at its edge); the chip glows faintly as each arrives and the stack is pushed up one
//     coin out of the chip (a new coin from below, not dropped from above), 1 → 12; the towers rise with it, a little each, staggered, the value inside the tall one most; each ficha comes out of its block again a beat later;
//   2 rise (10–12.6 s): the stack lifts away, the top coin first, each a beat behind the one above, up and out of the frame, fading as it goes; a soft light
//     runs along the green base's front edge and the towers settle;
//   3 rest (12.6–15 s): the chip empty, and the loop starts again from nothing.
// The drawn art keeps its nine coins (the still state for reduced motion); the loop hides them at t = 0, before the lines draw in.
// Only transforms and opacity move. make() reads and writes only inside the svg it is given (ArrivingIso has just put ART.svg in): the extra pieces (the
// clone coins, the chip's glow, the edge light) are added then, copied from the Figma paths; no layout reads (no getBBox / lengths).
// reset() puts the markup back as drawn. Reduced motion: the art, still (ArrivingIso). Decorative: the headline carries the meaning.
import { bump, ramp, setO, setT, type Loop } from "@/lib/motion/loop";
import { ART } from "./hero-art";

export { ART };

const NS = "http://www.w3.org/2000/svg";
const T = 15;
/** a coin's height in the stack (Figma: 9 coins, 811.5 → 695.3) */
const STEP = (811.5 - 695.3) / 8;
/** coins drawn in the art, and coins at the stack's fullest (the rest are clones of the top one) */
const DRAWN = 9, FULL = 12;
/** the arrivals (s), one coin each: every 0.75 s from 0.8 s */
const ARRIVE = Array.from({ length: FULL }, (_, j) => 0.8 + 0.75 * j);
/** the fichas by data-n, taking turns: travel direction into the chip (screen units per unit), how far in, how far back into the block */
const FICHA: { n: string; d: [number, number]; into: number; out: number }[] = [
  { n: "ficha_1", d: [1, 0.5774], into: 58, out: 40 },
  { n: "ficha_5", d: [-1, -0.5774], into: 44, out: 34 },
  { n: "ficha_2", d: [-1, 0.5774], into: 58, out: 40 },
  { n: "ficha_4", d: [1, -0.5774], into: 44, out: 34 },
];
/** the rise: when the top coin leaves, the beat between coins, each coin's flight (s), and how far it goes up (out of the frame) */
const RISE = { at: 10, beat: 0.09, fly: 1.5, dy: 620 };
/** a coin's push out of the chip (s after its ficha arrives) */
const DROP: [number, number] = [0.1, 0.75];
/** the towers: how much each rises (scaleY from its foot) at the stack's fullest, and its lag (s) */
const TOWERS: { n: string; amp: number; lag: number }[] = [
  { n: "valor", amp: 0.14, lag: 0.1 },
  { n: "B1_torre_alta", amp: 0.03, lag: 0.25 },
  { n: "B2_torre_izq", amp: 0.045, lag: 0.4 },
  { n: "B3_torre_der", amp: 0.045, lag: 0.55 },
  { n: "B4_torre_der_frente", amp: 0.05, lag: 0.7 },
];

const ease = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2);
const out3 = (u: number) => 1 - (1 - u) ** 3;
const in3 = (u: number) => u * u * u;
/** u (0..1) through [a, b] seconds, wrapped into the loop */
const win = (t: number, a: number, b: number) => { let x = t - a; if (x < 0) x += T; return x <= b - a ? x / (b - a) : -1; };
/** when coin k (0 = the bottom one) leaves in the rise */
const leaves = (k: number) => RISE.at + (FULL - 1 - k) * RISE.beat;

/** the coins on the stack at t, 0..1 of the fullest (eased): in as they drop, out as they rise */
function value(t: number) {
  let v = 0;
  ARRIVE.forEach((a, k) => { v += ramp(t, a + DROP[0], a + DROP[1]) - ramp(t, leaves(k), leaves(k) + RISE.fly * 0.6); });
  return v / FULL;
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

export function make(svg: SVGSVGElement): Loop | null {
  const q = (n: string) => svg.querySelector<SVGGElement>(`[data-n="${n}"]`);
  const pile = q("D1_pila_valor"), chip = q("C1_chip_vidrio"), base = q("A1_base_inferior_vidrio");
  const fichas = FICHA.map((f) => q(f.n));
  if (!pile || !chip || !base || fichas.some((f) => !f)) return null;
  const added: Element[] = [];
  const add = <E extends Element>(e: E, parent: Element, before: Node | null = null) => { parent.insertBefore(e, before); added.push(e); return e; };
  const defs = add(el("defs", {}), svg, svg.firstChild);

  // the stack: each drawn coin (four paths: side, top, their two outlines) in its own group, three clones of the top coin over them, all in one column
  // cut along the bottom coin's foot (a sleeve in the chip), so the column can rise out of the chip; the foot's outline drawn over it
  const parts = [...pile.children];
  const clip = add(el("clipPath", { id: "economics-x-foot", clipPathUnits: "userSpaceOnUse" }), defs);
  clip.appendChild(el("path", { d: "M800 826H822.6A59.2 34.2 0 0 0 941 826H964V0H800Z" }));
  const sleeve = add(el("g", { "clip-path": "url(#economics-x-foot)" }), pile);
  const col = el("g", {}); sleeve.appendChild(col);
  const coins: SVGGElement[] = [];
  for (let k = 0; k < DRAWN; k++) {
    const g = el("g", {}); parts.slice(4 * k, 4 * k + 4).forEach((p) => g.appendChild(p));
    col.appendChild(g); coins.push(g);
  }
  const top = parts.slice(-4);
  for (let k = DRAWN; k < FULL; k++) {
    const inner = el("g", {}); top.forEach((p) => inner.appendChild(p.cloneNode(true)));
    inner.style.transform = `translateY(${-(k - DRAWN + 1) * STEP}px)`;
    const g = el("g", {}); g.appendChild(inner); col.appendChild(g); coins.push(g);
  }
  const foot = add(el("path", { d: "M822.6 826A59.2 34.2 0 0 0 941 826", stroke: "#111111", "stroke-width": 1.8, "stroke-linecap": "round", fill: "none" }), pile);
  // the chip's glow: its top face again, green, under its edges
  const face = [...chip.querySelectorAll("path")].find((p) => p.getAttribute("fill") === "white");
  const glow = add(el("path", { d: face?.getAttribute("d") ?? "", fill: "#00DC8D", opacity: 0 }), chip, chip.querySelector('path[stroke="#111111"]'));
  // the light along the base's front edge: its two front strips again, white, seen through a soft band that runs left to right
  const grad = add(el("linearGradient", { id: "economics-x-glint-g" }), defs);
  [[0, 0], [0.5, 1], [1, 0]].forEach(([o, a]) => grad.appendChild(el("stop", { offset: o, "stop-color": "#fff", "stop-opacity": a })));
  const mask = add(el("mask", { id: "economics-x-glint", maskUnits: "userSpaceOnUse", x: 0, y: 0, width: ART.w, height: ART.h }), defs);
  const band = el("rect", { x: -90, y: 850, width: 180, height: 480, fill: "url(#economics-x-glint-g)" }); mask.appendChild(band);
  const strips = [...base.querySelectorAll('path[fill-opacity="0.5"]')].filter((p) => /^M881\.8 12/.test(p.getAttribute("d") ?? ""));
  const glint = add(el("g", { mask: "url(#economics-x-glint)" }), base);
  strips.forEach((p) => { const c = p.cloneNode(true) as SVGPathElement; c.setAttribute("fill", "#ffffff"); c.setAttribute("fill-opacity", "0.75"); glint.appendChild(c); });
  const towers = TOWERS.map((w) => q(w.n));
  towers.forEach((g) => { if (g) { g.style.transformBox = "fill-box"; g.style.transformOrigin = "50% 100%"; } });

  return {
    T,
    frame(t) {
      // 1 the fichas take turns: in along the guide and gone under / at the chip; out of the block a beat later and back to their place
      FICHA.forEach((f, i) => {
        let u = 0, o = 1;
        for (let j = i; j < FULL; j += FICHA.length) {
          const a = ARRIVE[j], go = win(t, a - 0.9, a), back = win(t, a + 0.4, a + 1.4);
          if (go >= 0) { u = ease(go) * f.into; o = 1 - ramp(go, 0.55, 1); break; }
          if (back >= 0) { u = -(1 - ease(back)) * f.out; o = ramp(back, 0, 0.6); break; }
          if (win(t, a, a + 0.4) >= 0) { o = 0; break; }
        }
        setT(fichas[i], u ? `translate(${(f.d[0] * u).toFixed(2)}px,${(f.d[1] * u).toFixed(2)}px)` : "");
        setO(fichas[i], o);
      });
      // the chip glows as each arrives; each arrival pushes the stack up one coin out of the chip (the column starts a coin low, its new bottom coin
      // hidden in the sleeve, and rises a step); then the coins rise away, the top one first
      let gl = 0, push = 0, footO = 0;
      ARRIVE.forEach((a, k) => {
        gl = Math.max(gl, bump(t / T, (a - 0.2) / T, (a + 0.7) / T));
        const c = coins[k];
        if (t < a + DROP[0]) { setO(c, 0); setT(c, ""); return; }
        if (t < a + DROP[1]) push = 1 - out3((t - a - DROP[0]) / (DROP[1] - DROP[0]));
        const r = (t - leaves(k)) / RISE.fly;
        if (k === 0) footO = r <= 0 ? 1 : 1 - ramp(r, 0, 0.12);   // the foot's outline goes with the bottom coin, the last to leave
        if (r >= 1) { setO(c, 0); setT(c, ""); return; }
        if (r <= 0) { setO(c, 1); setT(c, ""); return; }
        setO(c, 1 - ramp(r, 0.35, 0.9));
        setT(c, `translateY(${(-in3(r) * RISE.dy).toFixed(2)}px)`);
      });
      setT(col, push > 0.0005 ? `translateY(${(push * STEP).toFixed(2)}px)` : "");
      setO(foot, footO);
      setO(glow, gl * 0.2);
      // the towers follow the value, each a little later
      TOWERS.forEach((w, i) => {
        let tt = t - w.lag; if (tt < 0) tt += T;
        const v = value(tt);
        setT(towers[i], v > 0.001 ? `scaleY(${(1 + w.amp * v).toFixed(4)})` : "");
      });
      // 2 the light along the base's front edge, as the value rises
      const gu = win(t, RISE.at, RISE.at + 2.6);
      setT(band, gu >= 0 ? `translateX(${(180 + ease(gu) * 1440).toFixed(1)}px)` : "translateX(0px)");
      setO(glint, gu >= 0 ? bump(gu, 0, 1) : 0);
    },
    // the markup as drawn again (the added pieces, the regrouped coins and every inline transform gone), so a second mount starts clean
    reset() { svg.innerHTML = ART.svg; },
  };
}
