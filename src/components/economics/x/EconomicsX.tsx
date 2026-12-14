"use client";
// near.org/economics, version X · "MVP": A (Ruled grid) made calm, after the Nov 19 2026 review. Mostly copy; two isometric drawings (the hero's plinth, from
// Figma; the loop, a placeholder); the dot icons only where they name something (the two products, the three jobs). No eyebrows, no step or index numbers, no rules
// near the header: the hero sits on bare paper, the homepage's ruled grid (proof-deeper.css, at its own weight) starts with the second section. From the top:
//   1 hero: the H1, the subhead, the two actions | the fan (HeroFan.tsx, D494: a green wave lifts 28 steps; on scroll it turns to ink, tilts overhead and
//     opens into four groups of seven over the four facts), off the grid;
//   2 mature: SectionHead, then the four structural facts as a StatRow (each Stat: figure, what it measures, the fact, its link);
//   3 the loop: SectionHead; the loop (LoopIso.tsx: four stations on a slab, the path round them) sticking beside the four steps (Steps), the
//     flywheel line (Statement), a Spacer;
//   4 sources, on a DarkBand (off the grid: no rules, no +, a hairline over each product): SectionHead; the two products (CardRow, FeatureCard:
//     dot icon, name, claim, body, link); the line that ties them to the loop;
//   5 the centre: a Spacer, SectionHead, the lead (Statement), the three jobs (CardRow, FeatureCard), the body | the forward line (Row · Cell);
//   (sections 2–5 on the shared components, Dec 8: components/ui; the hero is still the page's own until PageHero)
//   6 the close: the homepage's scene (shared/CloseScene), after this component in the route (app/(site)/economics-x/page.tsx), off the grid.
// Copy and links: ../content.ts (the doc, verbatim). Motion: ./motion.ts.
import { useRef } from "react";
import { useScrollMotion } from "@/lib/motion/scroll";
import { CardRow, Cell, DarkBand, FeatureCard, Row, SectionHead, Spacer, StatRow, Statement, Steps, TextLink } from "@/components/ui";
import { CENTER, HERO, LOOP, MATURE, SOURCES } from "../content";
import { mount } from "./motion";
import { HeroFan } from "./HeroFan";
import { LoopIso } from "./LoopIso";
import "../../v3/proof-deeper/proof-deeper.css";
import "./economics-x.css";

const isExt = (h: string) => /^https?:/.test(h);
const host = (u: string) => (isExt(u) ? new URL(u).hostname.replace(/^www\./, "") : "near.org");

const ExtSr = ({ h }: { h: string }) => (isExt(h) ? <span className="sr-only"> (opens another site)</span> : null);

/** the site's dot icons (v3/header/icons.ts, mounted by the grid's motion): the products by their own icons, the jobs by theirs */
const SOURCE_ICON: Record<string, string> = { intents: "near-intents", ai: "near-ai" };
const JOB_ICON: Record<string, string> = { settlement: "chain-abstraction", unit: "economics", coordination: "governance" };

export function EconomicsX() {
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mount);

  return (
    <div ref={ref} className="l-page ec-x">
      {/* ───────────── 1 · hero (since Dec 13 the approved "Graphic Handover" fan, D494: ./HeroFan.tsx, ./fan-scene.ts; the Figma plinth,
          ./HeroIso.tsx, is kept but unused): the type | the fan, pinned while it turns to ink, tilts overhead and opens over the four facts below */}
      <HeroFan id="ex-h1" title={HERO.h1} accent={HERO.accent} lede={HERO.sub} next={MATURE.id}
        primary={{ label: HERO.primary.label, href: HERO.primary.href, external: isExt(HERO.primary.href) }}
        secondary={{ label: HERO.secondary.label, href: HERO.secondary.href }} />

      {/* ───────────── 2 · mature (components/ui): the head (SectionHead), the four facts as figures explained (StatRow, Stat with title and body) */}
      <section className="l-sec ex-sec ex-mature" id={MATURE.id} aria-labelledby="ex-mt-t">
        <SectionHead id="ex-mt-t" title={MATURE.h} accent="foundation" lede={MATURE.intro} />
        <StatRow items={MATURE.facts.map((f) => ({
          value: f.figure, caption: f.figureLabel, title: f.title, body: f.body,
          note: "href" in f && f.href ? <TextLink href={f.href} external={isExt(f.href)} icon="ext">{host(f.href)}<ExtSr h={f.href} /></TextLink> : undefined,
        }))} />
      </section>

      {/* ───────────── 3 · the loop (components/ui): the head, the drawing sticking beside the four steps (Steps; the motion still drives the drawing
          from the scroll: data-loop / data-step on the wrapper, ./motion.ts), the flywheel line (Statement), room before the band (Spacer) */}
      <section className="l-sec ex-sec ex-loop" id={LOOP.id} aria-labelledby="ex-lp-t">
        <Spacer size="lg" />
        <SectionHead id="ex-lp-t" title={LOOP.h} accent="loop" lede={LOOP.intro} />
        {/* [[TBD: graphic by Ali]] the loop: four stations on a slab, the path round them (a placeholder in the site's isometric hand) */}
        <div data-loop="" data-step="1">
          <Steps art={<LoopIso />} steps={LOOP.steps.map((st) => ({ title: st.title, body: st.body }))} />
        </div>
        <Row className="ex-close"><Cell><Statement text={LOOP.close} /></Cell></Row>
        <Spacer />
      </section>

      {/* ───────────── 4 · sources (components/ui): a DarkBand; the head, the two products (CardRow, FeatureCard: icon, name, claim, body, link),
          the quiet line that ties them to the loop */}
      <DarkBand id={SOURCES.id} labelledBy="ex-sr-t" className="ex-src">
        <SectionHead id="ex-sr-t" title={SOURCES.h} accent="revenue" />
        <CardRow label="Where the revenue comes from">
          {SOURCES.items.map((it) => (
            <FeatureCard key={it.k} size="lg" icon={<i data-icon={SOURCE_ICON[it.k]} />} kicker={it.name} title={it.title} body={it.body}
              link={{ label: it.link.label, href: it.link.href, external: isExt(it.link.href) }} />
          ))}
        </CardRow>
        <div className="ex-tie"><p className="t-body ex-tie__t">{SOURCES.tie}</p></div>
      </DarkBand>

      {/* ───────────── 5 · the centre (components/ui): room after the band (Spacer), the head, the lead (Statement), the three jobs (CardRow,
          FeatureCard), the body | the forward line closing the grid (Row · Cell) */}
      <section className="l-sec ex-sec ex-center" id={CENTER.id} aria-labelledby="ex-ct-t">
        <Spacer />
        <SectionHead id="ex-ct-t" title={CENTER.h} accent="together" lede={CENTER.intro} />
        <Row className="ex-close"><Cell><Statement text={CENTER.lead} /></Cell></Row>
        <CardRow label={CENTER.lead}>
          {CENTER.jobs.map((j) => <FeatureCard key={j.k} size="lg" icon={<i data-icon={JOB_ICON[j.k]} />} title={j.title} body={j.body} meta={j.more} />)}
        </CardRow>
        <Row cols="7fr 5fr" className="ex-ctr">
          <Cell><p className="t-lede ex-ctr__b">{CENTER.body}</p></Cell>
          <Cell className="ex-ctr__f"><p className="t-lede ex-ctr__fw">{CENTER.forward}</p></Cell>
        </Row>
      </section>
    </div>
  );
}
