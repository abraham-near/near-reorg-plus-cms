"use client";
// near.org/foundation (/near-foundation): the Foundation page, version E with two sections of version F (the other versions were removed). From the top:
//   1 the hero (E): the Figma orbit (1202:610: the crews round the green core, the members around it) on paper, on its own ambient loop
//     (HeroOrbit.tsx);
//   2 the pillars (F): one ruled row, three cells, each with its icon and a mono label (Structure / Focus / Direction);
//   3 "Our goal is to make ourselves smaller." (E): C's statement on two lines, the size of the screen, shrinking to the left as the text arrives on
//     the right; then the page scrolls on;
//   4 transparency (E): the glass Stiftung | its head, on the system's ruled grid (Row · Cell, SectionHead);
//   5 the Council (F): a DarkBand, the system's SectionHead (heading | the text and who reports to whom);
//   6–8 how the Foundation operates, the ecosystem and the close (E).
// Copy: the October 2026 doc, verbatim (the pillars' labels and the Council's chain are the Figma page's, via F).
import { useRef, type ReactNode } from "react";
import { useScrollMotion } from "@/lib/motion/scroll";
import { Button, CardRow, Cell, DarkBand, FeatureCard, PageHero, Row, SectionHead, Spacer, TextLink } from "@/components/ui";
import { LOCKUP_LETTERS, LOCKUP_TILE, LOCKUP_VIEWBOX } from "../../v3/proof-deeper/lockup";
import { ArtGlass } from "../b/Art";
import { CAREERS, COMMUNITY, ECOSYSTEM } from "./parts";
import { HeroOrbit } from "./HeroOrbit";
import { OperateSection } from "./Operate";
import { EcoIso } from "./EcoIso";
import { ECO_B } from "./eco-brands";
import { mountAll } from "./motion";
import "../../v3/proof-deeper/proof-deeper.css";
import "../b/foundation-b.css";
import "./foundation-e.css";
import "../../shared/close-mail.css";

// the pillars (from version F's Figma page): an icon, a mono label, the title and the text
const PILLARS = [
  { icon: "nonprofit", k: "Structure", t: "Nonprofit", b: "A Swiss nonprofit foundation (Stiftung), legally bound to its purpose, operating with the transparency that structure demands." },
  { icon: "growth", k: "Focus", t: "Ecosystem growth", b: "We support the growth of the NEAR ecosystem, directing resources to the people and projects building on it rather than competing with them." },
  { icon: "decentral", k: "Direction", t: "Decentralization", b: "We champion a decentralized, self-sufficient ecosystem, and work to devolve our own functions to it over time." },
];

