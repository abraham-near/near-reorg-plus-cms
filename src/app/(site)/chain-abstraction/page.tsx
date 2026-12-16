import type { Metadata } from "next";
import { connection } from "next/server";
import { og } from "@/lib/site";
import { latestPosts } from "@/lib/blog/deeper";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { ChainAbstraction } from "@/components/chain-abstraction/ChainAbstraction";
import { CloseScene } from "@/components/shared/CloseScene";
import { CLOSE, META } from "@/components/chain-abstraction/content";
import { getFigures } from "@/lib/dune/figures";

// near.org/chain-abstraction: version D's System section (one isometric stack, D508-D510) and builders picture (D511) since Dec 15, 2026 (D512,
// Lawrence: «Make D the page»). The hero is the "Linear" since Dec 15, 2026 (D506, Lawrence's brief on the Celestial's language; the Celestial, D503,
// and the Cascade, D493, stay in the code as ChainAbstraction's `hero` options, their pages removed on Dec 15, 2026). The reference page (near-homepage-directions.vercel.app/chain-abstraction) ported onto v3's shell, closing with the
// homepage's scene over its own ground. Copy: components/chain-abstraction/content.ts. Go deeper lists the CMS's newest posts (the reference's items
// filling any gap): rendered on request as /blog is (the database is not reachable at build), the read cached by the CMS's tags.
export const instant = false;

export const metadata: Metadata = {
  title: META.title,
  description: META.description,
  alternates: { canonical: "/chain-abstraction" },
  openGraph: og({ url: "/chain-abstraction" }),
};

export default async function ChainAbstractionPage() {
  await connection();
  const figures = getFigures();   // the rails' live volume, swaps, chains (Dune): handed down unawaited, so the page never waits on it (Dec 15, 2026; CaRails)
  const deeper = await latestPosts(8, "chain-abstraction");   // two covers and up to six rows, as many as fit beside them (shared/news: MediaList fit)
  return <BlogShell home="/"><ChainAbstraction deeper={deeper} figures={figures} hero="linear" system="iso" /* D512 */ /><CloseScene photo={null} sub={CLOSE.sub} primary={CLOSE.primary} ruled /></BlogShell>;
}
