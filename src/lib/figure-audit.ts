// TEMPORARY figure audit; remove before launch (docs/figure-audit.md). Each figure that should stay current carries an invisible mark right
// after it: LIVE (U+2063) when it was read from Dune (or its saved copy), STALE (U+2064) when it is fixed in the code (a snapshot or a
// hard-coded figure that should update), FIXED (U+2062) for a static claim whose value or source still has to be settled (finality, TPS, years,
// uptime). Elements can say the same with data-figure="live", "stale" or "fixed". The marks are always there; the boxes show only with
// ?figures=on in the address (components/figures/FigureAudit.tsx): green, red and yellow. Every other number is left alone.
export const LIVE = "⁣";
export const STALE = "⁤";
export const FIXED = "⁢";
/** a figure read from Dune */
export const mark = (s: string): string => s + LIVE;
/** a figure that should update but is fixed in the code */
export const stale = (s: string): string => s + STALE;
/** a static claim (protocol facts, benchmarks): its value or source still has to be settled */
export const fixed = (s: string): string => s + FIXED;
/** the mark this string carries, for text built from its number (such as volumeN) */
export const markOf = (s: string): string => (s.includes(LIVE) ? LIVE : s.includes(STALE) ? STALE : s.includes(FIXED) ? FIXED : "");
/** data-figure for an element whose figures follow this string's mark */
export const figureAttr = (s: string): "live" | "stale" | "fixed" | undefined =>
  s.includes(LIVE) ? "live" : s.includes(STALE) ? "stale" : s.includes(FIXED) ? "fixed" : undefined;
/** data-figure for an element whose figures are fixed in the code */
export const staleAttr = "stale" as const;
