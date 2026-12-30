"use client";
// near.org/foundation (/near-foundation). Since Dec 12 (D485) the page follows the Atlas flow (Lawrence's "NEAR Foundation - Atlas White 4K"),
// on the site's type, grid and visuals; only the hero is new. From the top:
//   1 the Atlas hero (../atlas/AtlasHero.tsx): the porcelain Matterhorn → one contour map → six peaks and their network, over three chapters
//     (the Foundation; "Our goal is to make ourselves smaller"; "A network that can stand on its own");
//   2 the statement: "We support the network. We cannot control it." (Statement xl);
//   3 how we support the ecosystem: SectionHead split and three FeatureCards (fund builders, coordinate shared work, hand over responsibility);
//   4 transparency: the glass Stiftung | the head;
//   5 how we're governed: the Council and the executive team (DarkBand);
//   6 the ecosystem: the six live projects as districts (EcoIso B, D484; the Atlas page's own ecosystem drawing is not used, Lawrence Dec 12);
//     then the terrain's credits, in a row of their own;
//   7 NEAR belongs to you.
// Copy: the Atlas page, Dec 12 (section heads without the closing period, as on every other page).
import { useRef, type ReactNode } from "react";
import { useScrollMotion } from "@/lib/motion/scroll";
import { Button, CardRow, Cell, DarkBand, FeatureCard, PageHero, Row, SectionHead, Spacer, Statement, TextLink } from "@/components/ui";
import { LOCKUP_LETTERS, LOCKUP_WORD_VIEWBOX } from "../../v3/proof-deeper/lockup";
import { TrArt } from "../tr/TrArt";
import { CAREERS, COMMUNITY, ECOSYSTEM } from "./parts";
import { AtlasCredits, AtlasHero } from "../atlas/AtlasHero";
import { EcoIso } from "./EcoIso";
import { ECO_B } from "./eco-brands";
import { mountAll } from "./motion";
import "../../v3/proof-deeper/proof-deeper.css";
import "../b/foundation-b.css";
import "./foundation-e.css";
import "../../shared/close-mail.css";

// how the Foundation supports the ecosystem (the Atlas page's three cards), each with an icon from the site's hairline sets
const SUPPORT = [
  { icon: "/nav/icons/economics.svg", t: "Fund builders", b: "We fund people and projects that help NEAR grow. Builders own their work, and the Foundation doesn’t compete with them." },
  { icon: "/foundation/icon-decentral.svg", t: "Coordinate shared work", b: "We help with education, communication, coordination and governance tools until independent teams can take the lead." },
  { icon: "/foundation/icon-growth.svg", t: "Hand over responsibility", b: "We move resources and responsibilities to community teams and decentralized infrastructure so the ecosystem can operate without us." },
];

