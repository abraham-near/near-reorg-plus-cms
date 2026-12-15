// Homepage pullback (D504): the one clock the hero's pull-back (./pullback.js) and the rail under it (./rail-layer.ts) share, in screens of scroll.
// The rail is pinned from the top of the page with the hero fixed over it; the hero pulls back over `cam`, fades away over `out`, and the rail's own
// arrival (the line along the horizon, the words) plays in place over `enter`; the rail's timeline then runs as on /, `pre` screens later.
const PULL_V11 = {
  // v02 (Lawrence, 2026-12-14: the type left too fast; the hand-off came too late, as two shots in a row): one overlapping dissolve. In screens of scroll:
  // v05 (Lawrence: tighter; the next section's details start sooner and overlap the title's fade; the line draws on at the real join, then settles):
  pre: 1.3,               // the screens of scroll the rail stays pinned before its own timeline starts (the N tile, "NEAR is the full stack.")
  cam: [0, 1.2],          // the camera's dolly back, and the horizon coming down onto the line on the same curve (no late dip); still settling through the dissolve
  title: [0.46, 0.72],     // the title holds sharp to here, then blurs and dissolves into the smoke over a quarter screen
  ink: 0.4,               // the section's line starts drawing on over the plate (its two runs meet on D223's 1.4 s clock)
  enter: [0.34, 0.95],     // the section's arrival in place: its range fades in over the plate from the start; its first words rise in (~0.8) as the title goes
  out: [0.72, 1.18],        // the plate fades from under the section (the hero is behind the section's transparent stage)
  wout: [0.72, 1.18],       // (?water=2 only) the water's own fade; here the same as out, unused
  hand: 0,                  // (?water=2 only) see PULL_V12
} as const;

// v12 (Lawrence, 2026-12-15, ?water=2 only): more travel across the water before the next shot; the title holds longer and is fully gone before the line;
// the line and the section come in well after. Everything later and longer; the hero's own fade is the only transition (no haze).
const PULL_V12 = {
  // v12b (Lawrence: the line was only a tiny bit early; feel the travel a little more): the second shot a beat later, not much
  pre: 1,      // v15b (Lawrence: too much scroll from "Blockchain is the backend." to "NEAR is the full stack."): line 3 starts ~1.34 screens as the lake finishes fading, not ~1.82; v12c 1.48
  cam: [0, 1.5],          // a longer dolly back (v11 1.2), low over the water, still travelling through the fade
  title: [0.5, 0.8],      // holds sharp a beat longer (v11 .46 to .72), then fades out whole as it recedes
  ink: 0.78,              // the line draws on as the title's last trace leaves
  enter: [0.7, 1.1],      // the next section arrives a beat later (v11 .34 to .95); its first marks only as the title goes
  out: [0.74, 1.5],       // v19 (Lawrence: the mountains start fading sooner, a longer ease-out): from .74 (with the water's, .66), on a long ease-out to 1.5 (pullback.js linger); v12 .88 to 1.35, linear: the hero fades from under it (v11 .72 to 1.18), the camera still moving
  wout: [0.66, 1.3],      // v16b (Lawrence: too soon; same start, much longer): ends just before the range (1.35), on an even curve (pullback.js); v16 .66 to 1.02   // v16 (Lawrence: "have the water start fading out sooner ... leave the timing of the mountains as is"): the lake goes to paper below the section's line first; the range keeps out
  // v19 (Lawrence, 2026-12-15: "NEAR is the full stack." should hand over to the next phrase as the slide along the line stops, not after a lot of
  // scrolling): the rail's timeline from that line's exit on (its exit, the problem, the answer, the stations, the end) runs this many units earlier,
  // so the line leaves while the slide settles (15 - 17.2, the slide ends at 18) and "Whoever runs the stack beneath ..." climbs in as it stops (17.8);
  // the pin is that much shorter (0.2 screen at 2.5). ?hand= to tune (0 = v18)
  hand: typeof location !== "undefined" ? +(location.search.match(/[?&]hand=([\d.]+)/)?.[1] ?? 2.5) : 2.5,
} as const;

/** v12 runs with the coded water: the default since 2026-12-15 (Lawrence: "make it the default"); ?water=0 or ?water=1 bring back the older looks.
 *  Read on the client; the server never uses the clock. */
export const PULL_W2 = typeof location !== "undefined" && !/[?&]water=[01]/.test(location.search);
export const PULL: typeof PULL_V11 | typeof PULL_V12 = PULL_W2 ? PULL_V12 : PULL_V11;

/** v17: html[data-w2] (?water=2, not ?refl=film); v18: pullback.css holds the hero's box empty until the canvas's first frame, then fades it up */
/** whether this load runs the pull-back: motion on (the OS setting and ?rm=1) and a desktop width; decided once, before the first paint, as html[data-pull] */
export const PULL_HEAD = `(function(){try{var h=document.documentElement;if(/[?&]rm=1/.test(location.search))return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(!matchMedia('(min-width: 761px)').matches)return;h.setAttribute('data-pull','');if(!/[?&]water=[01]/.test(location.search)&&!/[?&]refl=film/.test(location.search))h.setAttribute('data-w2','')}catch(e){}})();`;
