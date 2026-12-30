// The wheel over a stretch of pinned scenes (desktop with motion): each turn goes GAIN times as far and settles sooner, and between the scenes a few turns
// glide to the next one. Used by the homepage (its hero and rail, v7/pullback/rail-layer.ts), the chapters of Protocol, Chain Abstraction and Quantum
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
/* Between the scenes the wheel steps: a few turns glide to the next one, so the page never rests between two.
   ticks: turns for a step; apart: ms that make two events two turns (a trackpad's stream is one); px: or this much travel, for that stream; forget: a pause
   that starts the count again; glide: seconds to the next scene. After it, a stream still running on (a trackpad's momentum) is dropped: events closer than
   quiet ms, for tail ms at most */
const STEP = { ticks: 3, apart: 40, px: 150, forget: 1500, glide: 0.8, quiet: 60, tail: 1200 };
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

type WheelCtx = MotionCtx & { lenis?: unknown };
type Dispose = () => void;

/** range: the stretch in px of scroll; stops: where each scene rests, in px of scroll, ascending (none: no steps). Both read on every event (a refresh moves them) */
export async function mountWheel(ctx: WheelCtx, range: () => [number, number], signal: AbortSignal, stops: () => number[] = () => []): Promise<Dispose | null> {
  if (ctx.reduced || ctx.lenis || smooth()) return null;   /* a page with its own smooth scroll keeps it */
  const { default: LenisCtor } = await import("lenis");
  if (signal.aborted) return null;
  const { gsap, ScrollTrigger } = ctx, html = document.documentElement;
  let last = -Infinity, ticks = 0, travel = 0, way = 0, until = -Infinity, tail = false;
  /* the scene a turn that way steps to from y; undefined outside the scenes, where the wheel scrolls */
  const nextStop = (y: number, dir: number) => {
    const at = stops();
    if (dir > 0) return y >= at[0] - 2 ? at.find((s) => s > y + 2) : undefined;
    return y <= at[at.length - 1] + 2 ? at.findLast((s) => s < y - 2) : undefined;
  };
  const lenis: Lenis = new LenisCtor({
    lerp: LERP, smoothWheel: true,
    virtualScroll: (data) => {
      const { event } = data, flying = lenis.isScrolling === "smooth";
      if (!event.type.includes("wheel")) {
        if (flying && event.type === "touchstart") { lenis.stop(); lenis.start(); }   /* a finger takes over at once */
        return false;
      }
      /* a gesture the browser is already scrolling can't be taken over (both would scroll); the header's open map locks the page */
      if (!event.cancelable || event.ctrlKey || html.classList.contains("nv-locked")) return false;
      const now = event.timeStamp, gap = now - last, dir = Math.sign(data.deltaY);
      last = now;
      if (now < until || (tail && gap < STEP.quiet && now < until + STEP.tail)) { event.preventDefault(); return false; }
      tail = false;
      const next = dir ? nextStop(window.scrollY, dir) : undefined;
      if (next !== undefined) {
        event.preventDefault();
        if (gap > STEP.forget || dir !== way) { ticks = 0; travel = 0; way = dir; }
        if (gap > STEP.apart || !ticks) ticks++;
        travel += Math.abs(data.deltaY);
        if (ticks >= STEP.ticks || travel >= STEP.px) {
          ticks = 0; travel = 0; until = now + STEP.glide * 1000; tail = true;
          lenis.scrollTo(next, { duration: STEP.glide, easing: ease });
        }
        return false;
      }
      const [a, b] = range(), y = window.scrollY, inside = data.deltaY > 0 ? y >= a && y < b : y > a && y <= b;
      if (inside) { data.deltaY *= GAIN; return true; }
      return flying;   /* past the end mid-glide: this glide finishes at the plain rate, then the browser has the wheel again */
    },
  });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (t: number) => lenis.raf(t * 1000);
  gsap.ticker.add(tick);
  let done = false;
  return () => { if (done) return; done = true; gsap.ticker.remove(tick); lenis.destroy(); };
}

/** mountWheel where the clean-up is needed at once (the import is async): call what it returns when the scenes go */
export function stepWheel(ctx: WheelCtx, range: () => [number, number], stops: () => number[]): Dispose {
  const ac = new AbortController();
  let off: Dispose | null = null;
  mountWheel(ctx, range, ac.signal, stops).then((d) => { if (ac.signal.aborted) d?.(); else off = d; }).catch((e) => console.warn("[wheel]", e));
  return () => { ac.abort(); off?.(); };
}
