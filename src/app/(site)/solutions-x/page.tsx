import type { Metadata } from "next";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { SolutionsX } from "@/components/solutions/x/SolutionsX";
import { CLOSE, META } from "@/components/solutions/content";
import { CloseScene } from "@/components/shared/CloseScene";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// near.org/solutions, version X: "MVP" (components/solutions/x), version A cleaned after the Nov 19 2026 review, on v3's shell, closing with the
// homepage's scene; its hero is B's hub, still. It was /solutions until Dec 15 2026, when Lawrence made version D (the iso hub hero) the page (D505);
// kept here for comparison, listed in /extra. Copy: components/solutions/content.ts.
export const metadata: Metadata = {
  title: "Solutions",
  description: META.description,
  alternates: { canonical: "/solutions" },
};

// the proof strip is live (Dune, lib/dune/figures.ts): read here, handed to the client component
export default async function SolutionsXPage() {
  const figures = await getFigures();
  return <BlogShell home="/"><FiguresProvider value={figures}><SolutionsX /></FiguresProvider><CloseScene sub={CLOSE.sub} primary={CLOSE.primary} secondary={CLOSE.secondary} ruled /></BlogShell>;
}
