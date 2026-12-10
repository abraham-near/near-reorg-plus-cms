// A local check of the figures that should stay current: with NEXT_PUBLIC_FIGURE_AUDIT=1, each one carries an invisible mark right after it,
// LIVE (U+2063) when it was read from Dune (or its saved copy) and STALE (U+2064) when it is fixed in the code (a snapshot or a hard-coded
// figure that should update); components/figures/FigureAudit.tsx boxes them, green and red. Elements can say the same with data-figure="live" or
// "stale". Every other number is left alone. Unset (production), nothing is marked and the overlay is never mounted.
export const FIGURE_AUDIT = process.env.NEXT_PUBLIC_FIGURE_AUDIT === "1";
export const LIVE = "⁣";
export const STALE = "⁤";
/** a figure read from Dune */
export const mark = (s: string): string => (FIGURE_AUDIT ? s + LIVE : s);
/** a figure that should update but is fixed in the code */
export const stale = (s: string): string => (FIGURE_AUDIT ? s + STALE : s);
/** the mark this string carries, for text built from its number (such as volumeN) */
export const markOf = (s: string): string => (s.includes(LIVE) ? LIVE : s.includes(STALE) ? STALE : "");
/** data-figure for an element whose figures follow this string's mark */
export const figureAttr = (s: string): "live" | "stale" | undefined => (s.includes(LIVE) ? "live" : s.includes(STALE) ? "stale" : undefined);
/** data-figure for an element whose figures are fixed in the code */
export const staleAttr = FIGURE_AUDIT ? ("stale" as const) : undefined;
