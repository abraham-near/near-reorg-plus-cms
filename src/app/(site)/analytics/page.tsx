import type { Metadata } from "next";
import { og } from "@/lib/site";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { AnalyticsX } from "@/components/analytics/x/AnalyticsX";
import { HERO } from "@/components/analytics/content";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// near.org/analytics, version X: "MVP", the one in the menu (/analytics-x redirects here), D simplified after the Nov 19 review (components/analytics/x), on v3's shell. Copy and figures: components/analytics/content.ts.
export const metadata: Metadata = {
  title: "Analytics",
  description: HERO.sub,
  alternates: { canonical: "/analytics" },
  openGraph: og({ url: "/analytics" }),
};

// the core stats are live (Dune, lib/dune/figures.ts): read here, handed to the client component
export default async function AnalyticsPage() {
  const figures = await getFigures();
  return <BlogShell home="/"><FiguresProvider value={figures}><AnalyticsX /></FiguresProvider></BlogShell>;
}