// heroArt: a mock swaps its own drawing in for HeroOrbit (/foundation-art/page, r08); ecoArt: another drawing for section 7 (the option board
// /foundation-art/ecosystem shows A there). The live page passes neither: section 7 is EcoIso's B (Lawrence 2026-12-12, D484)
export function FoundationE({ heroArt, ecoArt }: { heroArt?: ReactNode; ecoArt?: ReactNode } = {}) {
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mountAll);
  return (
    <div ref={ref} className="l-page fb-page fe-page">
      {/* 1 · hero (PageHero): the headline | the Figma orbit (crews round the core, the members around), on its own ambient loop */}
      <PageHero id="fb-h1" title="Enabling community-driven innovation to benefit people around the world" accent="around the world" square
        lede="NEAR Foundation is a Swiss nonprofit supporting the open infrastructure for the agent economy, where you own your assets, your intelligence, and your world. Our mandate is to place that infrastructure in the hands of the community it serves."
        art={heroArt ?? <HeroOrbit />} />

      {/* 2 · three pillars: Foundation F's ruled row (an icon, a mono label, the title and the text in each cell) */}
      <section className="l-sec ff-pillars" id="fb-pillars" aria-labelledby="fb-pillars-t">
        <h2 id="fb-pillars-t" className="sr-only">What the Foundation is</h2>
        {/* the shared FeatureCard (components/ui) on the system grid */}
        <CardRow label="What the Foundation is" className="ff-pillars__row">
          {PILLARS.map((p) => (
            // eslint-disable-next-line @next/next/no-img-element -- the pillar's 32 px glyph
            <FeatureCard key={p.t} size="lg" icon={<img src={`/foundation/icon-${p.icon}.svg`} alt="" width={32} height={32} />} title={p.t} body={p.b} />
          ))}
        </CardRow>
      </section>

      {/* 3 · the thesis on two lines: it shrinks to the left as the text arrives on the right */}
      <section className="fe-small" id="fb-mission" aria-labelledby="fe-small-t">
        <div className="fe-small__stage">
          <h2 id="fe-small-t" className="fe-small__h">
            <span className="fe-small__l">Our goal is to make</span> <span className="fe-small__l">ourselves <span className="accent fe-small__acc">smaller</span><span className="fe-small__sq" aria-hidden="true" /></span>
          </h2>
          <div className="fe-small__body">
            <p className="fe-small__lead"><span className="fe-sn">Most organizations exist to grow.</span> <span className="fe-sn">The NEAR Foundation exists to devolve.</span></p>
            <p className="fe-small__p"><span className="fe-sn">Our purpose is to support the ecosystem until it operates without us, moving functions and resources into the hands of the community and the decentralized infrastructure that carries them.</span> <span className="fe-sn">This is what ownership means at the level of the network itself: NEAR is built to belong to the people who use it.</span></p>
            <p className="fe-small__end"><span className="fe-sn">We support the network. We do not control it, and by design we could not.</span></p>
          </div>
        </div>
      </section>

      {/* 4 · transparency: the glass Stiftung | the head (components/ui: Row · Cell, SectionHead bare), on the page's paper. The conclusion (Dec 7) is
          the system's h3 in ink, set apart by its size and the room above it, not by a rule */}
      <section className="l-sec fe-tr" id="fb-transparency" aria-labelledby="fb-tr-t">
        <Row cols="7fr 5fr" className="fe-tr__row" reveal>
          <Cell pad="none" className="fe-tr__art"><figure className="fb-tr__art" data-glass=""><ArtGlass /></figure></Cell>
          <Cell pad="none" className="fe-tr__txt">
            <SectionHead layout="bare" id="fb-tr-t" title="Transparency is at the heart of who we are"
              lede="The NEAR Foundation is a Swiss Stiftung. It is neither simple nor flexible to operate, by design: Swiss jurisdiction imposes strict regulatory oversight, and a Stiftung is legally bound to pursue its purpose. Funds given to it cannot be removed for any reason except the fulfillment of that purpose." />
            <p className="t-h3 fe-tr__close">Transparency is not a value we chose. It is a condition of how we are built.</p>
          </Cell>
        </Row>
      </section>

      {/* 5 · the Council (components/ui: DarkBand, SectionHead split with its icon): the heading | the text and who reports to whom */}
      <DarkBand id="fb-council" labelledBy="fb-council-t" className="fe-cn">
        <SectionHead id="fb-council-t" title="The NEAR Foundation Council" icon={<i data-icon="governance" />}
          lede="The NEAR Foundation Council is the governing body of the Foundation, responsible for its ultimate oversight and its most significant decisions. The Council is separate from the executive team, which the Council empowers to manage day-to-day operations and which reports back to it.">
          {/* who reports to whom: no system component (a two-item chain, this page only) */}
          <ol className="f-chain" aria-label="Who reports to whom">
            <li><span className="f-chain__n">Council</span><span className="f-chain__r">Oversight and the most significant decisions</span></li>
            <li><span className="f-chain__n">Executive team</span><span className="f-chain__r">Day-to-day operations, reporting back to the Council</span></li>
          </ol>
        </SectionHead>
      </DarkBand>

      {/* 6 · how the Foundation operates: one scene that morphs through the three activities (Operate.tsx) */}
      <OperateSection />

      {/* 7 · the ecosystem (components/ui: SectionHead split, Row · Cell): the dApps grid as near.foundation shows it */}
      <section className="l-sec fb-eco" id="fb-ecosystem" aria-labelledby="fb-eco-t">
        <Spacer size="lg" />
        <SectionHead id="fb-eco-t" title="Built by an ecosystem, not a company" accent="ecosystem"
          lede="Hundreds of applications, wallets, and protocols build on NEAR. The Foundation supports the ecosystem that builds them. The builders own what they make.">
          <TextLink href={ECOSYSTEM}>Explore the ecosystem</TextLink>
        </SectionHead>
        <Row reveal>
          {/* live NEAR projects as districts, their official marks in one colour, colour and name on hover (EcoIso B; Lawrence 2026-12-12, D484).
              It replaces near.foundation's dapps-icons.svg grid, which the content doc had asked to keep: Lawrence's call */}
          <Cell className="fb-eco__cell">{ecoArt ?? <EcoIso layout="b" brands={ECO_B} label="Projects built on NEAR: Sweat Economy, Aurora, HOT, Meta Pool, LiNEAR and Rhea Finance" />}</Cell>
        </Row>
      </section>

      {/* 8 · NEAR belongs to you: the close scene of the homepage (its stack of mail, shared/close-mail.css), with the doc's subhead and two buttons */}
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
                    <svg className="l-close__svg" viewBox={LOCKUP_VIEWBOX} aria-hidden="true" focusable="false">
                      <defs><clipPath id="fe-close-clip"><rect x="520" y="100" width="1100" height="312" /></clipPath></defs>
                      <path className="l-close__m" d={LOCKUP_TILE} />
                      <g clipPath="url(#fe-close-clip)">{LOCKUP_LETTERS.map((d, c) => <path key={c} className="l-close__c" style={{ ["--c" as string]: c }} d={d} />)}</g>
                    </svg>
                  </span>
                  <span className="l-close__rest"> <span className="l-close__w" style={{ ["--w" as string]: 0 }}>belongs</span> <span className="l-close__w" style={{ ["--w" as string]: 1 }}>to</span> <span className="l-close__w accent" style={{ ["--w" as string]: 2 }}>you</span></span>
                </h2>
                <div className="l-close__nl fb-close__nl">
                  <p className="l-lede">Join the community, or build a career at the Foundation.</p>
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
