// near.org/chain-abstraction: a port of near-homepage-directions.vercel.app/chain-abstraction onto our shell (the route wraps it in v3's BlogShell and
// closes with ./CaClose). It is built from the Protocol page's pieces (the hero, the plates and their build: ../protocol/final; the dark pinned chapter,
// the buttons and links, Go deeper's markup: ../protocol/b; the ruled grid: v3/proof-deeper), plus its own sections (.ca-*, ./chain-abstraction.css).
// From the top:
//   1 hero: the h1, the headline, the line and the button, in the Protocol hero's classes and roles (Dec 3 review, C1 · C2) | since Dec 13 the
//     "Cascade" handoff's drawing (D493, ./HeroCascade.tsx, ./cascade-scene.ts): a pinned stage where the glass column and six rings open on a timed
//     clock, then rise into a stack and converge into one emerald halo as the page scrolls (the Figma isometric it replaced, ./HeroIso.tsx, is kept);
//   2 why: three cards, the shared FeatureCard with a line icon each (./WhyIcons.tsx), as /community «Bring your ideas to life» (C3 · C4);
//   3 Unlocks (light gray): the heading | a photo; then the isometric scene of one account and its chains (./AccountHub.tsx, C5 · C6) held (sticky)
//     beside the three capabilities, morphing with the step nearest the view's 60 % line;
//   4 the chapter (dark, pinned): the primitive underneath, three steps on the lanes (lock and mint, five chains, nine chains: C9 · C10); no kickers (C8);
//   5 system: the four-layer plate | the heading and a legend whose lines light their layer; the closing line (t-h3 at the /economics flywheel-line measure, C12) | a photo;
//   6 the rails (dark): the heading, the four figures as /analytics' (the shared StatRow: each value, then its name under it, as ui/Stat; C13), the growth line
//     (neutral, its last point the figure from lib/figures.ts), the products
//     (a small label | the line at /economics' flywheel role: C14 · C15);
//   7 next: the isometric of one account from today to tomorrow (./NextIso.tsx, C16) | the copy; 8 builders: the copy | a photo; 9 Go deeper: the CMS's
//     newest posts (lib/blog/deeper.ts, read by the route), the reference's items filling any gap.
// Copy: ./content.ts. Drawings: ./drawings.ts. Motion: ./motion.ts (CaRoot runs it). A server component: only CaRoot runs in the browser.
import { Acc, Btn, Deeper, More, Spacer } from "../protocol/b/parts";
import { BUILD, CHAPTER, DEEPER, HERO, NEXT, railsFor, SYSTEM, UNLOCKS, WHY } from "./content";
import { STATIC_FIGURES, type Figures } from "@/lib/figures";
import type { DeeperEntry } from "@/lib/blog/deeper";
import { SYSTEM as SYSTEM_ART } from "./drawings";
import { Accent, CardRow, Cell, DarkBand, FeatureCard, Row, SectionHead, StatRow, Steps } from "@/components/ui";
import { HubArt } from "./AccountHub";
import { SystemIso } from "./SystemIso";
import { NextArt } from "./NextIso";
import { WhyIcon } from "./WhyIcons";
import { CaRoot } from "./CaRoot";
import { HeroCascade } from "./HeroCascade";
import { HeroCelestial } from "./HeroCelestial";
import { HeroLinear } from "./HeroLinear";
import "../v3/proof-deeper/proof-deeper.css";
import "../protocol/b/protocol-b.css";
import "../protocol/final/protocol-final.css";
import "./chain-abstraction.css";

type Drawing = { w: number; h: number; svg: string };

/** a plate, inlined (its box keeps the drawing's proportion before it paints) */
const Art = ({ id, d, className = "", state }: { id: string; d: Drawing; className?: string; state?: string }) => (
  <figure className={`pf-art ${className}`} data-art={id} data-state={state} style={{ aspectRatio: `${d.w} / ${d.h}` }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: d.svg }} />
);

/** a 16:9 photo cell (the ruled grid's photo plate) */
const Photo = ({ p }: { p: { src: string; alt: string } }) => (
  // eslint-disable-next-line @next/next/no-img-element -- the grid's photo plate (l-ph), lazy and decoded off the main thread, as the homepage's
  <div className="l-ph ca-ph ca-ph--169" data-ph=""><img className="l-img" src={p.src} alt={p.alt} loading="lazy" decoding="async" width={1600} height={900} /></div>
);

