import type { Metadata } from "next";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { PostV } from "@/components/v3/post/v/PostV";
import { ARTICLE, type Article } from "@/components/v3/post/article";
import type { SyncSegment } from "@/lib/blog/transcript";

// A video post (the CMS's Format: Video), layout V: the shared example article cut to a short text, with one of the homepage's own clips as the
// video (public/videos/home, already in the repo) and the article's photo as its poster. A CMS video post opens in this layout at /blog/[slug].

// a transcript long enough to run past the video's height, so the transcript column scrolls inside itself
const TRANSCRIPT = [
  "At NEAR we're building for a world where AI agents are the primary actors, and this means that the function of money changes. In a traditional world you see people need to rely on banks and custodians to be able to look after their funds, and that's just not how agents will perform.",
  "We know that the behavior of agents needs to be super fast, with autonomy to be able to move at really high speed, and that's what NEAR gives you. The ability as well with NEAR's chain signatures means the agents can choose any currency that they need to use, which drives value back into the NEAR token on every single transaction.",
  "We believe long term that the NEAR token will be the currency that agents will choose, and this is why we've built AI infrastructure and cross-chain infrastructure to facilitate those trades.",
  "When an agent acts for you it has to hold keys, sign, and settle without waiting for a person in the loop. Every step that needs a human approval is a step where the agent stops being useful, so the chain underneath has to make those steps cheap, fast and final.",
  "That's why sharding matters, and why we keep pushing the throughput of the network: thousands of agents trading with each other create a load that looks nothing like people clicking buttons in a wallet.",
  "And it's why intents matter. An agent shouldn't need to know which chain holds the liquidity. It says what it wants, and the network finds the best way to get there, on NEAR or anywhere else.",
];

/** a made-up sentence sync for the demo (the CMS lines real ones up with the video's subtitles): the sentences spread evenly over the
    8-second clip, so the page shows the mark, the follow and click-to-seek */
const CLIP_MS = 8000;
function demoSync(paragraphs: string[]): SyncSegment[] {
  const starts = paragraphs.flatMap((p, i) => [...p.matchAll(/(?:^|(?<=[.!?]\s))\S/g)].map((m) => [i, m.index] as const));
  return starts.map(([i, off], k) => [i, off, Math.round((k * CLIP_MS) / starts.length)]);
}

const VIDEO_ARTICLE: Article = {
  ...ARTICLE,
  body: { blocks: "blocks" in ARTICLE.body ? ARTICLE.body.blocks.filter((b) => b.k === "p").slice(0, 2) : [] },
  sections: [],
  takeaways: ARTICLE.takeaways.slice(0, 2),
  video: { kind: "file", src: "/videos/home/home-hero-clouds-v1.mp4" },
  transcript: TRANSCRIPT,
  transcriptSync: { level: "sentence", segments: demoSync(TRANSCRIPT) },
};

export const metadata: Metadata = { title: `${ARTICLE.title} · Post V (video)`, description: ARTICLE.dek };

export default function PostPageV() {
  return <BlogShell home="/"><PostV article={VIDEO_ARTICLE} /></BlogShell>;
}
