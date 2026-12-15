"use client";
import { useEffect, useRef } from "react";

// Steps' only script (rendered inside .ui-steps; it draws nothing). On each scroll frame it reads where the reading line (--ui-now, 55 % of
// the screen) falls along the steps and:
//   - fills the ruler's axis down to it (.ui-steps__fill height) and marks every title it has reached (.is-hit on the step: its leader solid);
//   - makes the step it is in the active one (data-active on the root, aria-current="step" on the item, is-on on its drawing);
//   - publishes its place along the steps as --ui-steps-p on the root and a "ui-steps-progress" event (detail: 0 at the first title, 1 at the
//     second …, fractional in between), for a drawing that follows the steps continuously.
// It also measures the pin's height (--ui-pin-h) so CSS can hold the drawing at the reading line. data-run on the root says the ruler is live
// (without it, the ruler is drawn solid and every mark reached).
const NOW = 0.55;   // keep in sync with system.css --ui-now

export function StepsSync() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".ui-steps");
    const run = root?.querySelector<HTMLElement>(".ui-steps__run");
    if (!root || !run) return;
    const items = [...root.querySelectorAll<HTMLElement>(".ui-step")];
    const ticks = items.map((el) => el.querySelector<HTMLElement>(".ui-step__tick"));
    const frames = [...root.querySelectorAll<HTMLElement>(".ui-steps__frame")];
    const fill = root.querySelector<HTMLElement>(".ui-steps__fill");
    const head = root.querySelector<HTMLElement>(":scope > .ui-steps__head");
    let active = -1, raf = 0;

    const set = (n: number) => {
      if (n === active) return;
      active = n;
      root.dataset.active = String(n + 1);
      items.forEach((el, i) => (i === n ? el.setAttribute("aria-current", "step") : el.removeAttribute("aria-current")));
      frames.forEach((el, i) => el.classList.toggle("is-on", i === n));
    };
    const frame = () => {
      raf = 0;
      const top = run.getBoundingClientRect().top, line = innerHeight * NOW, y = line - top;
      // the head row is stuck once it has left its place at the top of the box: then its ground runs up to the screen's top (system.css)
      if (head) root.toggleAttribute("data-stuck", head.getBoundingClientRect().top - root.getBoundingClientRect().top > 1);
      const H = run.offsetHeight, h = Math.max(0, Math.min(H, y));
      if (fill) fill.style.height = `${h.toFixed(1)}px`;
      // the dashes still joining under the solid line never run past the axis's foot: they take only what is left of it
      root.style.setProperty("--ui-steps-rest", `${Math.max(0, H - h).toFixed(1)}px`);
      // each title's mark, from the top of the run
      const at = ticks.map((t) => (t ? t.getBoundingClientRect().top + t.offsetHeight / 2 - top : 0));
      let n = 0;
      at.forEach((v, i) => { items[i].classList.toggle("is-hit", y >= v); if (y >= v) n = i; });
      set(n);
      // the reading line's place along the steps: i at the i-th title, fractional between two
      const k = Math.min(at.length - 1, Math.max(0, n));
      const next = at[k + 1];
      const p = y < at[0] ? 0 : next === undefined ? k : k + Math.min(1, (y - at[k]) / (next - at[k]));
      root.style.setProperty("--ui-steps-p", p.toFixed(3));
      root.dispatchEvent(new CustomEvent("ui-steps-progress", { detail: p }));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame); };
    root.dataset.run = "";
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    frame();

    // the pin's height, so CSS can hold it at the reading line (system.css .ui-steps__pin)
    const pin = root.querySelector<HTMLElement>(".ui-steps__pin");
    const ro = new ResizeObserver(() => {
      if (pin) root.style.setProperty("--ui-pin-h", `${pin.offsetHeight}px`);
      if (head) root.style.setProperty("--ui-head-h", `${head.offsetHeight}px`);
      onScroll();
    });
    if (pin) ro.observe(pin);
    if (head) ro.observe(head);
    return () => {
      removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); cancelAnimationFrame(raf); ro.disconnect();
      delete root.dataset.run; root.removeAttribute("data-stuck"); items.forEach((el) => el.classList.remove("is-hit"));
      if (fill) fill.style.height = "";
    };
  }, []);
  return <span ref={ref} hidden />;
}