/** `deeper`: News from NEAR's posts, the first two as covers and the rest as the list (the route reads them: lib/blog/deeper.ts); none: no section */
/** `figures`: the live figures for the rails (the route reads them: lib/dune/figures.ts); none: lib/figures.ts's snapshot */
/** `hero`: the hero's drawing, "linear" (/chain-abstraction since Dec 15, 2026, D506), "celestial" (the page Dec 14–15, now /chain-abstraction-b,
    D503) or "cascade" (/chain-abstraction-a, D493); the copy is the same */
/** version D's legend, top down as its drawing (D509, D510): your account, Intents, Omnibridge, Chain Signatures; the account's line is
    SYSTEM.accountFirst, which reads on its own as a first line */
const SYS_D_LEGEND = [SYSTEM.accountFirst, SYSTEM.legend[1], SYSTEM.legend[2], SYSTEM.legend[0]];
const HEROES = { celestial: HeroCelestial, cascade: HeroCascade, linear: HeroLinear };
/** `system`: section 5's form, "plates" (the reference's four-layer plate | the copy, then the closing line | a photo) or "iso" (version D,
    version D, Dec 15, 2026, the page since that day (D512): one isometric drawing whose layers draw what the legend says | the copy with the closing line; no photo) */
export function ChainAbstraction({ deeper = [], figures = STATIC_FIGURES, hero = "linear", system = "iso" }: { deeper?: readonly DeeperEntry[]; figures?: Figures; hero?: keyof typeof HEROES; system?: "plates" | "iso" /* "iso", version D's isometric System (D508-D510), is the page since Dec 15, 2026 (D512); "plates" is the section before it */ }) {
  const RAILS = railsFor(figures);
  const Hero = HEROES[hero];   // one copy, three drawings
  return (
    <CaRoot>
      {/* ───────────── 1 · hero (the drawing: the "Linear", D506: ./HeroLinear.tsx, ./linear-scene.ts; the "Celestial" handoff, D503:
          ./HeroCelestial.tsx, ./celestial-scene.ts, at /chain-abstraction-b; or the "Cascade" one, D493: ./HeroCascade.tsx, ./cascade-scene.ts,
          at /chain-abstraction-a) */}
      <Hero>
        <div className="pf-hero__text">
          <h1 id="ca-h1" className="pf-h1 ca-h1" data-h1="">{HERO.name}</h1>
          <h2 className="pf-sub ca-hero__h" data-in=""><Acc h={HERO.h} a={HERO.accent} /></h2>
          <div className="pf-hero__end">
            <p className="pf-hero__lede" data-in="">{HERO.body}</p>
            <p data-in=""><Btn l={HERO.cta} /></p>
          </div>
        </div>
      </Hero>

      {/* ───────────── 2 · why */}
      <section className="l-sec ca-why" aria-label={WHY.label}>
        <Spacer />
        <CardRow label={WHY.label} className="ca-why__row">
          {WHY.items.map((it) => <FeatureCard key={it.k} size="lg" as="h2" icon={<WhyIcon k={it.k} />} title={it.h} body={it.b} />)}
        </CardRow>
      </section>

      {/* ───────────── 3 · Unlocks (components/ui, as Economics' loop): the plate pinned beside the three steps (Steps), the heading held at the top
          of the steps' column until they end (Steps' head); the active step sets the plate's state (./motion.ts, from Steps' data-active), and on
          phones each step shows its own state of it */}
      <section id="unlocks" className="l-sec ca-unl" aria-labelledby="ca-unl-t">
        <Spacer after />
        <div className="ca-gray" data-unl="">
          <Steps
            head={<h2 id="ca-unl-t" className="ui-head__h t-h2"><Accent text={UNLOCKS.h} accent={UNLOCKS.accent} /></h2>}
            art={<figure className="ca-hub-fig" data-hub="1" aria-hidden="true"><HubArt stage={0} /></figure>}
            steps={UNLOCKS.steps.map((s, i) => ({
              title: s.h, body: s.body, link: <More l={s.link} />,
              art: <figure className="ca-hub-fig" data-hub-m={i} aria-hidden="true"><HubArt stage={i} /></figure>,
            }))}
          />
        </div>
      </section>

      {/* ───────────── 4 · the chapter (the Protocol page's dark band and pinned stage, with its own scenes: ./scenes.ts) */}
      <DarkBand id="signatures" className="l-sec pb-band ca-chap" labelledBy="ca-ch-t">
        <div className="pb-band__intro">
          <h2 id="ca-ch-t" className="l-h2 pb-h2" data-split=""><Acc h={CHAPTER.h} a={CHAPTER.accent} /></h2>
          <p className="l-lede" data-up="">{CHAPTER.lede}</p>
        </div>
        <div className="pb-stage" data-stage="">
          <ol className="pb-idx" aria-label="The steps of this section">
            {CHAPTER.steps.map((s, i) => (
              <li key={s.idx} className="pb-idx__i" data-of={i}>
                <i className="pb-idx__dot" aria-hidden="true" />
                <p><a className="pb-idx__go ca-idx__go" href={`#ca-step-${i + 1}`} data-go={i}><b>{s.idx}</b></a></p>
              </li>
            ))}
          </ol>
          <div className="pb-stage__main">
            <div className="pb-steps">
              {CHAPTER.steps.map((s, i) => (
                <article key={s.idx} id={`ca-step-${i + 1}`} className="pb-step ca-step" data-step={i} aria-labelledby={`ca-st-${i + 1}`}>
                  <h3 id={`ca-st-${i + 1}`} className="pb-step__h ca-step__h">{s.h}</h3>
                  <p className="pb-step__sub ca-step__sub">{s.sub}</p>
                  {s.link && <p className="pb-step__a"><More l={s.link} /></p>}
                  {/* phones and reduced motion: each step keeps its own scene */}
                  <figure className="pb-step__art">
                    <canvas className="pb-cv pb-cv--step" data-scene="step" data-step={i} aria-hidden="true" />
                    <figcaption className="sr-only">{s.scene}</figcaption>
                  </figure>
                </article>
              ))}
            </div>
            <figure className="pb-stage__art" aria-hidden="true"><canvas className="pb-cv pb-cv--chapter" data-scene="chapter" /></figure>
          </div>
          <div className="pb-stage__bar" aria-hidden="true"><i data-bar="" /></div>
        </div>
      </DarkBand>

      {/* ───────────── 5 · system: a legend line (hover or focus) lights its layer of the plate, and a layer its line */}
      {system === "iso" ? (
      <section id="system" className="l-sec ca-sys ca-sys--d" aria-labelledby="ca-sys-t">
        <Spacer />
        <div className="l-row ca-sys__row" data-row="" data-parts="">
          <div className="l-cell ca-sys__art"><figure className="ca-art--sysd" data-art="system"><SystemIso /></figure></div>
          <div className="l-cell ca-sys__text">
            <h2 id="ca-sys-t" className="l-h2 pf-h2" data-split=""><Acc h={SYSTEM.h} a={SYSTEM.accent} /></h2>
            {/* the legend in the drawing's order, top down (D510): your account, Intents, Omnibridge, Chain Signatures */}
            <ul className="ca-leg" data-rv="">
              {SYS_D_LEGEND.map((l, i) => <li key={i} className="ca-leg__i" data-part-link={i + 1} tabIndex={0}>{l}</li>)}
            </ul>
            <p className="pf-body ca-sys__rest" data-rv="">{SYSTEM.rest}</p>
            <p className="ca-lead ca-sys__close" data-rv="">{SYSTEM.real}</p>
          </div>
        </div>
      </section>
      ) : (
      <section id="system" className="l-sec ca-sys" aria-labelledby="ca-sys-t">
        <Spacer />
        <div className="l-row ca-sys__row" data-row="" data-parts="">
          <div className="l-cell ca-sys__art"><Art id="system" d={SYSTEM_ART} className="ca-art--sys" /></div>
          <div className="l-cell ca-sys__text">
            <h2 id="ca-sys-t" className="l-h2 pf-h2" data-split=""><Acc h={SYSTEM.h} a={SYSTEM.accent} /></h2>
            <ul className="ca-leg" data-rv="">
              {SYSTEM.legend.map((l, i) => <li key={i} className="ca-leg__i" data-part-link={i + 1} tabIndex={0}>{l}</li>)}
            </ul>
            <p className="pf-body ca-sys__rest" data-rv="">{SYSTEM.rest}</p>
          </div>
        </div>
        <div className="l-row ca-sys__row2" data-row="">
          <div className="l-cell ca-sys__real"><p className="t-h3 ca-real" data-rv="">{SYSTEM.real}</p></div>
          <div className="l-cell ca-sys__ph"><Photo p={SYSTEM.photo} /></div>
        </div>
      </section>
      )}

      {/* ───────────── 6 · the rails, on the system's DarkBand (off the grid: no rules, no +, a hairline over each figure, the text at the grid's
          line): the head (SectionHead), the figures (StatRow), the trajectory, the products (a small label | the line) */}
      <Spacer after />
      <DarkBand id="proof" className="l-sec ca-rails ca-rails--dark ca-dark" labelledBy="ca-rails-t">
        <SectionHead id="ca-rails-t" title={RAILS.h} accent={RAILS.accent} />
        {/* the figures as /analytics' (the shared StatRow: the same boxes, roles and order, the figure then its name; C13, E2E fix pass) */}
        <div className="ca-rails__stats"><StatRow items={RAILS.figs.map((f) => ({ value: f.n + f.u, caption: f.c }))} /></div>
        <Row className="ca-rails__traj" reveal>
          <Cell>
            <i className="ca-traj" aria-hidden="true">
              {RAILS.traj.map((x, i) => <b key={x} className={i === RAILS.traj.length - 1 ? "is-now" : undefined} style={{ ["--x" as string]: `${x}%`, ["--i" as string]: i }} />)}
            </i>
            <p className="ca-traj__t">{RAILS.trajText}</p>
          </Cell>
        </Row>
        {/* the products: a small label | the line at the role of /economics' «That's the flywheel» (Dec 3 review, C14 · C15) */}
        <Row cols="5fr 7fr" className="ca-rails__eco">
          <Cell className="ca-eco__l"><p className="t-small ca-eco__lead">{RAILS.ecoLead}</p></Cell>
          <Cell className="ca-eco__r"><p className="t-h3 ca-eco__names">{RAILS.ecoNames}</p></Cell>
        </Row>
      </DarkBand>

      {/* ───────────── 7 · next: one account, today to tomorrow (./NextIso.tsx) */}
      <section id="next" className="l-sec ca-next" aria-labelledby="ca-next-t">
        <Spacer />
        <div className="l-row ca-next__row" data-row="">
          <div className="l-cell ca-next__art">
            <figure className="ca-next__fig" data-rv="" data-next="">
              <NextArt />
              <figcaption className="sr-only">{NEXT.scene}</figcaption>
            </figure>
          </div>
          <div className="l-cell ca-next__a">
            <h2 id="ca-next-t" className="l-h2 pf-h2" data-split=""><Acc h={NEXT.h} a={NEXT.accent} /></h2>
            <p className="ca-lead ca-next__lede" data-rv="">{NEXT.lede}</p>
            {NEXT.body.map((p, i) => <p key={i} className="pf-body ca-next__p" data-rv="">{p}</p>)}
          </div>
        </div>
      </section>

      {/* ───────────── 8 · builders */}
      <section id="build" className="l-sec ca-build" aria-labelledby="ca-build-t">
        <Spacer />
        <div className="l-row ca-build__row" data-row="">
          <div className="l-cell ca-build__text">
            <h2 id="ca-build-t" className="l-h2 pf-h2" data-split=""><Acc h={BUILD.h} a={BUILD.accent} /></h2>
            <p className="ca-lead ca-build__lede" data-rv="">{BUILD.lede}</p>
            <p className="pf-body" data-rv="">{BUILD.body}</p>
          </div>
          <div className="l-cell ca-build__ph"><Photo p={BUILD.photo} /></div>
        </div>
      </section>

      {/* ───────────── 9 · News from NEAR: the Protocol page's Deeper (shared/news on MediaList), the CMS's newest posts */}
      <Deeper items={deeper} head={DEEPER} id="ca-gd-t" />
    </CaRoot>
  );
}
