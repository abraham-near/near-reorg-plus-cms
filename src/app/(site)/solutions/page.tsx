import type { Metadata } from "next";
import { og } from "@/lib/site";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { SolutionsX } from "@/components/solutions/x/SolutionsX";
import { CLOSE, META } from "@/components/solutions/content";
import { CloseScene } from "@/components/shared/CloseScene";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";
import "@/components/solutions/d/solutions-d.css";

// near.org/solutions: version D, "Iso hub hero" (Dec 14 2026, D505), made the page on Dec 15 2026 at Lawrence's word ("make this the primary/main
// solutions"); /solutions-d redirects here, and the previous page (version X, B's hub as its hero) is at /solutions-x. It is X (SolutionsX) with one change: the hero's art is the isometric
// hub plate from Lawrence's reference (an emerald glass core, porcelain stations on hairline orbits). v03 (Dec 14): plate A (Lawrence's pick: the stations
// beside and behind the copy cleared), simplified on his note: no green tube, the three highest and three lowest stations removed. v05: the render (its floor lines taken out) fades up while its drawing's lines draw on; on the first
// scroll each piece turns into its drawing, one by one (components/solutions/d/PlateHub.tsx, HubVector.tsx). The earlier plates stay in public/solutions/hero/ as the record; their making:
// 03_design/solutions-hero/r01-iso-hub-mock/notes.md. Copy: components/solutions/content.ts.
export const metadata: Metadata = {
  title: "Solutions",
  description: META.description,
  alternates: { canonical: "/solutions" },
  openGraph: og({ url: "/solutions" }),
};
// ?plate= (a review switch: 3d, v08, v05) reads searchParams, so the page renders per request (as /foundation-art/transparency does); without this the build fails to prerender it.
export const instant = false;

// v08 (Dec 15): the plate is rendered in 3D from the same model the drawing is made from (hubModel.ts, the tool page /solutions-d/plate), so every
// edge is straight and the drawing lies on it exactly; then run image to image (Nano Banana 2.1) for richer glass, with no mark in it, and the official
// NEAR mark placed inside the core afterwards from public/brand/icon.svg (06_tests/2026-12-14-solutions-hero-iso-hub/place-mark.cjs).
// v09: the lab moved from beside the copy to the back of the hub (hubModel.ts LAB_MOVE), in the finished plate by moving its own pixels
// (06_tests/2026-12-14-solutions-hero-iso-hub/move-station.cjs). ?plate=3d shows the 3D render straight (the mark modelled inside the glass);
// ?plate=v08 the plate before the move (its drawing no longer matches it); ?plate=v05 the first AI plate.
const PLATES: Record<string, string> = {
  v09: "/solutions/hero/iso-hub-v09-nb.webp",
  "3d": "/solutions/hero/iso-hub-v09-3d.webp",
  v08: "/solutions/hero/iso-hub-v08-3d-nb.webp",
  v05: "/solutions/hero/iso-hub-v05-objects.webp",   // v03 with its floor lines taken out (D505)
};

export default async function SolutionsPage({ searchParams }: { searchParams: Promise<{ plate?: string }> }) {
  // the figures are not awaited (FiguresProvider takes the read): the page streams at once and they follow, below the first screen
  const figures = getFigures(), q = await searchParams;
  const plate = PLATES[q.plate ?? ""] ?? PLATES.v09;
  return <BlogShell home="/"><FiguresProvider value={figures}><SolutionsX hero="plate" plate={plate} /></FiguresProvider><CloseScene sub={CLOSE.sub} primary={CLOSE.primary} secondary={CLOSE.secondary} ruled /></BlogShell>;
}
