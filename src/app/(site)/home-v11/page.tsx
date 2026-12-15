import type { Metadata } from "next";
import { connection } from "next/server";
import { V7Page } from "@/components/v7/V7Page";
import { DeeperPostsProvider } from "@/components/v3/proof-deeper/posts";
import { latestPosts } from "@/lib/blog/deeper";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// Home v11 (Dec 14, 2026): the homepage as it was Nov 25 to Dec 14, 2026, kept for comparison when the lake hero took / (D500): home v10's type-only
// cycling hero ("NEAR is private" + the word that rests on "by design") in home v7's order, the Stack turning in 3D, and Origin's glass model (D345, D347).
export const instant = false;

const ORIGIN = "/images/home/bw/origin-glass-model.webp";

export const metadata: Metadata = {
  title: "Home v11 · Type-only hero",
  description: "One account, any chain, private by design. NEAR encrypts your prompts and transactions so you and your agents can think and trade in confidence.",
  alternates: { canonical: "/" },
};

export default async function HomeV11() {
  await connection();
  const [posts, figures] = await Promise.all([latestPosts(21, "home"), getFigures()]);
  return <DeeperPostsProvider posts={posts}><FiguresProvider value={figures}><V7Page top="private" turn origin={ORIGIN} /></FiguresProvider></DeeperPostsProvider>;
}
