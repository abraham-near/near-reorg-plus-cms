"use client";
// Homepage pullback (home v13, Dec 14, 2026; the hero on / since Dec 15, D504): a fork of ../lake (/home-v12's hero, D500), Lawrence's alternate homepage. Copied file for file, with its
// classes renamed (pin--pullback, near-pullback, pullback-copy, pullback-fade, --pullback-mask) so its global CSS never reaches / after a client-side
// visit; ./pullback.js is ../lake/lake.js with the same renames, and the film, plate and stills are still /home-lake/'s. Change this copy, not ../lake.
// What follows is ../lake/WorldLake.tsx's note, as forked:
// Home v12's hero (D500, 2026-12-14): "Quiet titles on the lake", the approved ChatGPT handoff (04_references/raw/2026-12-14-home-lake-handoff), in place
// of v10's type-only cycling hero (../private). The handoff's module draws it, unchanged but for its video URL (./lake.js): one WebGL 2 canvas, the
// mountain-and-lake plate as its texture, "NEAR is private" and the word after it (AI … by design, one every 2 s on the video's own clock, each rising
// 0.196 em into place with no overshoot) drawn into a second canvas, and the letters' reflection displaced by the waves sampled from the video. The
// image fades into the paper below it, and the fade band rises as the hero scrolls away (and falls back on the way up).
// - The world's DOM contract (v1/world/boot.ts: .pin > .stage > canvas, .globe, .hero) as WorldPrivate keeps it, so the rail, the Stack and the header's
//   quiet Get started (V1Boot: html[data-hero-in-view] while .hero shows) work as on /.
// - Screen readers get one H1, "NEAR is private by design."; the canvas and the still are hidden from them; the copy and the button are live DOM.
// - Load intro (Lawrence, 2026-12-14): the title's words rise in one by one, the copy and Get started follow, and the cycling word starts after a
//   moment of nothing (lake.js draws the canvas part, lake.css the copy, both cued by data-intro). Until the first frame, the plate shows without its
//   words (plate-*.webp, the film's first frame as the canvas draws it), so nothing shows and then vanishes.
// - The still with its words (the "by design" frame) is for reduced motion (the OS setting or ?rm=1), Save-Data, no WebGL 2, a failed video, fonts
//   that can't be aliased for the canvas, or a film that hasn't drawn within LATE ms (data-still: the copy then comes on at once, and a late film
//   takes over without the title's intro). The video loads only once the hero is on screen with motion on, and pauses when the hero leaves the
//   screen or the tab is hidden (the module).
// - Video: the handoff's 47 MB master (1820 x 1138, 24 fps, 480 frames, the loop and its dissolve baked in) re-encoded without changing its frames:
//   one 1440 x 900 file (4 MB, committed) for every screen; the phone canvas squeezes the whole frame into 1080 px, as the handoff does.
//   Same origin on purpose: WebGL can't read a video from the /cms/ bucket, which sends no CORS header.
// - No pause control: Lawrence removed it (2026-12-14), against critic v01's WCAG 2.2.2 note (D500).
import { useEffect, useRef } from "react";
import { mountLake } from "./pullback.js";
import "./pullback.css";

