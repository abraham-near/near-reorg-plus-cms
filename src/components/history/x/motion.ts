// History X's motion. The homepage's ruled grid does the rows' arrivals and mounts the dot icons (../../v3/proof-deeper/motion.ts: rows draw in,
// + crosshairs, [data-rv] rises, <i data-icon> drawn from dots as they come into view); on top of it:
//   - the h1 rises word by word (SplitText, no masks: the Kepler word's overhang is never clipped); the hero's [data-in] lines follow, once;
//   - (the hero's drawing arrives and loops on its own: HeroIso.tsx, shared/iso/ArrivingIso.tsx)
//   - any off-grid block ([data-up]) rises and fades in as it comes into view (CSS, keyed on .is-in);
//   - (the milestones are the system's Timeline: it pins and moves the years itself, components/ui/TimelineSync.tsx)
// Reduced motion: no data-motion (the grid's mount leaves it off), so everything is finished from the first paint.
import { SplitText } from "gsap/SplitText";
import type { MotionCtx } from "@/lib/motion/scroll";
import { mount as gridMount } from "../../v3/proof-deeper/motion";


export function mount(root: HTMLElement, ctx: MotionCtx) {
  const { reduced, gsap } = ctx;
  const grid = gridMount(root, ctx);
  const undo = () => { if (typeof grid === "function") grid(); };
  if (reduced) return undo;
  let dead = false;

  /* the h1, word by word */
  let split: SplitText | null = null;
  const h = root.querySelector<HTMLElement>("[data-h1], .ui-hero__h");
  if (h) {
    gsap.registerPlugin(SplitText);
    split = SplitText.create(h, { type: "words", wordsClass: "hx-w" });
    gsap.from(split.words, { yPercent: 40, autoAlpha: 0, duration: 1.1, ease: "expo.out", stagger: 0.06, delay: 0.1 });
  }
  root.querySelectorAll<HTMLElement>("[data-in], .ui-hero__lede, .ui-hero__actions").forEach((el, i) => {
    el.style.setProperty("--d", `${(0.35 + i * 0.1).toFixed(2)}s`);
    requestAnimationFrame(() => requestAnimationFrame(() => { if (!dead) el.classList.add("is-in"); }));
  });

  /* the off-grid blocks: read every position first, then act (a block already above the view is finished at once) */
  const ups = [...root.querySelectorAll<HTMLElement>("[data-up]")];
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.add("is-in");
  }), { rootMargin: "0px 0px -8% 0px" });
  const above = ups.map((el) => el.getBoundingClientRect().bottom < 0);
  ups.forEach((el, i) => { if (above[i]) el.classList.add("is-in", "is-now"); else io.observe(el); });
  // keyboard: a block that receives focus before it has arrived shows at once
  const onFocus = (e: FocusEvent) => { const b = (e.target as Element).closest?.("[data-up]"); if (b) b.classList.add("is-in", "is-now"); };
  root.addEventListener("focusin", onFocus);

  return () => {
    dead = true; split?.revert(); io.disconnect(); root.removeEventListener("focusin", onFocus);
    root.querySelectorAll("[data-in], [data-up], .ui-hero__lede, .ui-hero__actions").forEach((el) => el.classList.remove("is-in", "is-now"));
    undo();
  };
}
