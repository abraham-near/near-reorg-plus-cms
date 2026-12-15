// The extra pages listed at /extra, by group: explorations and the versions that were not chosen. The final pages are listed at /index (../index/pages.ts).
// Add a page here (and its 1200×750 picture in public/extra/: `npm run capture -- <href> public/extra/<name>.webp`) and it shows up at /extra.
// featured: the chosen direction in its group (a badge on the picture); it is also a card at /index.
export type Extra = { href: string; n: string; name: string; note: string; tags: string[]; img: string; featured?: boolean };
export type Group = { id: string; title: string; note: string; pages: Extra[] };

export const GROUPS: Group[] = [
  {
    id: "home",
    title: "Homepage",
    note: "Homepage versions that were not chosen. The homepage (/) is v13, the pullback (since Dec 15, 2026), in home v7's order: hero, rail, Stack; the page before it is v12, the lake; home v7, the film hero, is at /home-v7 on /index.",
    pages: [
      { href: "/", n: "v13", name: "Home · pullback", note: "Homepage pullback: Lawrence's fork of the lake homepage, its own hero with the water simulated in code and the camera pulling back as you scroll. The homepage (/) since Dec 15, 2026; /home-v13 leads there.", tags: ["Pullback hero", "Coded water", "Fork of v12"], img: "/extra/home-v13.webp", featured: true },
    ],
  },
  {
    id: "blog",
    title: "Blog",
    note: "The blog index (near.org/blog), five versions: E is the live /blog (Lawrence's choice, tabs over a grid); A is the previous /blog (direction J); B and D are the October 2026 Figma's two blog frames (2026_10_Near_Web, nodes 980:723 and 756:41); C is B on the homepage's soft ruled grid. All list the CMS's live posts, then the Go deeper reads, stories and talks.",
    pages: [
      { href: "/blog", n: "E", name: "Blog · Tabs over a grid", note: "The live blog (Lawrence's choice): the heading with a short line at its right, one lead post (photo left, text right), then text tabs (All, Blog, Press, Watch) with their counts over cards three to a row, nine at a time with Show more. The CMS's posts first, with their dates; the Go deeper items in black and white.", tags: ["Live", "Type tabs", "Lead + grid"], img: "/extra/blog-e.webp", featured: true },
    ],
  },
  {
    id: "analytics",
    title: "Analytics",
    note: "near.org/analytics in the official pages' hand (the homepage, Blog J), five versions of the doc's lean overview, and X, the MVP. X is /analytics, in the menu (since Nov 19, 2026; C, the menu's before it, is at /analytics-c). Sample figures: no live feed yet. It is the MVP from the Nov 19 review: one version, mostly copy, no eyebrows or numerals, no grid by the header, graphics as placeholders for Ali.",
    pages: [
      { href: "/analytics", n: "X", name: "Analytics · MVP", note: "D simplified for the MVP: mostly copy, two drawings kept (hero plinth, Go deeper hub) as placeholders, no eyebrows or numerals, the homepage's ruled grid from the stats down (heads, Go deeper and the products included), two dot icons.", tags: ["MVP", "Drawn, simplified", "Grid"], img: "/extra/analytics-x.webp", featured: true },
    ],
  },
  {
    id: "community",
    title: "Community",
    note: "near.org/community from the October 2026 doc (Revamp: Layout & Copy), three versions in the official pages' hand. Sample figures and events until the real ones and the Luma feed are in. X is /community, in the menu (since Nov 19, 2026; B, the menu's before it, is at /community-b). It is the MVP from the Nov 19 review: one version, mostly copy, no eyebrows or numerals, no grid by the header, graphics as placeholders for Ali.",
    pages: [
      { href: "/community", n: "X", name: "Community · MVP", note: "C made more typographic for the MVP: no eyebrows or numerals, no grid near the header, the homepage's ruled grid round the figures, the channels and the ways, an isometric drawing of crews joined by threads in the hero, the site's dot icons on the channels.", tags: ["MVP", "Typographic", "Grid"], img: "/extra/community-x.webp", featured: true },
    ],
  },
  {
    id: "history",
    title: "History",
    note: "near.org/history (History, \"From 2017 to now\" in the menu), three versions in the official pages' hand. The October 2026 doc has no copy for it: the timeline is near.org/roadmap-history's milestones, the rest adapted from the doc's Anthem Video beats (components/history/content.ts). X is /history, in the menu (since Nov 19, 2026; C, the menu's before it, is at /history-c). It is the MVP from the Nov 19 review: one version, mostly copy, no eyebrows or numerals, no grid by the header, graphics as placeholders for Ali.",
    pages: [
      { href: "/history", n: "X", name: "History · MVP", note: "MVP from the review: the years as a short sideways story after the homepage's rail (pinned, three at a time: the year on show at the centre with its text, its neighbours faint), a type-only hero, a plain Origin, Today on the ruled grid, no Ahead.", tags: ["MVP", "Rail", "Grid"], img: "/extra/history-x.webp", featured: true },
    ],
  },
  {
    id: "economics",
    title: "Economics",
    note: "near.org/economics from the October 2026 doc, three versions in the official pages' hand. Copy verbatim (components/economics/content.ts); no moving figures, by the doc's design: live numbers stay at revenue.near.org. X is /economics, in the menu (since Nov 19, 2026; A, the menu's before it, is at /economics-a). It is the MVP from the Nov 19 review: one version, mostly copy, no eyebrows or numerals, no grid by the header, graphics as placeholders for Ali.",
    pages: [
      { href: "/economics", n: "X", name: "Economics · MVP", note: "A made calm for the MVP: an isometric beside the hero (fees running into the token), the foundation, the loop and the one asset on the homepage's ruled grid, the loop drawn as four isometric stations, the products on a dark band, no eyebrows or numbering.", tags: ["MVP", "Isometric", "Grid"], img: "/extra/economics-x.webp", featured: true },
    ],
  },
  {
    id: "protocol",
    title: "Protocol",
    note: "near.org/protocol (Stack → Protocol in the menu), four versions and the final page. The final page is /protocol, in the menu (since Nov 25, 2026): the Vercel page's isometric hero, index, Private Shard, dark run and Go deeper mixed with B's pinned chapter, Speed and lower sections, after the team's Figma collage. B was the menu's page Nov 20–25 and is now at /protocol-b. Copy verbatim from the October 2026 doc (components/protocol/content.ts), regrouped for the story. The motion is illustrative, not live data.",
    pages: [
      { href: "/protocol", n: "Final", name: "Protocol · Final", note: "The final page, after the team's Figma collage: the Vercel page's isometric hero with its index (a link lights its plate) and figures, B's dark chapter for Nightshade 3.0 and dynamic resharding on the live lanes, Speed. Scale. Access., Private Shard under its sealed plate, a dark run for quantum security, Chain Signatures and developers, the AI layer, NEAR One and Secure NEAR, Go deeper over a shelf of sheets.", tags: ["Iso hero", "Pinned chapter", "Dark run"], img: "/extra/protocol-final.webp", featured: true },
    ],
  },
  {
    id: "chain-abstraction",
    title: "Chain Abstraction",
    note: "near.org/chain-abstraction, one page with three hero drawings; the rest of the page is the same. The Linear (D506), Lawrence's brief on the Celestial's language, is /chain-abstraction since Dec 15, 2026 (Lawrence's choice); the Celestial (D503), the page's hero Dec 14–15, is kept at /chain-abstraction-b; the Cascade (D493), the page's hero Dec 13–14, at /chain-abstraction-a.",
    pages: [
      { href: "/chain-abstraction", n: "C", name: "Chain Abstraction · Linear", note: "The Linear hero: seven lines in an isometric view; porcelain spheres run down them offset and at their own speeds, one green glass sphere among them; when a second wave comes in the green one leads and slows, and the others ease up beside it, turning green as they line up; scrolling turns it graphic and merges the lines into one, and back again. The Celestial's language and textures, Canvas 2D. On /chain-abstraction since Dec 15, 2026.", tags: ["Canvas 2D", "Scroll-driven", "Isometric"], img: "/extra/chain-abstraction.webp", featured: true },
    ],
  },
  {
    id: "solutions",
    title: "Solutions",
    note: "near.org/solutions (Solutions, \"Explore use cases\" in the menu) from the October 2026 doc's Solutions Hub copy, three versions in the official pages' hand. Copy verbatim (components/solutions/content.ts); the logo wall uses the partner files in the repo, the rest set as names until their logos are in. X is /solutions, in the menu (since Nov 19, 2026). It is the MVP from the Nov 19 review: one version, mostly copy, no eyebrows or numerals, no grid by the header, graphics as placeholders for Ali.",
    pages: [
      { href: "/solutions", n: "D", name: "Solutions · Iso hub hero", note: "The page (Dec 15, 2026): X with a new hero: the isometric hub from Lawrence's reference (Dec 14, 2026), an emerald glass core with porcelain stations on hairline orbits, simplified. As the page opens the render fades up while its orbits and spokes draw themselves on; on the first scroll each piece turns into a clean vector drawing of itself, one by one from the core out; once drawn, the hub turns with the scroll, and back at the top it turns back.", tags: ["Iso hub", "Scroll turn", "The page"], img: "/extra/solutions-d.webp", featured: true },
    ],
  },
  {
    id: "research",
    title: "Research",
    note: "near.org/research (Research, \"White paper and protocol work\" in the menu; near.org/papers redirects here), three versions in the official pages' hand. Hero and paper list from the October 2026 doc's Technical Papers note, summaries from the live papers page (components/research/content.ts). X is /research, in the menu (since Nov 19, 2026). It is the MVP from the Nov 19 review: one version, mostly copy, no eyebrows or numerals, no grid by the header, graphics as placeholders for Ali.",
    pages: [
      { href: "/research", n: "X", name: "Research · MVP", note: "A's catalogue made calm for the MVP: a grid-free hero with one placeholder graphic (B's paper stack), the papers as clean ruled rows with real metadata, then keep reading on the same grid, running down into the close; no kickers or numbering.", tags: ["MVP", "Catalogue", "One graphic"], img: "/extra/research-x.webp", featured: true },
    ],
  },
];

export const COUNT = GROUPS.reduce((s, g) => s + g.pages.length, 0);