const BASE = "/home-lake/";
// one film for every screen (2026-12-14): 1440 x 900 H.264 CRF 28, 4 MB, small enough for the repo; it scores as the old 1280 phone file did
// against the 47 MB master, and on the page it reads as the old 1820 desktop file (06_tests/2026-12-14-home-lake/film-ab-r2/)
const VIDEO = `${BASE}lake-forest-d2-1440.mp4`;
// Phones (Dec 15, 2026): the same film at 960 x 600 (scripts' encode, all 440 frames at 24 fps) instead of the 1440 x 900 one, 3.5 MB on every visit.
// The film is mostly mist and grain, so it gives little: ~2 MB at VMAF 85–86 against the full film (some softening in the mist, chosen for the
// weight). The first encode the phone can play: AV1, HEVC (every iPhone's decoder), else H.264 (2.7 MB). Desktop keeps the full film.
const PHONE_FILMS: [string, string][] = [
  [`${BASE}lake-forest-d2-960-av1.mp4`, 'video/mp4; codecs="av01.0.04M.10"'],
  [`${BASE}lake-forest-d2-960-hevc.mp4`, 'video/mp4; codecs="hvc1.1.6.L93.B0"'],
  [`${BASE}lake-forest-d2-960-h264.mp4`, 'video/mp4; codecs="avc1.64001F"'],
];
function phoneFilm(): string {
  if (!matchMedia("(max-width: 760px)").matches) return VIDEO;
  const v = document.createElement("video");
  return (PHONE_FILMS.find(([, type]) => v.canPlayType(type) === "probably") ?? PHONE_FILMS[PHONE_FILMS.length - 1])[0];
}   // forest branch: plate D2 (pullback.js has the note)
const LATE = 2500;   // ms for the film to draw its first frame before the still with its words (and the copy) is shown instead
/* the word-free plate is chosen in CSS media terms, before any script runs, only where the intro can play; the still with words is the fallback */
const INTRO = "(prefers-reduced-motion: no-preference) and (scripting: enabled)";

/* The canvas asks for "LakeN" (weight 300: Montreal Book) and "LakeK" (Kepler Medium Condensed Italic), the handoff's names for the site's own files.
   Register those names on the very files next/font already loaded (same URLs, so from cache, never a second download): find next/font's @font-face
   for each family in the page's style sheets and reuse its src. */
const ALIASES = [
  { alias: "LakeN", weight: "300", cssVar: "--font-montreal-book" },
  { alias: "LakeK", weight: "400", cssVar: "--font-kepler-cn" },
] as const;
let aliased: Promise<boolean> | null = null;

