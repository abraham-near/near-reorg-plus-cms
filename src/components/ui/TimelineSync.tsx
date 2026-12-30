"use client";
import { useEffect, useRef } from "react";

// Timeline's only script (rendered inside .ui-tl; it draws nothing). On wide screens with motion on, when the line does not fit its width, it pins
// the timeline: data-pin on the root, which then runs (--ui-tl-run) `per` screens of scroll per moment (0.6 by default) while the stage holds at the middle
// of the screen (sticky, its height measured into --ui-tl-h). Through that run the track travels sideways, eased toward the scroll, so that one
// moment at a time sits at the centre (is-on, aria-current; its neighbours is-near). Otherwise it does nothing: the rail scrolls by hand.
const WIDE = "(min-width: 860px)";
const PER = 0.6;   // screens of scroll per moment, unless the page sets its own (Timeline's `per`)

export function TimelineSync({ per = PER }: { per?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".ui-tl");
    const stage = root?.querySelector<HTMLElement>(".ui-tl__stage");
    const rail = root?.querySelector<HTMLElement>(".ui-tl__rail");
    const track = root?.querySelector<HTMLElement>(".ui-tl__track");
    if (!root || !stage || !rail || !track) return;
    const items = [...track.querySelectorAll<HTMLElement>(".ui-tl__i")];
    if (items.length < 2) return;
    const wide = matchMedia(WIDE), still = matchMedia("(prefers-reduced-motion: reduce)");
    let pinned = false, raf = 0, x = 0, on = -1;

    const set = (i: number) => {
      if (i === on) return;
      on = i;
      items.forEach((el, k) => {
        el.classList.toggle("is-on", k === i);
        el.classList.toggle("is-near", Math.abs(k - i) === 1);
        if (k === i) el.setAttribute("aria-current", "step"); else if (!el.classList.contains("is-now")) el.removeAttribute("aria-current");
      });
    };
    // the offset that puts the first moment's centre on the rail's centre, and one moment's width
    const geo = () => ({ x0: rail.clientWidth / 2 - (items[0].offsetLeft + items[0].offsetWidth / 2), step: items[1].offsetLeft - items[0].offsetLeft });
    const target = () => {
      const run = root.offsetHeight - stage.offsetHeight, top = root.getBoundingClientRect().top;
      const stick = Math.max(0, innerHeight / 2 - stage.offsetHeight / 2);
      const p = run > 0 ? Math.min(1, Math.max(0, (stick - top) / run)) : 0;
      const { x0, step } = geo();
      return { x: x0 - step * p * (items.length - 1), i: Math.round(p * (items.length - 1)) };
    };
    const frame = () => {
      raf = 0;
      if (!pinned) return;
      const t = target();
      x += (t.x - x) * 0.18;   // eased toward the scroll (a short scrub)
      if (Math.abs(t.x - x) < 0.5) x = t.x;
      track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      set(t.i);
      if (x !== t.x) raf = requestAnimationFrame(frame);
    };
    const onScroll = () => { if (pinned && !raf) raf = requestAnimationFrame(frame); };

    const unpin = () => {
      pinned = false; cancelAnimationFrame(raf); raf = 0; on = -1;
      delete root.dataset.pin; root.style.removeProperty("--ui-tl-run"); root.style.removeProperty("--ui-tl-h");
      track.style.transform = "";
      items.forEach((el) => { el.classList.remove("is-on", "is-near"); if (!el.classList.contains("is-now")) el.removeAttribute("aria-current"); });
    };
    // pin when the line does not fit, on wide screens with motion on; measured again on resize
    const decide = () => {
      if (pinned) unpin();
      if (!wide.matches || still.matches || track.scrollWidth <= rail.clientWidth + 1) return;
      pinned = true;
      root.dataset.pin = "";
      root.style.setProperty("--ui-tl-run", `${Math.round(innerHeight * per *(items.length - 1))}px`);
      root.style.setProperty("--ui-tl-h", `${stage.offsetHeight}px`);
      x = target().x;
      frame();
    };
    let rt = 0;
    const onResize = () => { clearTimeout(rt); rt = window.setTimeout(decide, 150); };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    wide.addEventListener("change", decide); still.addEventListener("change", decide);
    decide();
    return () => {
      removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); clearTimeout(rt);
      wide.removeEventListener("change", decide); still.removeEventListener("change", decide);
      unpin();
    };
  }, [per]);
  return <span ref={ref} hidden />;
}
