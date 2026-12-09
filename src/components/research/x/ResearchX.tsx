"use client";
// near.org/research, version X · "MVP": Research A (the library catalogue on the ruled grid) made calm, after the Nov 19, 2026 review, and since
// Dec 9, 2026 drawn with the shared components (components/ui). From the top:
//   1 hero (PageHero): the H1 and the subhead, read the White Paper (the pill) | the one header graphic,
//     B's stack of papers ([[TBD: graphic by Ali]], ./Stack.tsx);
//   2 the catalogue (ListRows, ListRow): one ruled row per paper (only four, so no filter, no heading): the title under its topic's icon |
//     the summary, its real metadata (topic, year and note, source and host) and "Read the paper";
//   3 keep reading, on the catalogue's grid: room (Spacer), the heading (SectionHead), MORE's three links in one ruled row (CardRow, LinkCard);
//     the grid runs on into the close (CloseScene ruled);
//   4 the close: the homepage's scene (shared/CloseScene), set after this component in the route (app/(site)/research/page.tsx).
// Copy and links: ../content.ts (verbatim). Local labels only: "Papers" (the list's label).
import { useRef } from "react";
import { useScrollMotion } from "@/lib/motion/scroll";
import { CardRow, LinkCard, ListRow, ListRows, PageHero, SectionHead, Spacer } from "@/components/ui";
import { HERO, MORE, PAPERS, TOPICS, type Paper, type Topic } from "../content";
import { mount } from "./motion";
import { PaperStack } from "./Stack";
import "../../v3/proof-deeper/proof-deeper.css";
import "./research-x.css";

const isExt = (h: string) => /^https?:/.test(h);
const host = (u: string) => (isExt(u) ? new URL(u).hostname.replace(/^www\./, "") : "near.org");

const TOPIC_LABEL = Object.fromEntries(TOPICS.map((t) => [t.k, t.label])) as Record<Topic, string>;
const TOPIC_ICON: Record<Topic, string> = { protocol: "near-protocol", ai: "near-ai" };
const MORE_ICON: Record<string, string> = { "/blog": "blog", "/history": "history" };
const WHITE = PAPERS[0];

/** one paper: a ruled row (ListRow): its topic's icon and the title | the summary, the metadata, the link */
function PaperRow({ p }: { p: Paper }) {
  const meta = [TOPIC_LABEL[p.topic], p.year, p.note, `${p.source} · ${host(p.href)}`].filter(Boolean).join(" · ");
  return (
    <ListRow icon={<i data-icon={TOPIC_ICON[p.topic]} />} title={p.title} body={p.body} meta={meta}
      link={{ label: "Read the paper", sr: `: ${p.title}`, href: p.href, external: isExt(p.href) }} />
  );
}

export function ResearchX() {
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mount);

  return (
    <div ref={ref} className="l-page rs-x">
      {/* ───────────── 1 · hero (PageHero): copy | the one header graphic. [[TBD: graphic by Ali]] placeholder: Research B's stack of papers */}
      <PageHero id="rx-h1" title={HERO.h1} accent={HERO.accent} lede={HERO.sub}
        primary={{ label: `Read the ${WHITE.short}`, href: WHITE.href, external: isExt(WHITE.href) }}
        art={<PaperStack />} />

      {/* ───────────── 2 · the catalogue: a ruled row per paper (ListRows, ListRow) */}
      <section id="rx-papers" className="l-sec rx-cat" aria-label="Papers">
        <ListRows label="Papers">
          {PAPERS.map((p) => <PaperRow key={p.k} p={p} />)}
        </ListRows>
      </section>

      {/* ───────────── 3 · keep reading, on the catalogue's grid: room (Spacer), the heading (SectionHead), one ruled row with the three links */}
      <section className="l-sec rx-more" aria-labelledby="rx-mo-t">
        <Spacer />
        <SectionHead id="rx-mo-t" title={MORE.h} accent="reading" />
        <CardRow label={MORE.h}>
          {MORE.links.map((l) => (
            <LinkCard key={l.href} icon={<i data-icon={MORE_ICON[l.href] ?? "docs"} />} title={l.label} body={l.desc} cta={l.cta} href={l.href} external={isExt(l.href)} />
          ))}
        </CardRow>
      </section>
    </div>
  );
}
