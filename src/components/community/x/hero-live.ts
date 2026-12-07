// Community X's hero drawing, loaded after the arrival (HeroWeb.tsx renders its box; shared/iso/ArrivingIso.tsx loads this, draws it in, then loops):
// Figma 1440:82 ("Fv3alt_intercambio 1", the Dec 7 review), inlined from ./hero-art.ts (built by scripts/iso-community-hero.mjs).
// "The people building the open web": four communities (the platforms) joined by glass bridges to the hub, a glass cylinder; the spheres are their
// people. Decorative (aria-hidden): the headline carries the meaning.
// The loop (12 s, seamless, self-running; no scroll or pointer; src/lib/motion/loop.ts). Everything flows inward, nothing ever comes back (Dec 7):
//   - on each platform a small sphere appears beside its bridge (on its foot, up top, where there is no room beside it), waits, rolls over the
//     bridge to the hub, across the lid to its middle, and sinks down through the glass into the sphere at the bottom, which takes it in with a small
//     pulse. Two riders a bridge, half a loop apart (the next one appears once the last has left); the bridges an eighth of a loop apart, so two
//     spheres are always on the bridges (three at times) and the bottom sphere pulses every 1.5 s;
//   - while a bridge carries someone, its glass warms (a faint emerald on its top face) and a light runs along its green band beside the sphere;
//   - the big spheres on the platforms lift and settle, slowly (once a loop each) and out of step, their contact shadows tightening as they lift;
//   - the green sphere floats over the hub;
//   - the outer orbit's four nodes glide a quarter turn (each ends on the next one's spot); the middle orbit's two nodes sway along it.
// The spheres drawn on the bridges and the two small ones waiting are the drawing as drawn (reduced motion: that, still); the loop hides them and
// moves its own eight. make() runs once the markup is in: it reads the parts from the svg, samples the four ride lines (getTotalLength + 161
// getPointAtLength each) and returns the loop; its reset puts the markup back.
import { cyc, wave, bump, ramp, setT, setO, type Loop } from "@/lib/motion/loop";
import { ART, ORBIT, MID, LID_C, INNER, WAIT, RIDER_R } from "./hero-art";

export { ART };

