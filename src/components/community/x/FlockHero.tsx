"use client";
// Community's hero (D499, 2026-12-14): the approved "Flock II / Slipstream" handoff (04_references/raw/2026-12-14-community-flock-handoff), in place of the
// isometric bridges drawing (./HeroWeb.tsx, kept but unused). The handoff's module draws, unchanged (./flock/flock.js and ./flock/flock.css, byte for
// byte as supplied): the paper tree is there from the first frame, its rings and construction lines draw in and the birds fade in over 2 s with their
// wings still; the first scroll gives the first wingbeat and lifts the copy away; the canopy releases into birds along its folds, the flock banks,
// glides and flies clear while the real figures rise under it. Every step reverses with the scroll.
// - The page renders the copy (PageHero: the H1, the lede, the two actions). This wraps it in the track (data-near-flight: 280svh with a sticky 100svh
//   stage, 82svh of it over the figures) and adds the two canvases, the hidden paper the module reads, and the still.
// - The header: the site's own, told to give way while the flock flies through its place (html[data-nav-clear], v3/header/motion.ts): from 80 px of
//   scroll until 94% of the flight, as in the handoff; and to gather into its pill at 48 px, as in the handoff (html[data-nav-gather]).
// - Turning a phone or tablet mid-flight keeps the reader at the same point of the flight.
// - The still (the finished opening) shows without scripts and if the paper fails to load. With scripts it never shows before the module draws: with
//   motion the tree comes first, then the lines and birds, as the approved video opens; under reduced motion the canvas's finished frame, which sits a
//   few px off the still (critic v01), so the still would visibly jump.
import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import { PageHero, type PageHeroProps } from "@/components/ui";
import { mountFlock } from "./flock/flock.js";
import "./flock/flock.css";
import "./flock-site.css";

const BASE = "/community-hero/";
const CLEAR_AFTER = 80, CLEAR_UNTIL = 0.94;   // the handoff's header: away past 80 px, back near 94% of the flight

export function FlockHero(props: Omit<PageHeroProps, "art">) {
  const track = useRef<HTMLDivElement>(null);
  preload(`${BASE}Paper-v2.webp`, { as: "image", fetchPriority: "high" });
  useEffect(() => {
    const root = track.current!, html = document.documentElement;
    const stage = root.querySelector<HTMLElement>(".ui-hero")!, tree = root.querySelector<HTMLImageElement>("[data-tree]")!;
    // the paper failed: the module keeps the still (its own console note); show it whatever the motion setting
    const fail = () => root.setAttribute("data-fallback", "");
    tree.addEventListener("error", fail);
    if (tree.complete && !tree.naturalWidth) fail();
    const dispose = mountFlock(root);
    // the header: give way while the flock passes through its place
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0, at = 0;   // at: where in the flight the reader was at the last frame (0–1)
    const nav = () => {
      raf = 0;
      const top = -root.getBoundingClientRect().top, dist = Math.max(1, root.offsetHeight - stage.clientHeight);
      at = Math.min(1, Math.max(0, top / dist));
      const clear = !reduce.matches && root.hasAttribute("data-ready") && top > CLEAR_AFTER && top / dist < CLEAR_UNTIL;
      if (clear !== html.hasAttribute("data-nav-clear")) html.toggleAttribute("data-nav-clear", clear);
    };
    // a phone or tablet turned mid-flight: the track changes height (280svh of a new screen), so the browser's kept scroll would land elsewhere in the
    // flight or past it; keep the reader at the same point of the flight instead (critic v01). Read before this frame's nav() runs, restore after layout.
    const turned = matchMedia("(orientation: portrait)");
    const keep = () => {
      const was = at;
      if (reduce.matches || was <= 0 || was >= 1) return;
      requestAnimationFrame(() => {
        const start = root.getBoundingClientRect().top + scrollY, dist = Math.max(1, root.offsetHeight - stage.clientHeight);
        scrollTo({ top: start + was * dist, behavior: "instant" });
      });
    };
    turned.addEventListener("change", keep);
    // the header gathers at 48 px here (the handoff), not the site's 64 (critic v01)
    html.setAttribute("data-nav-gather", "48");
    const ask = () => { if (!raf) raf = requestAnimationFrame(nav); };
    const ac = new AbortController();
    addEventListener("scroll", ask, { passive: true, signal: ac.signal });
    addEventListener("resize", ask, { passive: true, signal: ac.signal });
    reduce.addEventListener("change", ask, { signal: ac.signal });
    const mo = new MutationObserver(ask); mo.observe(root, { attributes: true, attributeFilter: ["data-ready"] });
    ask();
    return () => {
      dispose(); ac.abort(); mo.disconnect(); cancelAnimationFrame(raf);
      tree.removeEventListener("error", fail); root.removeAttribute("data-fallback");
      html.removeAttribute("data-nav-clear"); html.removeAttribute("data-nav-gather"); turned.removeEventListener("change", keep);
    };
  }, []);
  return (
    <div ref={track} data-near-flight="">
      <PageHero {...props} art={<>
        {/* the handoff's still: the finished opening (no scripts, reduced motion before the first frame, a failed paper) */}
        {/* eslint-disable-next-line @next/next/no-img-element -- the handoff's own files at fixed paths: the module and its CSS address them as they are */}
        <img data-still="" src={`${BASE}Still-v2.webp`} width={748} height={748} alt="" decoding="async" />
        <canvas data-paper="" aria-hidden="true" />
        <canvas data-flock="" aria-hidden="true" />
        {/* the paper tree the module reads and cuts (same origin, never shown itself) */}
        {/* eslint-disable-next-line @next/next/no-img-element -- the module reads this image's pixels: it must be the original file, same origin */}
        <img data-tree="" hidden src={`${BASE}Paper-v2.webp`} width={1254} height={1254} alt="" />
      </>} />
    </div>
  );
}
