// The type proposal behind /design-system/proposed: one fluid scale (Utopia's method), the roles that read it, the research it rests on, and the
// map from every style measured today (data/type-audit.json) to the step that replaces it. Nothing on the site reads this yet.

import type { Fam } from "../scale";

/** the scale is drawn between 390 and 1440 px (the anchors: the sizes the design is checked at) and keeps growing at the same rate up to 1920;
 *  below 390 and above 1920 the sizes stop */
export const VW = { min: 390, anchor: 1440, max: 1920 } as const;
export const BASE = { min: 16, max: 18 } as const;
export const RATIO = { min: 1.2, max: 1.333 } as const;

const r = (n: number, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

/** no step ends more than 2.5× its phone size: past that, 200% browser zoom stops being reachable (WCAG 1.4.4; Smashing, Nov 2023) */
export const MAX_GROWTH = 2.5;

/** the size a line through (390, minPx) and (1440, atPx) reaches at 1920, held to MAX_GROWTH */
export const extend = (minPx: number, atPx: number) => r(Math.min(atPx + ((atPx - minPx) / (VW.anchor - VW.min)) * (VW.max - VW.anchor), minPx * MAX_GROWTH), 1);

/** a clamp() through minPx at 390 and atPx at 1440, in rem plus a viewport unit (vw for the page, cqi inside a preview frame); it keeps growing
 *  to 1920 unless `stop` (today's styles, measured only up to 1440) */
export function fluid(minPx: number, atPx: number, unit: "vw" | "cqi" = "vw", stop = false): string {
  if (minPx === atPx) return `${r(minPx / 16, 4)}rem`;
  const slope = (atPx - minPx) / (VW.anchor - VW.min);
  const base = minPx - slope * VW.min;
  const top = stop ? atPx : extend(minPx, atPx);
  return `clamp(${r(minPx / 16, 4)}rem, ${r(base / 16, 4)}rem + ${r(slope * 100, 4)}${unit}, ${r(top / 16, 4)}rem)`;
}

/** min: at 390 · max: at 1440 · top: at 1920 (where it stops) */
export type Step = { n: number; min: number; max: number; top: number; note?: string };
/** the steps: base × ratio^n at 390 and 1440, then on to 1920 at the same rate; the two below the base are set by hand (the ratio would shrink them under 13 px) */
const DRAWN: Omit<Step, "top">[] = [6, 5, 4, 3, 2, 1, 0].map((n) => ({ n, min: r(BASE.min * RATIO.min ** n, 1), max: r(BASE.max * RATIO.max ** n, 1) }));
const BY_HAND: Omit<Step, "top">[] = [{ n: -1, min: 14, max: 15, note: "set by hand: the ratio gives 13.3 → 13.5" }, { n: -2, min: 13, max: 13, note: "set by hand: the floor, nothing smaller" }];
export const STEPS: Step[] = [...DRAWN, ...BY_HAND]
  .map((s) => ({ ...s, top: s.min === s.max ? s.max : extend(s.min, s.max) }));
const growth = Math.max(...STEPS.map((s) => s.top / s.min));
export const step = (n: number) => STEPS.find((s) => s.n === n)!;

export type Role = { name: string; label: string; step: number; fam: Fam; w: number; lh: number; tr: number; upper?: boolean; job: string; sample: string };
/** the roles the components read: one size, face, weight, line height and tracking each */
export const ROLES: Role[] = [
  { name: "--type-display", label: "Display", step: 6, fam: "book", w: 500, lh: 0.96, tr: -0.035, job: "The Close's line, the biggest statements", sample: "Built for you" },
  { name: "--type-h1", label: "H1", step: 5, fam: "book", w: 500, lh: 0.98, tr: -0.035, job: "Every page hero", sample: "An economy that grows stronger" },
  { name: "--type-h2", label: "H2", step: 4, fam: "book", w: 500, lh: 1.04, tr: -0.025, job: "Section headings, big figures", sample: "Real usage, real revenue" },
  { name: "--type-h3-lg", label: "H3 large", step: 3, fam: "book", w: 500, lh: 1.08, tr: -0.02, job: "Step titles, mid statements", sample: "Settled in one block" },
  { name: "--type-h3", label: "H3", step: 2, fam: "book", w: 500, lh: 1.12, tr: -0.015, job: "Sub-sections, big card titles", sample: "The settlement asset" },
  { name: "--type-h4", label: "H4", step: 1, fam: "regular", w: 500, lh: 1.25, tr: -0.008, job: "Card and feature titles", sample: "Chain signatures" },
  { name: "--type-lede", label: "Lede", step: 1, fam: "regular", w: 400, lh: 1.45, tr: -0.006, job: "The paragraph under a heading", sample: "One account, every chain, no bridges." },
  { name: "--type-body", label: "Body", step: 0, fam: "regular", w: 400, lh: 1.55, tr: 0, job: "Running text", sample: "Validators stake NEAR to produce blocks and earn rewards." },
  { name: "--type-small", label: "Small", step: -1, fam: "regular", w: 400, lh: 1.5, tr: 0, job: "Card copy, notes, the footer", sample: "Fees burn 70% of every transaction." },
  { name: "--type-button", label: "Button", step: -1, fam: "regular", w: 500, lh: 1, tr: 0, job: "Buttons, tabs, pills", sample: "Get started" },
  { name: "--type-label", label: "Label", step: -2, fam: "regular", w: 500, lh: 1.3, tr: 0.06, upper: true, job: "Eyebrows, kickers (uppercase)", sample: "Protocol" },
  { name: "--type-caption", label: "Caption", step: -2, fam: "regular", w: 400, lh: 1.4, tr: 0, job: "Captions, figure sources", sample: "Source: NEAR Blocks, Dec 2026" },
  { name: "--type-mono", label: "Mono", step: -2, fam: "mono", w: 400, lh: 1.5, tr: 0, job: "Code, numbers in tables", sample: "verify(report)" },
];
export const role = (name: string) => ROLES.find((x) => x.name === name)!;
export const ACCENT_RULE = { factor: 1.18, tr: -0.02, lh: 0, w: 500 };

/** what the research says and what the proposal does with it */
export const RESEARCH: { title: string; says: string; we: string; src: { t: string; u: string }[] }[] = [
  { title: "Tokens in two layers", says: "Raw values at the bottom (the scale), role tokens on top (display, headline, title, body, label). Components only read the roles, so a role can move to another step without touching them.",
    we: "--step--2 … --step-6 hold the clamp() values; --type-h2 and the other roles read them. Components never read a step or a px value.",
    src: [{ t: "Persona", u: "https://design.withpersona.com/foundations/typography" }, { t: "Primer", u: "https://app.unpkg.com/@primer/primitives@11.10.0/files/DESIGN_TOKENS_GUIDE.md" }, { t: "UX Collective", u: "https://uxdesign.cc/mastering-typography-in-design-systems-with-semantic-tokens-and-responsive-scaling-6ccd598d9f21" }] },
  { title: "A scale small enough to remember", says: "Utopia asks for a system that fits in short-term memory. Material 3 has 15 styles and says most products need fewer.",
    we: "Nine sizes instead of 74, read by thirteen roles.",
    src: [{ t: "Smashing: Meet Utopia", u: "https://smashingmagazine.com/2021/04/designing-developing-fluid-type-space-scales/" }, { t: "Material 3 in Compose", u: "https://developer.android.com/develop/ui/compose/designsystems/material3" }] },
  { title: "Generated, fluid, with less contrast on phones", says: "Set a base and a ratio at a small and a large width; every step is a clamp() between them. A ratio that works on a big screen has too much contrast on a small one.",
    we: "16 px × 1.2 at 390, 18 px × 1.333 at 1440, and on at the same rate to 1920, where it stops. Tablet and every width between follow on their own, with no breakpoint.",
    src: [{ t: "Utopia: clamp", u: "https://utopia.fyi/blog/clamp/" }, { t: "Cloud Four", u: "https://cloudfour.com/thinks/responsive-guide-to-type-sizing/" }, { t: "Spec.fm", u: "https://spec.fm/specifics/type-scale" }] },
  { title: "Each size carries its leading and tracking", says: "Large headings take tight leading (about 1.0–1.2) and negative tracking; body takes 1.4–1.6 and none. Unitless values scale with the user's settings.",
    we: "Each role sets size, face, weight, line height and tracking together, so a heading can't get one without the others.",
    src: [{ t: "EightShapes", u: "https://medium.com/eightshapes-llc/typography-in-design-systems-6ed771432f1e" }, { t: "Figma", u: "https://www.figma.com/best-practices/typography-systems-in-figma/" }] },
  { title: "Fluid type has to survive zoom", says: "Text sized mostly by the viewport can stop browser zoom from reaching 200% (WCAG 1.4.4, failure F94). A clamp() with a rem part and a small slope can pass, if tested.",
    we: `Every step is rem plus vw. No step grows more than ${MAX_GROWTH}× from 390 to 1920 (the largest: ${growth.toFixed(1)}×; display stops there before 1920). Each page is checked at 200% zoom when it moves.`,
    src: [{ t: "W3C 1.4.4", u: "https://www.w3.org/WAI/WCAG21/Understanding/resize-text" }, { t: "W3C F94", u: "https://w3.org/WAI/WCAG21/Techniques/failures/F94.html" }, { t: "Smashing", u: "https://smashingmagazine.com/2023/11/addressing-accessibility-concerns-fluid-type" }, { t: "Adrian Roselli", u: "https://adrianroselli.com/2019/12/responsive-type-and-zoom.html" }] },
  { title: "A second face is matched by its x-height", says: "Faces with different x-heights look bigger or smaller at the same size; size-adjust or font-size-adjust evens them out. A serif italic stands out well inside sans copy.",
    we: "Kepler keeps one rule, relative to its heading (1.18em, to be checked against Montreal's x-height), so it follows the scale with no sizes of its own.",
    src: [{ t: "Chrome: mixed fonts", u: "https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/visually-stable-mixed-fonts" }, { t: "MDN font-size-adjust", u: "https://developer.mozilla.org/docs/Web/CSS/font-size-adjust" }] },
];

/** the measured roles (type-audit.json) and the proposed roles each may move to; the nearest by size at 1440 and 390 wins */
export const CANDIDATES: Record<string, string[]> = {
  h1: ["--type-display", "--type-h1", "--type-h2"],
  h2: ["--type-display", "--type-h1", "--type-h2", "--type-h3-lg", "--type-h3"],
  display: ["--type-display", "--type-h1", "--type-h2", "--type-h3-lg", "--type-h3"],
  h3: ["--type-h3-lg", "--type-h3", "--type-h4"],
  h4: ["--type-h4", "--type-h3"],
  lede: ["--type-lede", "--type-h3"],
  body: ["--type-body", "--type-lede"],
  small: ["--type-small", "--type-body"],
  button: ["--type-button"],
  label: ["--type-label"],
  caption: ["--type-caption", "--type-small"],
};

export const PHASES: { t: string; d: string }[] = [
  { t: "Agree the scale here", d: "Correct steps, roles and the accent on this page (proposed/proposal.ts). The site doesn't change." },
  { t: "Add the tokens", d: "--step-* and --type-* go into styles/tokens.css; today's --text-* become aliases of them. No visual change." },
  { t: "Shared components", d: "Header, footer, CloseScene, Go deeper, blog: their local --t-* point at the roles." },
  { t: "Page by page", d: "Most off-scale first (Community, Brand, legal). Each move is checked against screenshots at 1920, 1440, 768 and 390, and at 200% zoom." },
  { t: "Lock it", d: "Stylelint allows only var(--type-*) (and em inside the accent) for font-size; remove the dead tokens and the font-size @media overrides." },
];

export const DECISIONS = [
  "Ratio: 1.2 on phones → 1.333 on desktop (recommended, closest to today) or a quieter 1.2 → 1.25.",
  "Kepler as running text (the blog's dek and pull quote): its own steps, or Montreal.",
  "The home's hero lives in components/v1 and v7, which stay untouched: an exception, or open them for type only.",
  "Line heights rounded to a 4 px grid, or kept as ratios.",
];
