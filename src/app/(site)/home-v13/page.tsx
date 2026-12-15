import type { Metadata } from "next";
import { connection } from "next/server";
import { PullbackPage } from "@/components/v7/pullback/PullbackPage";
import { WorldPullback } from "@/components/v7/pullback/WorldPullback";
import { DeeperPostsProvider } from "@/components/v3/proof-deeper/posts";
import { latestPosts } from "@/lib/blog/deeper";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// Home v13, "Homepage pullback" (Dec 14, 2026): Lawrence's fork of the homepage (/) as it stood with the lake hero (D500), to work on an alternate
// version. Forked as / is, through V7Page's privHero slot (V7Page unchanged), with the hero from its own copy (v7/pullback) so the alternate can change
// without touching /. Anything else on the page that the alternate changes gets its own copy too, never an edit to the code / uses.
export const instant = false;

const ORIGIN = "/images/home/bw/origin-glass-model.webp";   // as on / (D345, D347)

export const metadata: Metadata = {
  title: "Home v13 · Pullback",
  description: "One account, any chain, private by design. NEAR encrypts your prompts and transactions so you and your agents can think and trade in confidence.",
  alternates: { canonical: "/" },   // a version of the homepage not (yet) chosen: search engines are pointed to /
};

export default async function HomeV13() {
  await connection();
  const [posts, figures] = await Promise.all([latestPosts(21, "home"), getFigures()]);
  return <DeeperPostsProvider posts={posts}><FiguresProvider value={figures}><PullbackPage top="private" turn origin={ORIGIN} privHero={<WorldPullback />} /></FiguresProvider></DeeperPostsProvider>;
}
