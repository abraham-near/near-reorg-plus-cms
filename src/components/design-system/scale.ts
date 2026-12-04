// The type scale as it stands (styles/tokens.css) and the draft we will correct on /design-system before any page changes.
// Every size is a CSS clamp(min, a rem + b vw, max); `at()` resolves one at a viewport width so the page can compare it with what was measured.

export type Fam = "book" | "regular" | "kepler" | "mono";

/** px of a clamp() at a viewport width (1rem = 16px) */
export function at(clamp: string, width: number): number {
  const m = clamp.match(/clamp\(\s*([\d.]+)(rem|px)\s*,\s*([\d.]+)(rem|px)\s*\+\s*([\d.]+)vw\s*,\s*([\d.]+)(rem|px)\s*\)/);
  if (!m) {
    const f = clamp.match(/^([\d.]+)(rem|px)$/);
    return f ? +f[1] * (f[2] === "rem" ? 16 : 1) : NaN;
  }
  const px = (v: string, u: string) => +v * (u === "rem" ? 16 : 1);
  const lo = px(m[1], m[2]), base = px(m[3], m[4]), vw = +m[5], hi = px(m[6], m[7]);
  return Math.round(Math.min(hi, Math.max(lo, base + (vw * width) / 100)) * 10) / 10;
}

/** the global tokens in styles/tokens.css (:root), as they are today */
export const TOKENS: { name: string; value: string; use: string }[] = [
  { name: "--text-display", value: "clamp(3rem, 1.514rem + 6.095vw, 7rem)", use: "Display (no page uses it directly)" },
  { name: "--text-page-h1", value: "clamp(2.75rem, 1.2rem + 4.2vw, 5.75rem)", use: "Every page hero's h1" },
  { name: "--text-h1", value: "clamp(2.75rem, 1.914rem + 3.429vw, 5rem)", use: "h1 (older)" },
  { name: "--text-h2", value: "clamp(2.25rem, 0.9625rem + 5.291vw, 3.5rem)", use: "Section h2" },
  { name: "--text-h3", value: "clamp(1.5rem, 1.314rem + 0.762vw, 2rem)", use: "h3" },
  { name: "--text-h4", value: "clamp(1.125rem, 0.996rem + 0.529vw, 1.25rem)", use: "h4" },
  { name: "--text-title-editorial", value: "clamp(1.5rem, 1.221rem + 1.143vw, 2.25rem)", use: "Editorial title" },
  { name: "--text-lede", value: "clamp(1.125rem, 0.911rem + 0.446vw, 1.3125rem)", use: "Lede" },
  { name: "--text-body", value: "clamp(1rem, 0.929rem + 0.149vw, 1.0625rem)", use: "Body" },
  { name: "--text-small", value: "clamp(0.875rem, 0.83rem + 0.19vw, 0.9375rem)", use: "Small" },
  { name: "--text-mono", value: "clamp(0.8125rem, 0.76rem + 0.19vw, 0.9375rem)", use: "Mono" },
  { name: "--text-button", value: "0.9375rem", use: "Button" },
  { name: "--text-label", value: "0.8125rem", use: "Label (uppercase)" },
  { name: "--text-caption", value: "0.8125rem", use: "Caption" },
];

/** the token measured sizes (1440 / 768 / 390 px) match, if any (within half a pixel at each width) */
export function matchToken(d: number | null, t: number | null, m: number | null): string | null {
  for (const tok of TOKENS) {
    const okD = d == null || Math.abs(at(tok.value, 1440) - d) < 0.6;
    const okT = t == null || Math.abs(at(tok.value, 768) - t) < 0.6;
    const okM = m == null || Math.abs(at(tok.value, 390) - m) < 0.6;
    if (okD && okT && okM) return tok.name;
  }
  return null;
}

