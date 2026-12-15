"use client";
// Home v1's boot, in r17 v1's order: the world (the globe, the intro, the hero's pin, Lenis), the rail, the Stack; then the sections after it mount
// (ctx.ts whenReady). One boot per page: React's dev remount re-attaches to the running one instead of booting twice.
import { useEffect } from "react";
import { startWorld } from "@/components/v1/world/boot";
import { mountLayer as mountRail } from "./rail-layer";
import { mountStack } from "@/components/v1/stack/motion";
import { mountStatementWords } from "@/components/v1/world/words";
import { markReady, resetReady, type Dispose } from "@/components/v1/ctx";
import { keepScroll, requestRefresh } from "@/lib/motion/scroll";
import { yieldToMain } from "@/lib/motion/yield";

type Live = { refs: number; kill: number; dispose: Dispose };
let live: Live | null = null;

export function PullbackBoot() {
  useEffect(() => {
    if (live) { live.refs++; window.clearTimeout(live.kill); }
    else live = start();
    const mine = live;
    return () => {
      mine.refs--;
      // a dev remount re-attaches within the same task; a real unmount does not
      mine.kill = window.setTimeout(() => { if (mine.refs > 0) return; mine.dispose(); if (live === mine) live = null; resetReady(); }, 0);
    };
  }, []);
  return null;
}

function start(): Live {
  const ac = new AbortController(), offs: Dispose[] = [];
  const html = document.documentElement;
  offs.push(keepScroll());   /* a reload partway down comes back to the same place once the pins have their space (D134) */
  (async () => {
    const ctx = await startWorld(ac.signal);
    offs.push(ctx.dispose);
    if (ac.signal.aborted) return;
    // the header's action goes quiet while the hero shows: the pinned hero leaves by the transition's playhead, not by scrolling away
    // (the header's Get started turns the site pill's outline, .ui-btn--sec; header.css)
    const quiet = (on: boolean) => { html.toggleAttribute("data-hero-in-view", on); document.querySelector(".nvh .nv-bar .nv-cta")?.classList.toggle("ui-btn--sec", on); };
    // D504: with the pull-back the hero is fixed over the rail, so it never scrolls out of view: quiet while the pull-back has barely started
    if (html.hasAttribute("data-pull")) { const f = () => quiet(scrollY < 0.15 * innerHeight); f(); addEventListener("scroll", f, { passive: true, signal: ac.signal }); }
    else if (ctx.pinned && !ctx.reduced) offs.push(ctx.progress((p) => quiet(p < 0.15)));
    else {
      const hero = document.querySelector(".hero");
      if (hero) { const io = new IntersectionObserver(([e]) => quiet(e.isIntersecting), { threshold: 0.35 }); io.observe(hero); offs.push(() => io.disconnect()); }
    }
    const words = mountStatementWords(ctx);     // opt-in (.statement[data-reveal="words"], home v5): the statement word by word, scrubbed
    if (words) offs.push(words);
    await yieldToMain();                         // each step its own task: the world, the rail, the Stack each measure the page
    if (ac.signal.aborted) return;
    const rail = await mountRail(ctx);
    if (rail) offs.push(rail);
    await yieldToMain();
    if (ac.signal.aborted) return;
    offs.push(mountStack(ctx));
    markReady();
    requestRefresh();
  })().catch((e) => { console.error("[v1] boot", e); markReady(); });
  return {
    refs: 1, kill: 0,
    dispose: () => { ac.abort(); for (const f of offs.reverse()) { try { f(); } catch (e) { console.warn("[v1] dispose", e); } } html.removeAttribute("data-hero-in-view"); document.querySelector(".nvh .nv-bar .nv-cta")?.classList.remove("ui-btn--sec"); },
  };
}
