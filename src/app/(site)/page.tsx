import type { Metadata } from "next";
import { connection } from "next/server";
import { V7Page } from "@/components/v7/V7Page";
import { WorldLake } from "@/components/v7/lake/WorldLake";
import { DeeperPostsProvider } from "@/components/v3/proof-deeper/posts";
import { latestPosts } from "@/lib/blog/deeper";
import { og } from "@/lib/site";
import { FiguresProvider } from "@/components/figures/FiguresProvider";
import { getFigures } from "@/lib/dune/figures";

// The site's first page. Since Dec 14, 2026 (D500, Lawrence: "put it on /") its hero is the lake (home v12's WorldLake: "NEAR is private" and the
// changing word drawn over the mountain-and-lake film), through V7Page's privHero slot; the page as it was before, with the type-only hero, is /home-v11.
// Before that (Nov 25 to Dec 14, 2026): home v10's cycling hero ("NEAR is private" + the word that rests on "by design") in home v7's order: the
// hero, then the rail ("AI is the frontend…", the side-scrolling section), then the dark Stack, then the lower page (Real Usage leads Go deeper). That
// is V7Page `top` without `stackFirst`, the same page as /home-v8 but for `turn` (Dec 2, 2026): the Stack's drawing turns in 3D with the scroll (r44's tower). Home v10 (Stack second) stays at /home-v10, v9 at /home-v9, v7 at /home-v7.
// Go deeper (v3's ProofDeeper inside V7Page) lists the CMS's newest posts first, handed down by DeeperPostsProvider (V7Page is not ours to change):
// rendered on request as /blog is (the database is not reachable at build), the read cached by the CMS's tags.
export const instant = false;

// D345 (Dec 4, 2026, Lawrence picked option K of /origin-options, D344): "Built by the people who invented modern AI" shows the paper's Figure 1 as a white
// paper-and-steel model, the encoder-to-decoder wire in green, on "/" only (V7Page's other pages keep D180's whiteboard).
const ORIGIN = "/images/home/bw/origin-glass-model.webp";   // D347: K1, the same model in clear glass on a pale sweep (D346); was origin-paper-model-v02.webp

export default async function Home() {
  await connection();
  // posts: up to seven per filter (two covers and five rows), the CMS's posts only; figures: NEAR in numbers' live volume and chains (Dune)
  const [posts, figures] = await Promise.all([latestPosts(21, "home"), getFigures()]);
  return <DeeperPostsProvider posts={posts}><FiguresProvider value={figures}><V7Page top="private" turn origin={ORIGIN} privHero={<WorldLake />} /></FiguresProvider></DeeperPostsProvider>;
}

const TITLE = "NEAR is private, by design";   // v10's hero: "NEAR is private" + the cycling word that rests on "by design"
const DESCRIPTION = "One account, any chain, private by design. NEAR encrypts your prompts and transactions so you and your agents can think and trade in confidence.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: og({ title: TITLE, description: DESCRIPTION, url: "/" }),
};
