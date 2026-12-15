import type { Metadata } from "next";
import { connection } from "next/server";
import { V7Page } from "@/components/v7/V7Page";
import { WorldLake } from "@/components/v7/lake/WorldLake";
import { DeeperPostsProvider } from "@/components/v3/proof-deeper/posts";
import { latestPosts } from "@/lib/blog/deeper";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// Home v12 (D500, Dec 14, 2026): the homepage (/) with Lawrence's lake hero ("Quiet titles on the lake", the ChatGPT handoff) in place of the type-only
// cycling hero: the same page otherwise, through V7Page's privHero slot (V7Page unchanged): the rail, the dark Stack turning in 3D, Real Usage, proof,
// Origin's glass model and Go deeper with the CMS's newest posts. Lawrence chose it for / on Dec 14, 2026 (D500): / is now this page; the old / is /home-v11.
export const instant = false;

const ORIGIN = "/images/home/bw/origin-glass-model.webp";   // as on / (D345, D347)

export const metadata: Metadata = {
  title: "Home v12 · Lake",
  description: "One account, any chain, private by design. NEAR encrypts your prompts and transactions so you and your agents can think and trade in confidence.",
  alternates: { canonical: "/" },   // a version of the homepage not (yet) chosen: search engines are pointed to /
};

export default async function HomeV12() {
  await connection();
  const [posts, figures] = await Promise.all([latestPosts(21, "home"), getFigures()]);
  return <DeeperPostsProvider posts={posts}><FiguresProvider value={figures}><V7Page top="private" turn origin={ORIGIN} privHero={<WorldLake />} /></FiguresProvider></DeeperPostsProvider>;
}
