// The patterns the site rebuilds most, counted from the code of the menu's pages (Dec 2026; see patterns.ts for where each copy lives), and the
// shared component in components/ui that replaces them. Nothing on the site uses these components yet: /design-system/components is where they
// are built and checked before they replace the copies.

export type Entry = {
  id: string; name: string; component: string; file: string;
  copies: number; pages: number;
  replaces: string;
  props: [string, string, string][]; // name, type, what it does
  usage: string;
};

export const INVENTORY: Entry[] = [
  { id: "hero", name: "Page hero", component: "PageHero", file: "ui/PageHero.tsx", copies: 12, pages: 15,
    replaces: "pf-hero (Protocol, CA, QS), ex-hero, hx-hero, rx-hero, sx-hero, bx-hero, cmx-hero, anx-hero, fb-hero; text-only be-head, ct-about, lg-hero",
    props: [["title", "string", "the H1, one string"], ["accent", "string | string[]", "the word(s) in Kepler"], ["square", "boolean", "ends on the green square"],
      ["name", "string", "the page's name over a sentence-long H1"], ["lede", "ReactNode", "the paragraph under it (--type-lede)"],
      ["primary / secondary", "{ label, href, external? }", "ink pill and the text link beside it"], ["art", "ReactNode", "the drawing; leave out for a text hero"]],
    usage: `<PageHero title="An economy that grows stronger the more it's used" accent="stronger"
  lede="NEAR isn't just a blockchain …" primary={{ label: "See the live numbers", href: "/analytics" }}
  secondary={{ label: "How it works", href: "#loop" }} art={<HeroIso />} />` },
  { id: "card", name: "Feature card", component: "Card · CardRow", file: "ui/Card.tsx", copies: 10, pages: 9,
    replaces: "pb-card, pb-sec__i, ca-card, ex-so, ex-job, ff-pillar, cmx way, rx-ln, anx-card, sx-sol",
    props: [["title", "string", "--type-h4 (md) or --type-h3 (lg)"], ["body", "ReactNode", "--type-small (md) or --type-body (lg)"], ["kicker", "string", "an Eyebrow over the title"],
      ["icon", "ReactNode", "44 px box"], ["link", "{ label, href, external? }", "pinned to the bottom so a row lines up"], ["size", "md | lg", "md for rows of 3–4, lg for 2–3"], ["as", "h3 | h4", "the title's level"]],
    usage: `<CardRow items={WAYS.map((w) => ({ title: w.t, body: w.b, link: { label: w.cta, href: w.href } }))} />` },
  { id: "section", name: "Section head", component: "SectionHead", file: "ui/SectionHead.tsx", copies: 9, pages: 13,
    replaces: "l-h2, l-h2--m, pf-h2, pb-h2, sx-h2, rx-h2, anx-h2, cmx-h2, fb-h2; the head rows l-head, ex-head, sx-head, anx-head",
    props: [["title", "string", "--type-h2"], ["accent", "string | string[]", "the Kepler word"], ["lede", "ReactNode", "--type-lede"], ["eyebrow", "string", "a label over the title"],
      ["layout", "split | stack", "two ruled cells (default) or one"], ["as", "h2 | h3", "the level; the look stays --type-h2"], ["id", "string", "for aria-labelledby on the section"]],
    usage: `<section aria-labelledby="loop-h">
  <SectionHead id="loop-h" title="The loop at the center of it all" accent="loop" lede="Most blockchains don't capture …" />
</section>` },
  { id: "accent", name: "Accent heading", component: "Accent", file: "ui/Accent.tsx", copies: 9, pages: 16,
    replaces: "Acc (protocol/b/parts), the copies in history/x, economics/x, community/x; Words (foundation/e, analytics/x); hand-written <span class=\"accent\"> on Blog, ProofDeeper, Analytics",
    props: [["text", "string", "the whole line, as one string"], ["accent", "string | string[]", "the word(s) set in Kepler (the .accent rule)"], ["square", "boolean", "the green square at the end"]],
    usage: `<h2 className="t-h2"><Accent text="Where the community meets" accent="meets" /></h2>` },
  { id: "eyebrow", name: "Eyebrow / label", component: "Eyebrow", file: "ui/Eyebrow.tsx", copies: 8, pages: 12,
    replaces: "l-meta, pb-step__n, t-label, ff-k, rvd-gauge__l, cmx-ev__past-h, pbv-cover__label, lg-toc__h",
    props: [["children", "ReactNode", "the label (--type-label, uppercase)"], ["index", "string", "a mono number before it"], ["dot", "boolean", "a green dot (live, current)"],
      ["tone", "muted | ink | green", "colour"], ["as", "span | p | div", "the element"]],
    usage: `<Eyebrow index="01" tone="green">Scalable sharding</Eyebrow>` },
  { id: "stat", name: "Stat / figure", component: "Stat · StatRow", file: "ui/Stat.tsx", copies: 8, pages: 8,
    replaces: "l-fig (Protocol, Solutions, QS, ProofDeeper), ex-fact, cmx-stat + Count, anx-stat + another Count, anx-rev__num, pf-num",
    props: [["value", "string", "the figure"], ["unit", "string", "after it, smaller and muted"], ["caption", "ReactNode", "what it counts"], ["note", "ReactNode", "a source or date"],
      ["size", "row | hero | proof", "--type-h2 (default), --type-h1, --type-h3-lg"]],
    usage: `<StatRow items={STATS.map((s) => ({ value: s.value, caption: s.label }))} />` },
  { id: "statement", name: "Statement", component: "Statement", file: "ui/Statement.tsx", copies: 7, pages: 6,
    replaces: "ex-statement, ex-tie__t, ex-lead__t, fe-small__h, qs-ahead__h, fb-tr__pull, ca-real, the home's Voices line",
    props: [["text", "string", "the sentence"], ["accent", "string | string[]", "the Kepler word"], ["size", "lg | xl", "--type-h3-lg (default) or --type-h2"], ["as", "p | blockquote", "a quote takes cite"], ["cite", "string", "who said it"]],
    usage: `<Statement text="AI is the frontend. Blockchain is the backend. NEAR is the full stack." accent="full stack" />` },
  { id: "grid", name: "Ruled grid", component: "Row · Cell · Spacer", file: "ui/Grid.tsx", copies: 6, pages: 10,
    replaces: "hand-written l-row / l-cell / l-spacer in Economics, Solutions, Research, Analytics, CloseScene; Spacer (protocol/b/parts)",
    props: [["cols", "number | string", "equal columns or a template (\"7fr 5fr\")"], ["stack", "600 | 860 | 1100", "the width under which cells stack"], ["as", "ElementType", "section, div, ul …"],
      ["Cell span", "number", "columns it takes"], ["Cell pad", "default | none | lg", "art to the rules, or hero room"], ["Spacer size", "sm | md | lg", "an empty ruled row"]],
    usage: `<Row cols="7fr 5fr"><Cell>…</Cell><Cell>…</Cell></Row>
<Spacer />` },
  { id: "dark", name: "Dark band", component: "DarkBand", file: "ui/DarkBand.tsx", copies: 6, pages: 6,
    replaces: "data-nav-tone=\"dark\" + data-ui-tone=\"dark\" set by hand on ex-dark, bx-dark, cmx-legion, sx-sp, pb-band, ca-rails--dark",
    props: [["children", "ReactNode", "anything: components switch to their dark tone"], ["id / labelledBy", "string", "the section's anchor and its heading"]],
    usage: `<DarkBand labelledBy="legion-h"><SectionHead id="legion-h" title="Join the Legion" accent="Legion" /></DarkBand>` },
  { id: "steps", name: "Sticky art + steps", component: "Steps", file: "ui/Steps.tsx", copies: 5, pages: 5,
    replaces: "ex-steps (the Economics loop), Band's pb-step (re-inlined by CA and QS), ca-unl, hx-rail, the QS roadmap",
    props: [["steps", "{ kicker?, title, sub?, body?, link? }[]", "numbered 01, 02 … automatically"], ["art", "ReactNode", "sticky beside the list; above it on phones"], ["side", "left | right", "where the drawing sits"], ["as", "h3 | h4", "the titles' level"]],
    usage: `<Steps art={<LoopIso />} steps={[NIGHTSHADE, RESHARDING, PRIVATE_SHARD].map((s) => ({ title: s.h, sub: s.sub, body: s.body }))} />` },
  { id: "faq", name: "FAQ", component: "Faq", file: "ui/Faq.tsx", copies: 3, pages: 5,
    replaces: "qs-q (QS), cmx-qa (Community), lg-toc-m (legal)",
    props: [["items", "{ q, a }[]", "a may hold links and lists"], ["openFirst", "boolean", "the first answer starts open"], ["name", "string", "share it to open one at a time"]],
    usage: `<Faq items={FAQ} openFirst name="community-faq" />` },
  { id: "tabs", name: "Tabs and chips", component: "Tabs · Chip", file: "ui/Tabs.tsx", copies: 3, pages: 3,
    replaces: "be-tb and be-pill (Blog), lg-docs (legal), l-tab (home)",
    props: [["items", "{ id, label, count? }[]", "the choices"], ["variant", "title | pill", "--type-h3 with the green dot, or --type-button chips"], ["value / onChange", "string, (id) => void", "controlled; or defaultValue"], ["label", "string", "names the group for screen readers"]],
    usage: `<Tabs label="Post type" variant="title" items={[{ id: "all", label: "All" }, { id: "blog", label: "Blog" }]} value={type} onChange={setType} />` },
];

export const PRINCIPLES: [string, string][] = [
  ["Type from roles only", "Every size, face, weight, line height and tracking comes from a role class (.t-h2, .t-small …) generated from src/design-system/type.ts. No component sets a font size."],
  ["Global tokens only", "Colours and the nav height come from styles/tokens.css. Nothing reads a page's own variables, so a component looks the same on every page."],
  ["Content in, look fixed", "Props carry words, links and art; size and tone are a short list of named options (size=\"lg\", variant=\"pill\"), never a pixel or a colour."],
  ["The outline is not the look", "A heading's level (as=\"h3\") follows the page outline; its look stays its role. One H1 per page, in PageHero."],
  ["Server first", "Every component renders on the server; only Tabs runs in the browser, because it holds a choice. The FAQ opens with native <details>, no script."],
  ["Accessible by default", "Real buttons with aria-pressed, labelled groups, details/summary, focus rings on every control, motion that stops with prefers-reduced-motion."],
  ["No outer margins", "A component never pushes its neighbours: spacing is the parent's job (Row, Spacer, the section). It drops into any page."],
  ["One file each", "components/ui/<Name>.tsx with its notes at the top, the layout in ui/system.css, exported from components/ui."],
];
