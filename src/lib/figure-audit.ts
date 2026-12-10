// A local check of which figures come from Dune: with NEXT_PUBLIC_FIGURE_AUDIT=1, every figure read from Dune (or its saved copy) carries an
// invisible mark (U+2063), and components/figures/FigureAudit.tsx boxes each number on the page: green when its text has the mark, red when not.
// Unset (production), nothing is marked and the overlay is never mounted.
export const FIGURE_AUDIT = process.env.NEXT_PUBLIC_FIGURE_AUDIT === "1";
export const MARK = "⁣";
export const mark = (s: string): string => (FIGURE_AUDIT ? s + MARK : s);
/** the mark when this live string carries it (for text built from its number, such as volumeN) */
export const markOf = (s: string): string => (s.includes(MARK) ? MARK : "");
