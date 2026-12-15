// Homepage pullback (D504): the one clock the hero's pull-back (./pullback.js) and the rail under it (./rail-layer.ts) share, in screens of scroll.
// The rail is pinned from the top of the page with the hero fixed over it; the hero pulls back over `cam`, fades away over `out`, and the rail's own
// arrival (the line along the horizon, the words) plays in place over `enter`; the rail's timeline then runs as on /, `pre` screens later.
export const PULL = {
  // v02 (Lawrence, 2026-12-14: the type left too fast; the hand-off came too late, as two shots in a row): one overlapping dissolve. In screens of scroll:
  // v05 (Lawrence: tighter; the next section's details start sooner and overlap the title's fade; the line draws on at the real join, then settles):
  pre: 1.3,               // the screens of scroll the rail stays pinned before its own timeline starts (the N tile, "NEAR is the full stack.")
  cam: [0, 1.2],          // the camera's dolly back, and the horizon coming down onto the line on the same curve (no late dip); still settling through the dissolve
  title: [0.46, 0.72],     // the title holds sharp to here, then blurs and dissolves into the smoke over a quarter screen
  ink: 0.4,               // the section's line starts drawing on over the plate (its two runs meet on D223's 1.4 s clock)
  enter: [0.34, 0.95],     // the section's arrival in place: its range fades in over the plate from the start; its first words rise in (~0.8) as the title goes
  out: [0.72, 1.18],        // the plate fades from under the section (the hero is behind the section's transparent stage)
} as const;

/** whether this load runs the pull-back: motion on (the OS setting and ?rm=1) and a desktop width; decided once, before the first paint, as html[data-pull] */
export const PULL_HEAD = `(function(){try{var h=document.documentElement;if(/[?&]rm=1/.test(location.search))return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;if(!matchMedia('(min-width: 761px)').matches)return;h.setAttribute('data-pull','')}catch(e){}})();`;
