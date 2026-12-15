import type { Metadata } from "next";
import { connection } from "next/server";
import { og } from "@/lib/site";
import { latestPosts } from "@/lib/blog/deeper";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { ChainAbstraction } from "@/components/chain-abstraction/ChainAbstraction";
import { CloseScene } from "@/components/shared/CloseScene";
import { CLOSE, META } from "@/components/chain-abstraction/content";
import { getFigures } from "@/lib/dune/figures";

// near.org/chain-abstraction, version B: the page with the "Celestial" hero (components/chain-abstraction/HeroCelestial.tsx, D503), /chain-abstraction
// Dec 14–15, 2026, until the Linear (D506) took it; everything else is /chain-abstraction's. The reference page (near-homepage-directions.vercel.app/chain-abstraction) ported onto v3's shell, closing with the
// homepage's scene over its own ground. Copy: components/chain-abstraction/content.ts. Go deeper lists the CMS's newest posts (the reference's items
// filling any gap): rendered on request as /blog is (the database is not reachable at build), the read cached by the CMS's tags.
export const instant = false;

export const metadata: Metadata = {
  title: META.title,
  description: META.description,
  alternates: { canonical: "/chain-abstraction" },
  robots: { index: false },
  openGraph: og({ url: "/chain-abstraction" }),
};

export default async function ChainAbstractionBPage() {
  await connection();
  const [deeper, figures] = await Promise.all([latestPosts(8, "chain-abstraction"), getFigures()]);   // figures: the rails' live volume, swaps, chains (Dune)   // two covers and up to six rows, as many as fit beside them (shared/news: MediaList fit)
  return <BlogShell home="/"><ChainAbstraction deeper={deeper} figures={figures} hero="celestial" /><CloseScene photo={null} sub={CLOSE.sub} primary={CLOSE.primary} ruled /></BlogShell>;
}
