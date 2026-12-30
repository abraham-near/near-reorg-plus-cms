"use client";
// near.org/history, version X · "MVP" (design review, Nov 19 2026): built from A (the homepage's ruled grid) and made to sit beside the homepage: mostly
// copy, the grid where it earns its place, no eyebrows or decorative numbers. From the top:
//   1 the hero, on bare paper like the homepage's (no grid, no crosshair near the header): the H1 with its Kepler word, the subhead, the two actions |
//     beside them (under them on phones), the art, decorative: a tree's cross section in a green glass rim that grows from a young section to the full
//     one, inside a drawn iso frame (PorcelainRings.tsx, with animated SVG guides);
//   2 Origin, on the grid: SectionHead (the heading | the two paragraphs);
//   3 the milestones: SectionHead, then the system's Timeline (2017 → 2026): it pins while the years travel sideways, one at the centre at a time
//     (its marker green, the others faint); on phones or with reduced motion the line scrolls sideways by hand;
//   4 Today: SectionHead (the heading | the statement and the link); the grid runs on into the close;
//   (Origin to the milestones through a spacer row: no bare paper while there is a grid; the timeline and Today meet on one rule)
// AHEAD is not rendered (its lines are on the homepage already). The close is the homepage's scene (shared/CloseScene.tsx), set after this in the route.
// Copy and links: ../content.ts (verbatim).
import { useRef } from "react";
import { useScrollMotion } from "@/lib/motion/scroll";
import { PageHero, SectionHead, Spacer, TextLink, Timeline } from "@/components/ui";
import { HERO, MILESTONES, ORIGIN, TODAY } from "../content";
import { PorcelainRings } from "./PorcelainRings";
import { mount } from "./motion";
import "../../v3/proof-deeper/proof-deeper.css";
import "./history-x.css";

const isExt = (h: string) => /^https?:/.test(h);

export function HistoryX() {
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mount);

  return (
    <div ref={ref} className="l-page hs-x">
      {/* ───────────── 1 · hero (PageHero): the type | the drawing (decorative), no grid */}
      <PageHero id="hx-h1" title={HERO.h1} accent={HERO.accent} lede={HERO.sub}
        primary={{ label: HERO.primary.label, href: HERO.primary.href, external: isExt(HERO.primary.href) }}
        secondary={{ label: HERO.secondary.label, href: HERO.secondary.href, external: isExt(HERO.secondary.href) }}
        art={<div className="hx-hero__art hx-hero__art--rings"><PorcelainRings /></div>} />

      {/* ───────────── 2 · Origin, on the grid (components/ui SectionHead, split): the heading | the two paragraphs */}
      <section className="l-sec hx-origin" id="origin" aria-labelledby="hx-or-t">
        <SectionHead id="hx-or-t" title={ORIGIN.h} accent="AI company" lede={ORIGIN.body[0]}>
          {ORIGIN.body.slice(1).map((p) => <p key={p.slice(0, 24)} className="t-lede hx-origin__p">{p}</p>)}
        </SectionHead>
      </section>

      {/* ───────────── 3 · the milestones (components/ui): the head, then the Timeline (2017 → now): it pins while the years travel sideways,
          one at the centre at a time; on phones or with reduced motion it scrolls sideways by hand */}
      <section className="l-sec hx-ms" id="milestones" aria-labelledby="hx-ms-t">
        <Spacer size="lg" />
        <SectionHead id="hx-ms-t" title="From 2017 to now" />
        {/* per: eight moments at the default 0.6 held the screen for 4.2 screens; at 0.4, 2.8 */}
        <Timeline labelledBy="hx-ms-t" per={0.4} items={MILESTONES.map((m) => ({ when: m.year, datetime: m.year, title: m.title, body: m.body }))} />
      </section>

      {/* ───────────── 4 · Today (components/ui SectionHead, split), straight after the timeline: the heading | the statement and the link; the grid
          runs on into the close */}
      <section className="l-sec hx-today" id="today" aria-labelledby="hx-td-t">
        <SectionHead id="hx-td-t" title={TODAY.h} accent="blockchain" lede={TODAY.body}
          actions={<TextLink href={TODAY.link.href}>{TODAY.link.label}</TextLink>} />
      </section>
    </div>
  );
}