function faceSrc(family: string): string | null {
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of Array.from(rules)) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      if (rule.style.getPropertyValue("font-family").trim().replace(/^["']|["']$/g, "") !== family) continue;
      const base = sheet.href ?? location.href;   // a style sheet's url() is relative to the sheet, a FontFace's to the page
      return rule.style.getPropertyValue("src").replace(/url\((["']?)(.*?)\1\)/g, (_, _q, u: string) => `url("${new URL(u, base).href}")`);
    }
  }
  return null;
}

function aliasFonts(): Promise<boolean> {
  aliased ??= (async () => {
    const root = getComputedStyle(document.documentElement);
    const faces = ALIASES.map(({ alias, weight, cssVar }) => {
      const family = root.getPropertyValue(cssVar).split(",")[0]?.trim().replace(/^["']|["']$/g, "");
      const src = family ? faceSrc(family) : null;
      return src ? new FontFace(alias, src, { weight, style: "normal", display: "swap" }) : null;
    });
    if (faces.some((f) => !f)) return false;
    await Promise.all(faces.map((f) => f!.load()));
    for (const f of faces) document.fonts.add(f!);
    return true;
  })().catch(() => false);
  return aliased;
}

export function WorldPullback() {
  const hero = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = hero.current;
    if (!root) return;
    // the still with its words: a <source> told not to match is a relevant mutation, so the <picture> picks the <img> again (lake.js does the same
    // on a failure, through the same attribute: the observer below)
    // (the plates' own media queries are kept to put back on cleanup: React's dev mode mounts, cleans up and mounts again)
    const plates = [...root.querySelectorAll<HTMLSourceElement>("source[data-plate]")], media = plates.map((s) => s.getAttribute("media"));
    // load the still before the <picture> switches to it, so it never shows a blank frame (critic v04)
    // and when the plate is what shows, fade the still in over it (a layer, .pullback-fade, in the picture's own box) before the swap (critic v06: a cut);
    // under ?rm=1 it simply swaps
    let fading: HTMLImageElement | null = null;
    const swap = () => [...plates].reverse().forEach((s) => s.setAttribute("media", "not all"));   // last first: a phone never matches the desktop plate in between (critic v08)
    const words = (fade = true) => {
      if (fading || !plates.some((s) => s.getAttribute("media") !== "not all")) return;
      const pic = root.querySelector<HTMLImageElement>("picture img");
      if (!fade || !pic?.currentSrc.includes("/plate-")) { swap(); return; }
      const img = new Image(); img.className = "pullback-fade"; img.alt = ""; img.setAttribute("aria-hidden", "true"); fading = img;
      img.src = matchMedia("(max-width: 760px)").matches ? `${BASE}still-1080-forest-d2.webp` : `${BASE}still-2048-forest-d2.webp`;
      img.decode().catch(() => {}).then(() => {
        if (fading !== img || !root.hasAttribute("data-still")) return;
        root.querySelector("picture")!.after(img);
        requestAnimationFrame(() => requestAnimationFrame(() => img.classList.add("is-in")));
        img.addEventListener("transitionend", () => { swap(); requestAnimationFrame(() => { img.remove(); if (fading === img) fading = null; }); }, { once: true });
      });
    };
    const still = (fade = true) => { if (!root.hasAttribute("data-still")) root.setAttribute("data-still", ""); words(fade); };
    const mo = new MutationObserver(() => { if (root.hasAttribute("data-still")) words(); });
    mo.observe(root, { attributes: true, attributeFilter: ["data-still"] });
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || document.documentElement.hasAttribute("data-rm")) {
      still(!document.documentElement.hasAttribute("data-rm"));   // ?rm=1 has had the still since the first paint (CSS); Save-Data fades it in (critic v07)
      return () => { mo.disconnect(); root.removeAttribute("data-still"); plates.forEach((s, i) => s.setAttribute("media", media[i] ?? "not all")); };
    }
    let dispose: (() => void) | undefined, dead = false;
    const late = setTimeout(() => { if (!root.hasAttribute("data-intro")) still(); }, LATE);
    aliasFonts().then((ok) => {
      if (dead) return;
      if (!ok) { console.warn("[lake] the site's fonts were not found for the canvas: the still stays"); still(); return; }
      const pull = document.documentElement.hasAttribute("data-pull");
      dispose = mountLake(root, pull ? VIDEO : phoneFilm(), { pull });
    });
    return () => {
      dead = true; clearTimeout(late); dispose?.(); mo.disconnect(); fading?.remove(); fading = null;
      root.removeAttribute("data-intro"); root.removeAttribute("data-still");
      plates.forEach((s, i) => s.setAttribute("media", media[i] ?? "not all"));
    };
  }, []);
  return (
    <div className="pin pin--pullback">
      <div className="stage" aria-hidden="true"><canvas /></div>
      <div className="globe" aria-hidden="true" />
      {/* ultrawide screens: the lake, blurred, in the side strips the height-capped film leaves (pullback.css .pullback-ambient) */}
      <div className="pullback-ambient" aria-hidden="true" />
      <section ref={hero} className="hero near-pullback" aria-labelledby="hero-h">
        <h1 id="hero-h">NEAR is private by design.</h1>
        {/* the plate (word-free, where the intro will play) or the still with its words: art-directed at the canvas's own sizes so it sits exactly
            where the canvas draws; alt="" keeps it from screen readers */}
        <picture>
          <source data-plate="" media={`${INTRO} and (max-width: 760px)`} srcSet={`${BASE}plate-1080-forest-d2.webp`} width={1080} height={1231} />
          <source data-plate="" media={INTRO} srcSet={`${BASE}plate-2048-forest-d2.webp`} width={2048} height={1280} />
          <source media="(max-width: 760px)" srcSet={`${BASE}still-1080-forest-d2.webp`} width={1080} height={1231} />
          <img src={`${BASE}still-2048-forest-d2.webp`} width={2048} height={1280} alt="" fetchPriority="high" decoding="async" />
        </picture>
        <canvas aria-hidden="true" />
        <div className="pullback-copy">
          <p>
            One account, any chain, private by design. NEAR encrypts your prompts and transactions so you and your agents can think and trade in
            confidence. Fully sharded, quantum-ready, and permissionless to the core, NEAR is the infrastructure for a <mark>user-owned agent economy.</mark>
          </p>
          {/* as on /: the hero's Get started jumps to Get into NEAR lower on the page (ProofDeeper #paths); the header's keeps near.com */}
          <a className="cta" href="#paths">Get started <span className="arr" aria-hidden="true" /></a>
        </div>
      </section>
    </div>
  );
}
