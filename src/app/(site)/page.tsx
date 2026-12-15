import type { Metadata } from "next";
import { connection } from "next/server";
import { PullbackPage } from "@/components/v7/pullback/PullbackPage";
import { WorldPullback } from "@/components/v7/pullback/WorldPullback";
import { DeeperPostsProvider } from "@/components/v3/proof-deeper/posts";
import { latestPosts } from "@/lib/blog/deeper";
import { og } from "@/lib/site";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// The site's first page. Since Dec 15, 2026 it is home v13, "Homepage pullback" (D504): Lawrence's fork of the lake homepage, with its own hero
// (v7/pullback's WorldPullback, the coded water by default) through PullbackPage's privHero slot; /home-v13 redirects here (next.config.ts). The page
// before, the lake hero (D500, Dec 14–15), is /home-v12; the type-only hero before that is /home-v11.
// Go deeper lists the CMS's newest posts first, handed down by DeeperPostsProvider: rendered on request as /blog is (the database is not reachable at
// build), the read cached by the CMS's tags.
export const instant = false;

// D345 (Dec 4, 2026, Lawrence picked option K of /origin-options, D344): "Built by the people who invented modern AI" shows the paper's Figure 1 as a white
// paper-and-steel model, the encoder-to-decoder wire in green, on the homepages (V7Page's other pages keep D180's whiteboard).
const ORIGIN = "/images/home/bw/origin-glass-model.webp";   // D347: K1, the same model in clear glass on a pale sweep (D346); was origin-paper-model-v02.webp

export default async function Home() {
  await connection();
  // posts: up to seven per filter (two covers and five rows), the CMS's posts only; figures: NEAR in numbers' live volume and chains (Dune)
  // the figures are not awaited (FiguresProvider takes the read): the page streams at once and they follow, below the first screen
  const posts = await latestPosts(21, "home"), figures = getFigures();
  return <DeeperPostsProvider posts={posts}><FiguresProvider value={figures}><PullbackPage top="private" turn origin={ORIGIN} privHero={<WorldPullback />} /></FiguresProvider></DeeperPostsProvider>;
}

const TITLE = "NEAR is private, by design";   // the hero's line: "NEAR is private" + the cycling word that rests on "by design"
const DESCRIPTION = "One account, any chain, private by design. NEAR encrypts your prompts and transactions so you and your agents can think and trade in confidence.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: og({ title: TITLE, description: DESCRIPTION, url: "/" }),
};
