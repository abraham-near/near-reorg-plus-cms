// Foundation E, section 6's motion (markup and geometry: Operate.tsx). The three activities are the system's Steps (components/ui): its ruler,
// its marks and its active step are Steps' own (StepsSync). Here only the drawing: pinned beside the steps, the reading line (55 % down the screen,
// Steps' cursor) drives the scene's stage, scrubbed and eased: it builds into the first activity as the steps arrive, morphs into the second
// across the first title and into the third across the second (read from Steps' title marks). While on screen the scene keeps a slow life of
// its own (coins run the traces, the held functions bob, value runs the ring); the phones' per-step drawings keep that life at their fixed state.
// Reduced motion: no clock and no morph; the drawing simply shows the state of the step being read.
import type { Mount } from "@/lib/motion/scroll";
import { collect, geo, paint } from "./Operate";

const lin = (a: number, b: number, x: number) => (x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a));
const NOW = 0.55;   // the reading line, as a share of the screen (Steps' --ui-now, components/ui/system.css)

export const mountOperateE: Mount = (root, { ScrollTrigger, gsap, reduced }) => {
  const sec = root.querySelector<HTMLElement>(".fe-op");
  const list = sec?.querySelector<HTMLElement>(".ui-steps__run"), main = sec?.querySelector<SVGSVGElement>(".fe-op-art--main");
  if (!sec || !list || !main) return;
  const nums = Array.from(sec.querySelectorAll<HTMLElement>(".ui-step__tick"));   // Steps' title marks
  const art = [{ svg: main, el: collect(main), fixed: NaN, on: true },
    ...Array.from(sec.querySelectorAll<SVGSVGElement>(".ui-step__art svg")).map((svg) => ({ svg, el: collect(svg), fixed: +(svg.dataset.stage || 0), on: false }))];

  let top = 0, ticks: number[] = [], vh = innerHeight;
  const measure = () => {
    vh = innerHeight;
    top = list.getBoundingClientRect().top + scrollY;
    ticks = nums.map((n) => { const r = n.getBoundingClientRect(); return r.top + r.height / 2 + scrollY - top; });
    art.forEach((a) => { a.on = a.svg.getClientRects().length > 0; });
  };
  const lineY = () => scrollY + vh * NOW - top;   // the reading line, from the top of the list
  // the stage: −1 → 0 as the list arrives, then one unit as each next step's tick comes up to the reading line (done just as it gets there)
  const stageAt = (y: number) =>
    -1 + lin(ticks[0] - vh * 0.85, ticks[0] - vh * 0.1, y) + lin(ticks[1] - vh * 0.42, ticks[1] - vh * 0.04, y) + lin(ticks[2] - vh * 0.42, ticks[2] - vh * 0.04, y);
  let on = -2;
  // the state being read (reduced motion paints it): a step's once its morph is half done
  const ui = (y: number) => {
    const i = y < ticks[1] - vh * 0.22 ? 0 : y < ticks[2] - vh * 0.22 ? 1 : 2;
    if (i === on) return false;
    on = i;
    return true;
  };
  measure();

  if (reduced) {
    const st = ScrollTrigger.create({ trigger: sec, start: "top bottom", end: "bottom top", onRefresh: measure,
      onUpdate: () => { if (ui(lineY())) paint(art[0].el, geo(on, 0)); } });
    if (ui(lineY())) paint(art[0].el, geo(on, 0));
    return () => { st.kill(); };
  }

  let s = stageAt(lineY()), time = 0, alive = false;
  ScrollTrigger.create({ trigger: sec, start: "top bottom", end: "bottom top", onToggle: (t) => { alive = t.isActive; }, onRefresh: () => { measure(); alive = ScrollTrigger.isInViewport(sec); } });
  const tick = (_t: number, dt: number) => {
    if (!alive) return;
    time += dt / 1000;
    const y = lineY();
    s += (stageAt(y) - s) * (1 - Math.pow(0.88, dt / 16.7));
    ui(y);
    for (const a of art) if (a.on) paint(a.el, geo(Number.isNaN(a.fixed) ? s : a.fixed, time));
  };
  ui(lineY()); paint(art[0].el, geo(s, 0));
  gsap.ticker.add(tick);
  return () => { gsap.ticker.remove(tick); };
};
