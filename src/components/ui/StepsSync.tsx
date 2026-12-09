"use client";
import { useEffect, useRef } from "react";

// Steps' only script: marks the step crossing the middle of the screen as active (data-active on the root, aria-current="step" on the item,
// is-on on its drawing), and measures the pin's height (--ui-pin-h) so it can be held at the middle of the screen. Rendered inside .ui-steps;
// it draws nothing.
export function StepsSync() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".ui-steps");
    if (!root) return;
    const items = [...root.querySelectorAll<HTMLElement>(".ui-step")];
    const frames = [...root.querySelectorAll<HTMLElement>(".ui-steps__frame")];
    const set = (n: number) => {
      root.dataset.active = String(n + 1);
      items.forEach((el, i) => (i === n ? el.setAttribute("aria-current", "step") : el.removeAttribute("aria-current")));
      frames.forEach((el, i) => el.classList.toggle("is-on", i === n));
    };
    const io = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) set(items.indexOf(e.target as HTMLElement));
    }, { rootMargin: "-45% 0px -45% 0px" });
    items.forEach((el) => io.observe(el));
    // the pin's height, so CSS can hold it at the middle of the screen (system.css .ui-steps__pin)
    const pin = root.querySelector<HTMLElement>(".ui-steps__pin");
    const ro = pin ? new ResizeObserver(() => root.style.setProperty("--ui-pin-h", `${pin.offsetHeight}px`)) : null;
    if (pin && ro) ro.observe(pin);
    return () => { io.disconnect(); ro?.disconnect(); };
  }, []);
  return <span ref={ref} hidden />;
}