const T = 12;
type K = "WC" | "NC" | "CE" | "CS";
/** the bridges, round the hub, an eighth of a loop apart (each one's two riders repeat every half loop) */
const BRIDGES: { k: K; ph: number }[] = [{ k: "WC", ph: 0 }, { k: "NC", ph: 0.125 }, { k: "CE", ph: 0.25 }, { k: "CS", ph: 0.375 }];
/** one rider's trip over the loop (phase 0..1): appear, wait, roll to the bridge, over it (3.5 s), across the lid, sink, taken in, unseen */
const J = { appear: [0, 0.06], leave: [0.28, 0.33], bridge: [0.33, 0.62], lid: [0.62, 0.68], sink: [0.68, 0.84] } as const;
/** the bottom sphere's pulse, as a rider is taken in */
const PULSE = [0.8, 0.9] as const;
/** the big spheres at rest: [name, when its lift starts (0..1 of the loop; each lift takes .4 of it), lift in drawing units] */
const REST: [string, number, number][] = [["big-nw", 0.05, 5], ["big-ne", 0.3, 4.5], ["big-se", 0.55, 5], ["big-sw", 0.8, 4]];
type Ell = { cx: number; cy: number; rx: number; ry: number };
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const ease = (u: number) => u * u * (3 - 2 * u);
const span = (p: number, [a, b]: readonly [number, number]) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export function make(svg: SVGSVGElement): Loop | null {
  const q = (n: string) => svg.querySelector<SVGGraphicsElement>(`[data-n="${n}"]`);
  const centre = (el: Element | null) => (el?.getAttribute("data-c") || "0 0 0").split(" ").map(Number);

  // the drawing's own riders step aside; ours take over
  svg.querySelectorAll<SVGElement>("[data-rider]").forEach((el) => { el.style.display = "none"; const s = q(`shd-${el.getAttribute("data-n")}`); if (s) s.style.display = "none"; });

  const bridges = BRIDGES.map((b) => {
    const ride = q(`ride-${b.k}`) as SVGPathElement | null;
    if (!ride) return null;
    const L = ride.getTotalLength(), N = 160;
    const lut = Array.from({ length: N + 1 }, (_, i) => { const p = ride.getPointAtLength((i / N) * L); return [p.x, p.y]; });
    const at = (u: number) => { const f = Math.min(N, Math.max(0, u * N)), i = Math.min(N - 1, Math.floor(f)), k = f - i;
      return [lut[i][0] + (lut[i + 1][0] - lut[i][0]) * k, lut[i][1] + (lut[i + 1][1] - lut[i][1]) * k]; };
    // a sphere rolling on the glass: its centre stands off the ride line as the drawing's own rider on this bridge does
    const [cx, cy] = centre(q(`on-${b.k}`));
    let best = 0, bd = Infinity;
    lut.forEach(([x, y], i) => { const d = Math.hypot(x - cx, y - cy); if (d < bd) { bd = d; best = i; } });
    const off = [cx - lut[best][0], cy - lut[best][1]];
    const [x0, y0] = at(0), [x1, y1] = at(1), w = WAIT[b.k], start = [x0 + off[0], y0 + off[1]];
    return {
      ...b, at, off, start,
      wait: w ? [x0 + w[0], y0 + w[1]] : start,
      end: [x1 + off[0], y1 + off[1]],
      riders: [0, 1].map((i) => ({ ph: b.ph + i * 0.5, el: q(`rider-${b.k}-${i}`), sink: q(`sink-${b.k}-${i}`), shd: q(`rshd-${b.k}-${i}`) })),
      glow: q(`glow-${b.k}`), glint: q(`glint-${b.k}`),
    };
  }).filter((b) => b !== null);

  const inner = q("inner");
  const rest = REST.map(([n, ph, a]) => ({ el: q(n), shd: q(`shd-${n}`), ph, a }));
  const green = q("green");
  // orbit nodes: their angle on their ellipse (parametric), measured once
  const nodes = (sel: string, e: Ell) =>
    [...svg.querySelectorAll<SVGCircleElement>(`[data-n="${sel}"]`)].map((el) => {
      const x = Number(el.getAttribute("cx")), y = Number(el.getAttribute("cy"));
      return { el, x, y, a: Math.atan2((y - e.cy) / e.ry, (x - e.cx) / e.rx), e };
    });
  const outer = nodes("node-o", ORBIT), mid = nodes("node-m", MID);
  const onEllipse = (n: { x: number; y: number; a: number; e: Ell }, da: number) =>
    `translate(${(n.e.cx + n.e.rx * Math.cos(n.a + da) - n.x).toFixed(2)}px, ${(n.e.cy + n.e.ry * Math.sin(n.a + da) - n.y).toFixed(2)}px)`;
  const place = (el: Element | null, x: number, y: number, s = 1) => setT(el, `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${s.toFixed(3)})`);
  // the lid's middle, a sphere resting on it; the bottom sphere's middle
  const top = [LID_C[0], LID_C[1] - RIDER_R];

  return {
    T,
    frame(t) {
      let pulse = 0;
      for (const b of bridges) {
        let m = 0, u = 0;
        for (const r of b.riders) {
          const p = cyc(t, T, r.ph);
          // where it is: waiting, rolling to the bridge, over it, across the lid; then sinking (the copy inside the glass)
          let x = b.wait[0], y = b.wait[1], s = 1, on = 1, depth = -1;
          if (p < J.appear[1]) { s = ease(span(p, J.appear)); on = s; }
          else if (p < J.leave[1]) { const k = ease(span(p, J.leave)); x = lerp(b.wait[0], b.start[0], k); y = lerp(b.wait[1], b.start[1], k); }
          else if (p < J.bridge[1]) { const v = ease(span(p, J.bridge)); const [rx, ry] = b.at(v); x = rx + b.off[0]; y = ry + b.off[1]; u = v; }
          else if (p < J.lid[1]) { const k = ease(span(p, J.lid)); x = lerp(b.end[0], top[0], k); y = lerp(b.end[1], top[1], k); }
          else if (p < J.sink[1]) { depth = span(p, J.sink); x = top[0]; y = top[1]; }
          else { on = 0; }
          // waiting: a soft contact shadow under it, which it leaves behind as it rolls off
          place(r.shd, b.wait[0], b.wait[1], Math.max(0.01, s));
          setO(r.shd, p < J.leave[1] ? on * (1 - ramp(p, J.leave[0], J.leave[0] + 0.03)) : 0);
          if (depth >= 0) {
            // through the lid (the top copy hands over to the one behind the glass), down to the bottom sphere, shrinking into it
            const hand = ramp(depth, 0, 0.2), take = ramp(depth, 0.72, 1);
            place(r.el, x, y, 1); setO(r.el, 1 - hand);
            place(r.sink, top[0], lerp(top[1], INNER.y, ease(depth)), lerp(1, 0.55, take)); setO(r.sink, hand * (1 - take));
          } else {
            place(r.el, x, y, Math.max(0.01, s)); setO(r.el, on);
            setO(r.sink, 0);
          }
          m = Math.max(m, bump(p, J.leave[1] - 0.02, J.bridge[1] + 0.02));
          pulse = Math.max(pulse, bump(p, PULSE[0], PULSE[1]));
        }
        // the bridge warms while it carries someone
        setO(b.glow, 0.2 * m);
        setO(b.glint, 0.95 * m);
        if (b.glint) (b.glint as SVGElement).style.strokeDashoffset = (4.5 - u * 100).toFixed(2);
      }
      const ps = 1 + 0.05 * pulse;   // round its own middle
      setT(inner, `translate(${(INNER.x * (1 - ps)).toFixed(2)}px, ${(INNER.y * (1 - ps)).toFixed(2)}px) scale(${ps.toFixed(4)})`);
      for (const r of rest) {
        const lift = bump(cyc(t, T), r.ph, (r.ph + 0.4) % 1);   // 0..1..0, once a loop
        setT(r.el, `translate(0px, ${(-r.a * lift).toFixed(2)}px)`);
        setT(r.shd, `scale(${(1 - 0.14 * lift).toFixed(3)})`);
        setO(r.shd, 1 - 0.3 * lift);
      }
      setT(green, `translate(0px, ${(-7 * wave(t, T, 0, 2)).toFixed(2)}px)`);
      const quarter = (Math.PI / 2) * (t / T);
      for (const n of outer) setT(n.el, onEllipse(n, quarter));
      for (const [i, n] of mid.entries()) setT(n.el, onEllipse(n, 0.12 * wave(t, T, i * 0.5)));
    },
    // the markup as drawn again, so a second mount (or the reduced-motion art) starts clean
    reset() { svg.innerHTML = ART.svg; },
  };
}
