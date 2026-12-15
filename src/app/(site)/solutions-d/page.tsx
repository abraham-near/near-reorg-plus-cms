import type { Metadata } from "next";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { SolutionsX } from "@/components/solutions/x/SolutionsX";
import { CLOSE, META } from "@/components/solutions/content";
import { CloseScene } from "@/components/shared/CloseScene";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";
import "@/components/solutions/d/solutions-d.css";

// near.org/solutions, version D: "Iso hub hero" (Dec 14 2026, D505). The live page (/solutions, SolutionsX) with one change: the hero's art is the isometric
// hub plate from Lawrence's reference (an emerald glass core, porcelain stations on hairline orbits). v03 (Dec 14): plate A (Lawrence's pick: the stations
// beside and behind the copy cleared), simplified on his note: no green tube, the three highest and three lowest stations removed. v05: the render (its floor lines taken out) fades up while its drawing's lines draw on; on the first
// scroll each piece turns into its drawing, one by one (components/solutions/d/PlateHub.tsx, HubVector.tsx). The earlier plates stay in public/solutions/hero/ as the record; their making:
// 03_design/solutions-hero/r01-iso-hub-mock/notes.md. Copy: components/solutions/content.ts.
export const metadata: Metadata = {
  title: "Solutions",
  description: META.description,
  alternates: { canonical: "/solutions" },
};

const PLATE = "/solutions/hero/iso-hub-v05-objects.webp";   // v05: v03 with its floor lines taken out; the drawing draws them (D505)

export default async function SolutionsDPage() {
  const figures = await getFigures();
  return <BlogShell home="/"><FiguresProvider value={figures}><SolutionsX hero="plate" plate={PLATE} /></FiguresProvider><CloseScene sub={CLOSE.sub} primary={CLOSE.primary} secondary={CLOSE.secondary} ruled /></BlogShell>;
}