// trArt: another drawing for the transparency section; the page's own is TrArt B, "Every layer in view" (Lawrence 2026-12-12, D489); heroArt: a mock's drawing in the earlier PageHero instead of the Atlas hero (/foundation-art/page, r08); ecoArt: another drawing for the ecosystem
// (the option board /foundation-art/ecosystem shows A there). The live page passes neither.
export function FoundationE({ heroArt, ecoArt, trArt }: { heroArt?: ReactNode; ecoArt?: ReactNode; trArt?: ReactNode } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mountAll);
  return (
    <div ref={ref} className="l-page fb-page fe-page">
      {/* 1 · the Atlas hero (a mock's PageHero instead when it passes its own art) */}
      {heroArt ? (
        <PageHero id="fb-h1" title="Enabling community-driven innovation to benefit people around the world" accent="around the world" square
          lede="NEAR Foundation is a Swiss nonprofit supporting the open infrastructure for the agent economy, where you own your assets, your intelligence, and your world. Our mandate is to place that infrastructure in the hands of the community it serves."
          art={heroArt} />
      ) : <AtlasHero />}

      {/* 2 · the statement (components/ui Statement xl), on its own ruled row */}
      <section className="l-sec fe-st" id="fb-statement" aria-label="Our role">
        <Spacer size="lg" />
        <Row reveal><Cell className="fe-st__cell"><Statement size="xl" text="We support the network. We cannot control it." accent="control it." /></Cell></Row>
      </section>

      {/* 3 · how we support the ecosystem: SectionHead split, then the shared FeatureCard row (components/ui) */}
      <section className="l-sec ff-pillars" id="fb-support" aria-labelledby="fb-support-t">
        <Spacer size="lg" />
        <SectionHead id="fb-support-t" title="How we support the ecosystem" accent="ecosystem"
          lede="The Foundation is one of NEAR’s larger contributors. We keep our operations lean and support the network indirectly, mainly through funding from our treasury." />
        <CardRow label="How we support the ecosystem" className="ff-pillars__row">
          {SUPPORT.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element -- the card's 32 px glyph
            <FeatureCard key={p.t} size="lg" icon={<img src={p.icon} alt="" width={32} height={32} />} title={p.t} body={p.b} />
          ))}
        </CardRow>
      </section>

      {/* 4 · transparency: the glass Stiftung | the head (components/ui: Row · Cell, SectionHead bare), on the page's paper. The conclusion (Dec 7) is
          the system's h3 in ink, set apart by its size and the room above it, not by a rule */}
      <section className="l-sec fe-tr" id="fb-transparency" aria-labelledby="fb-tr-t">
        <Spacer size="lg" />
        <Row cols="7fr 5fr" className="fe-tr__row" reveal>
          <Cell pad="none" className="fe-tr__art">{trArt ?? <TrArt o="b" />}</Cell>
          <Cell pad="none" className="fe-tr__txt">
            <SectionHead layout="bare" id="fb-tr-t" title="Transparency is built into our structure" accent="structure"
              lede="The NEAR Foundation is a Swiss Stiftung. Swiss law binds us to our purpose. We can only use the Foundation’s assets to fulfill that purpose." />
            <p className="t-h3 fe-tr__close">Strict regulatory oversight makes transparency a condition of how we operate.</p>
          </Cell>
        </Row>
      </section>

      {/* 5 · how we're governed (components/ui: DarkBand, SectionHead aside with its icon): the heading | the Council and the executive team */}
      <DarkBand id="fb-council" labelledBy="fb-council-t" className="fe-cn">
        <SectionHead layout="aside" id="fb-council-t" title="How we’re governed" accent="governed" icon={<i data-icon="governance" />}>
          {/* who reports to whom: no system component (a two-item chain, this page only) */}
          <ol className="f-chain f-chain--long" aria-label="Who reports to whom">
            <li><span className="f-chain__n">Foundation Council</span><span className="f-chain__r">The Council oversees the Foundation, makes its most significant decisions and delegates daily management to a separate executive team.</span></li>
            <li><span className="f-chain__n">Executive team</span><span className="f-chain__r">The team runs daily operations and reports to the Council. The Council retains ultimate oversight.</span></li>
          </ol>
        </SectionHead>
      </DarkBand>

      {/* 6 · the ecosystem (components/ui: SectionHead split, Row · Cell): the dApps grid as near.foundation shows it */}
      <section className="l-sec fb-eco" id="fb-ecosystem" aria-labelledby="fb-eco-t">
        <Spacer size="lg" />
        <SectionHead id="fb-eco-t" title="Built by an ecosystem, not a company" accent="ecosystem"
          lede="Hundreds of applications, wallets and protocols run on NEAR. Builders own what they make. People around the world can own their assets and control the AI that works for them.">
          <TextLink href={ECOSYSTEM}>Explore the ecosystem</TextLink>
        </SectionHead>
        <Row reveal>
          {/* live NEAR projects as districts, their official marks in one colour, colour and name on hover (EcoIso B; Lawrence 2026-12-12, D484).
              It replaces near.foundation's dapps-icons.svg grid, which the content doc had asked to keep: Lawrence's call */}
          <Cell className="fb-eco__cell">{ecoArt ?? <EcoIso layout="b" brands={ECO_B} label="Projects built on NEAR: Sweat Economy, Aurora, HOT, Meta Pool, LiNEAR and Rhea Finance" />}</Cell>
        </Row>
      </section>

      {/* the Atlas terrain's attribution, as the handoff asks. Before the close, not after it: on desktop the footer rises 100 vh over whatever ends the
          page (footer.css, html[data-close-cover]) and hid it */}
      {!heroArt && <section className="l-sec fe-credits" aria-label="Credits"><Row><Cell><AtlasCredits /></Cell></Row></section>}

      {/* 7 · NEAR belongs to you: the close scene of the homepage (its stack of mail, shared/close-mail.css), with the doc's subhead and two buttons */}
      <section className="l-sec l-close" id="close" aria-labelledby="l-close-t">
        <div className="l-row l-spacer" data-row="" aria-hidden="true"><div className="l-cell" /></div>
        <div className="l-bleed-wrap">
          <div className="l-bleed l-close__bleed cs-mail" data-bleed="" data-close="">
            <div className="l-close__stage">
              <div className="l-ph l-bleed__ph l-close__ph" data-ph=""><div className="l-plate"><img className="l-img" src="/images/home/bw/close-mail-light.webp" alt="" loading="lazy" decoding="async" /></div></div>
              <div className="l-bleed__in l-close__in">
                <h2 id="l-close-t" className="l-display l-close__h">
                  <span className="l-close__logo">
                    <span className="sr-only">NEAR</span>
                    <svg className="l-close__svg" viewBox={LOCKUP_WORD_VIEWBOX} aria-hidden="true" focusable="false">
                      <defs><clipPath id="fe-close-clip"><rect x="520" y="100" width="1100" height="312" /></clipPath></defs>
                      <g clipPath="url(#fe-close-clip)">{LOCKUP_LETTERS.map((d, c) => <path key={c} className="l-close__c" style={{ ["--c" as string]: c }} d={d} />)}</g>
                    </svg>
                  </span>
                  <span className="l-close__rest"> <span className="l-close__w" style={{ ["--w" as string]: 0 }}>belongs</span> <span className="l-close__w" style={{ ["--w" as string]: 1 }}>to</span> <span className="l-close__w accent" style={{ ["--w" as string]: 2 }}>you</span></span>
                </h2>
                <div className="l-close__nl fb-close__nl">
                  <p className="l-lede">Join the people building the future of NEAR, or help the Foundation support them.</p>
                  <p className="fb-close__btns">
                    <Button href={COMMUNITY}>Join the community</Button>
                    <Button href={CAREERS} variant="secondary">Careers</Button>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
