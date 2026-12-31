// The wheel over a stretch of pinned scenes (desktop with motion): each turn goes GAIN times as far and settles sooner, and between the scenes a few turns
// make a whole scene. Used by the homepage (its hero and rail, v7/pullback/rail-layer.ts), the chapters of Protocol, Chain Abstraction and Quantum
// Security, and the NEAR Foundation's hero.
//
// These pages run without a smooth scroll, so the stretch gets a Lenis of its own, which takes only the wheel turns that start inside it: `virtualScroll`
// is read on every event (lenis 1.1.20, onVirtualScroll), before anything else; returning false leaves the event to the browser, untouched, and the numbers
// it changes are the ones Lenis then scrolls by. Outside the stretch, and for touch, the keyboard and the scroll bar, the page scrolls natively, as before.
// It is not handed to ./smooth.ts on purpose: the header and the footer keep scrolling as they do on the page.
import type Lenis from "lenis";
import type { MotionCtx } from "./scroll";
import { smooth } from "./smooth";

const GAIN = 1.4;    /* how much further a turn goes */
const LERP = 0.2;    /* the catch-up (Lenis' usual is 0.1): a turn is all but done in about a quarter of a second */
/* Between the scenes a turn covers a share of the way to the next one, at once: nothing is held back or thrown away, so the page always answers. When the
   wheel stops between two, the page glides on to the one ahead.
   ticks: turns for a scene; apart: ms that make two events two turns (a trackpad's stream is one, and moves by its own travel); nudge: px under which an event
   is not a turn (the first of a trackpad's touch); rest: ms without the wheel before the page settles; glide: seconds it takes; back: share of the way under
   which it goes back instead */
const STEP = { ticks: 3, apart: 40, nudge: 4, rest: 220, glide: 0.7, back: 0.08 };
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

type WheelCtx = MotionCtx & { lenis?: unknown };
type Dispose = () => void;

/** range: the stretch in px of scroll; stops: where each scene rests, in px of scroll, ascending (none: no steps). Both read on every event (a refresh moves them).
    gain: how much further a turn goes outside the scenes */
export async function mountWheel(ctx: WheelCtx, range: () => [number, number], signal: AbortSignal, stops: () => number[] = () => [], gain = GAIN): Promise<Dispose | null> {
  if (ctx.reduced || ctx.lenis || smooth()) return null;   /* a page with its own smooth scroll keeps it */
  const { default: LenisCtor } = await import("lenis");
  if (signal.aborted) return null;
  const { gsap, ScrollTrigger } = ctx, html = document.documentElement;
  let last = -Infinity, way = 0, timer = 0;
  /* the two scenes around y, going that way; null outside the scenes, where the wheel just scrolls */
  const around = (y: number, dir: number): [number, number] | null => {
    const at = stops(), i = dir > 0 ? at.findIndex((s) => s > y + 2) : at.findLastIndex((s) => s < y - 2), from = at[i - dir];
    return i < 0 || from === undefined ? null : [from, at[i]];
  };
  /* the wheel has stopped: between two scenes, on to the one ahead (barely left: back) */
  const settle = () => {
    const y = lenis.targetScroll, seg = way ? around(y, way) : null;
    if (!seg || Math.abs(y - seg[0]) <= 2) return;
    const [from, to] = seg;
    lenis.scrollTo(Math.abs(y - from) < Math.abs(to - from) * STEP.back ? from : to, { duration: STEP.glide, easing: ease });
  };
  const lenis: Lenis = new LenisCtor({
    lerp: LERP, smoothWheel: true,
    virtualScroll: (data) => {
      const { event } = data, flying = lenis.isScrolling === "smooth";
      window.clearTimeout(timer);
      if (!event.type.includes("wheel")) {
        if (flying && event.type === "touchstart") { lenis.stop(); lenis.start(); }   /* a finger takes over at once */
        return false;
      }
      /* a gesture the browser is already scrolling can't be taken over (both would scroll); the header's open map locks the page */
      if (!event.cancelable || event.ctrlKey || html.classList.contains("nv-locked")) return false;
      const gap = event.timeStamp - last, dir = Math.sign(data.deltaY);
      last = event.timeStamp;
      const y = flying ? lenis.targetScroll : window.scrollY, seg = dir ? around(y, dir) : null;
      if (seg) {
        way = dir;
        const size = Math.abs(seg[1] - seg[0]);
        let move = Math.abs(data.deltaY) * gain;
        if (gap > STEP.apart && Math.abs(data.deltaY) >= STEP.nudge) move = size / STEP.ticks;
        if (Math.abs(seg[1] - y) - move < size * 0.1 && move <= size / STEP.ticks + 1) move = Math.abs(seg[1] - y);   /* the last turn lands on the scene */
        data.deltaY = dir * move;
        timer = window.setTimeout(settle, STEP.rest);
        return true;
      }
      const [a, b] = range(), inside = data.deltaY > 0 ? y >= a && y < b : y > a && y <= b;
      if (inside) { data.deltaY *= gain; return true; }
      return flying;   /* past the end mid-glide: this glide finishes at the plain rate, then the browser has the wheel again */
    },
  });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  let done = false;
  return () => { if (done) return; done = true; window.clearTimeout(timer); gsap.ticker.remove(tick); lenis.destroy(); };
}

/** mountWheel where the clean-up is needed at once (the import is async): call what it returns when the scenes go */
export function stepWheel(ctx: WheelCtx, range: () => [number, number], stops: () => number[]): Dispose {
  const ac = new AbortController();
  let off: Dispose | null = null;
  mountWheel(ctx, range, ac.signal, stops).then((d) => { if (ac.signal.aborted) d?.(); else off = d; }).catch((e) => console.warn("[wheel]", e));
  return () => { ac.abort(); off?.(); };
}