/** The draft scale: one step per job. Sizes at 1920 / 1440 / 768 / 390. `absorbs` lists the measured roles it replaces. To be corrected on the page. */
export type Step = {
  name: string; job: string; value: string; fam: Fam; weight: number; italic?: boolean; upper?: boolean;
  tracking: string; lh: number; sample: string; absorbs: string; existing?: string;
};
export const PROPOSAL: Step[] = [
  { name: "--type-display", job: "Closing words and the largest statements (the Close band, the footer's word)", value: "clamp(2.75rem, 0.9rem + 6.6vw, 7rem)", fam: "book", weight: 500,
    tracking: "-0.035em", lh: 0.96, sample: "Own your world", absorbs: "Close .l-close__w 112 → 44, footer .b10f-wi 56 → 36, brand specimen 112 → 52" },
  { name: "--type-h1", job: "Every page hero's h1", value: "clamp(2.75rem, 1.2rem + 4.2vw, 5.75rem)", fam: "book", weight: 500, tracking: "-0.035em", lh: 0.98,
    sample: "Use cases by NEAR", absorbs: "h1 79.7 → 44 on 7 pages, legal 72 → 40, contact, home 109 → 32", existing: "--text-page-h1" },
  { name: "--type-h2", job: "Section headings", value: "clamp(2.25rem, 0.9625rem + 5.291vw, 3.5rem)", fam: "book", weight: 500, tracking: "-0.025em", lh: 1.04,
    sample: "Real usage, real revenue", absorbs: "h2 56 → 36 (51 headings), community 71 → 40, rail 49.5 → 25.7, statements 56 → 36", existing: "--text-h2" },
  { name: "--type-h3", job: "Sub-sections, step titles, big card titles", value: "clamp(1.5rem, 1.314rem + 0.762vw, 2rem)", fam: "book", weight: 500, tracking: "-0.015em", lh: 1.12,
    sample: "The settlement asset", absorbs: "h3 32 → 24 and the 28–49 px step titles (pb-step__h, ca-unl__t, ex-so__t)", existing: "--text-h3" },
  { name: "--type-h4", job: "Card and feature titles", value: "clamp(1.125rem, 0.911rem + 0.446vw, 1.3125rem)", fam: "regular", weight: 500, tracking: "-0.008em", lh: 1.25,
    sample: "Private AI you can verify", absorbs: "l-feat__t, rvd-h3, be-card__title: 21 → 18 (≈200 elements)" },
  { name: "--type-stat", job: "Big numbers (figures, counters)", value: "clamp(1.75rem, 1.2rem + 1.6vw, 2.5rem)", fam: "regular", weight: 400, tracking: "-0.03em", lh: 1,
    sample: "$38B+", absorbs: "l-fig__n 40 → 28, ex-fact__v 62 → 40, pf-num 62 → 48, cnt__live 50 → 36, hx-st__y 86 → 56" },
  { name: "--type-lede", job: "The paragraph under a heading", value: "clamp(1.125rem, 0.911rem + 0.446vw, 1.3125rem)", fam: "regular", weight: 400, tracking: "-0.006em", lh: 1.45,
    sample: "NEAR is open infrastructure for the agent economy.", absorbs: "l-lede 21 → 18, the heroes' subs (21.7, 25, 20.4 → 17–18)", existing: "--text-lede" },
  { name: "--type-body", job: "Running text", value: "clamp(1rem, 0.929rem + 0.149vw, 1.0625rem)", fam: "regular", weight: 400, tracking: "0", lh: 1.55,
    sample: "Account-level protection is the first step to a quantum-safe chain.", absorbs: "17 → 16; legal 18 → 16; post 19 → 17", existing: "--text-body" },
  { name: "--type-small", job: "Secondary text, footer and menu links", value: "clamp(0.875rem, 0.83rem + 0.19vw, 0.9375rem)", fam: "regular", weight: 400, tracking: "0", lh: 1.45,
    sample: "Share of total fees captured", absorbs: "15 → 14 everywhere (≈900 elements)", existing: "--text-small" },
  { name: "--type-button", job: "Buttons and text links", value: "0.9375rem", fam: "book", weight: 400, tracking: "-0.003em", lh: 1.2,
    sample: "Get started", absorbs: "15 (ui-btn, ui-link); md 14, sm 13 stay as Button sizes", existing: "--text-button" },
  { name: "--type-label", job: "Eyebrows and meta labels (uppercase)", value: "0.8125rem", fam: "regular", weight: 500, upper: true, tracking: "0.07em", lh: 1.2,
    sample: "Research", absorbs: "l-meta 13 (136), t-label 12, the 11 px labels", existing: "--text-label" },
  { name: "--type-caption", job: "Dates, sources, notes", value: "0.8125rem", fam: "regular", weight: 400, tracking: "0.01em", lh: 1.4,
    sample: "November 9, 2026", absorbs: "13 (dates, sources, form notes), 12.5 and 11 px ticks", existing: "--text-caption" },
  { name: "--type-mono", job: "Code, indexes, data ticks", value: "clamp(0.8125rem, 0.76rem + 0.19vw, 0.9375rem)", fam: "mono", weight: 400, tracking: "0", lh: 1.6,
    sample: "verify(report)", absorbs: "pf-code 14 → 12.5, pb-step__n 12, the 10.5–11 px ticks", existing: "--text-mono" },
];
export const ACCENT = { name: "--type-accent", value: "1.18em", note: "Kepler Medium Condensed Italic, weight 500, 1.18× the heading it sits in, tracking -0.02em, line height 0 (today --accent-scale and --tracking-accent). Section 04 has the rule and every use." };

export const FAM_CSS: Record<Fam, string> = {
  book: "var(--font-montreal-book), var(--font-montreal), sans-serif",
  regular: "var(--font-montreal), sans-serif",
  kepler: "var(--font-kepler-cn), Georgia, serif",
  mono: "var(--font-montreal-mono), ui-monospace, monospace",
};
export const FAM_NAME: Record<Fam, string> = { book: "Montreal Book", regular: "Montreal Regular", kepler: "Kepler Cond. Italic", mono: "Montreal Mono" };
