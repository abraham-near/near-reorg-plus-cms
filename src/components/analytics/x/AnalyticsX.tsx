"use client";
// near.org/analytics, version X: "MVP". D ("Drawn") simplified after the Nov 19 review, and since Dec 9, 2026 drawn with the shared components
// (components/ui): two drawings kept from D (the hero's plinth and Go deeper's hub, both placeholders a designer redraws), everything below the hero on
// one continuous ruled grid, sections spaced by empty ruled rows (Spacer). From the top (the doc's order):
//   1 hero (HeroLift.tsx, D497): the headline, the subhead, the revenue dashboard; the "Lift" sculpture beside it (film + live SVG, lift-scene.ts);
//   2 core stats (StatRow): five figures with their 24h / 30d deltas;
//   3 revenue | network status (CardRow, MediaCard): the share (Stat) and its monthly bars | the four services and their 60-day strips;
//   4 Go deeper (SectionHead, MediaList): the hub (ToolsHub.tsx) beside the tools; pointing at a tool lights its instrument;
//   5 Get exposure to NEAR (SectionHead; SVRN as a ListRow; the ETPs & Trusts as LinkCards in a CardRow), the legal line as the grid's last row.
// Copy, links and figures: ../content.ts (SAMPLE figures until the feeds exist: [[TBD: live]]). No third-party logos: names are set as type.
import { useRef } from "react";
import { REVENUE as FIG_REV } from "@/lib/figures";
import { useScrollMotion } from "@/lib/motion/scroll";
import { CardRow, Cell, LinkCard, ListRow, ListRows, MediaCard, MediaList, Row, SectionHead, Spacer, Stat, StatRow, TextLink } from "@/components/ui";
import { useFigures } from "@/components/figures/FiguresProvider";
import { figureAttr, stale, staleAttr } from "@/lib/figure-audit";
import { HERO, statsFor, REVENUE, STATUS, days, TOOLS_HEAD, TOOLS, PRODUCTS_HEAD, SVRN, ETPS_HEAD, ETPS, LEGAL } from "../content";
import { HeroLift } from "./HeroLift";
import { ToolsHub } from "./ToolsHub";
import { Delta } from "./parts";
import { mountAll } from "./motion";
import "../../v3/proof-deeper/proof-deeper.css";
import "./analytics-x.css";

const CAPTURE_FROM = FIG_REV.captureFrom, CAPTURE_TO = FIG_REV.captureTo;

const host = (u: string) => new URL(u).hostname.replace(/^www\./, "");

/* the revenue share by month (revenue.near.org, Sep 2025 → Dec 2026): one bar a month, the last one green with its value (analytics C's bars), summarised for screen readers */
const B0 = 0, B1 = 45, GRID = [10, 20, 30, 40];   // the real share runs 4% → 40%
const bh = (v: number) => ((v - B0) / (B1 - B0)) * 100;
function Bars() {
  const d = REVENUE.spark, n = d.length, last = d[n - 1];
  const say = `${REVENUE.metric.label}, ${n} months: from ${d[0]}% to ${last}%, low ${Math.min(...d)}%, high ${Math.max(...d)}%.`;
  return (
    <figure className="anx-bars">
      <div className="anx-bars__plot" role="img" aria-label={say}>
        {GRID.map((g) => <i key={g} className="anx-bars__g" style={{ bottom: `${bh(g)}%` }} aria-hidden="true"><span>{g}%</span></i>)}
        <ol className="anx-bars__cols" aria-hidden="true">
          {d.map((v, i) => (
            <li key={i} className={i === n - 1 ? "is-now" : undefined} style={{ ["--h" as string]: `${bh(v)}%`, ["--i" as string]: i }} data-v={`${v}%`}
              data-figure-box={i === n - 1 ? staleAttr : undefined}><b /></li>
          ))}
        </ol>
      </div>
      <figcaption className="anx-bars__x" aria-hidden="true"><span>{CAPTURE_FROM}</span><span>{CAPTURE_TO}</span></figcaption>
    </figure>
  );
}

const STATE = (v: number) => (v >= 1 ? "up" : v > 0 ? "deg" : "down");
function Service({ name, uptime, d }: { name: string; uptime: number; d: number[] }) {
  const deg = d.filter((v) => v > 0 && v < 1).length, down = d.filter((v) => v <= 0).length;
  const sum = `${uptime === 100 ? "100" : uptime.toFixed(2)}% uptime over the last ${d.length} days: ${deg ? `${deg} degraded day${deg > 1 ? "s" : ""}` : "no degraded days"}, ${down ? `${down} outage day${down > 1 ? "s" : ""}` : "no outages"}.`;
  return (
    <li className="anx-svc">
      <p className="anx-svc__top"><span>{name}</span><span className="anx-svc__u" data-figure={staleAttr}>{uptime === 100 ? "100" : uptime.toFixed(2)}%</span></p>
      <p className="anx-svc__days" aria-label={sum} role="img">{d.map((v, k) => <i key={k} className={`is-${STATE(v)}`} />)}</p>
    </li>
  );
}

export function AnalyticsX() {
  const STATS = statsFor(useFigures());   // live: the route hands them down (FiguresProvider)
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mountAll);
  const SERVICES = STATUS.services.map((s, i) => ({ ...s, d: days(s.uptime, i + 1) }));   // [[TBD: live]]

  return (
    <div ref={ref} className="l-page an-x" data-health={STATUS.health}>
      {/* ───────────── 1 · hero: since Dec 13 the approved "Lift" sculpture (D497: ./HeroLift.tsx, ./lift-scene.ts), in place of D's plinth
          (./HeroPlinth.tsx, kept, unused). Its cue jumps to the core stats below. */}
      <HeroLift id="anx-h1" title={HERO.h1} accent="numbers" lede={HERO.sub}
        primary={{ label: REVENUE.cta, href: REVENUE.href, external: true }} next="anx-stats" nextLabel="Core stats" />

      {/* ───────────── 2 · core stats (StatRow) */}
      <section id="anx-stats" className="l-sec anx-stats" aria-labelledby="anx-stats-t">
        <h2 id="anx-stats-t" className="sr-only">Core stats</h2>
        <StatRow items={STATS.map((s) => ({
          value: s.value,
          caption: s.source ? <>{s.label} <TextLink href={s.source} external inline size="inherit">Source</TextLink></> : s.label,
          note: <span style={{ display: "contents" }} data-figure={figureAttr(s.value)}><Delta k="24h" v={s.delta.d24} /><Delta k="30d" v={s.delta.d30} /></span>,
        }))} />
      </section>

      {/* ───────────── 3 · revenue | network status (CardRow, MediaCard): the figures and their charts are the page's own, inside the cards */}
      <section className="l-sec anx-cards" aria-labelledby="anx-cards-t">
        <h2 id="anx-cards-t" className="sr-only">Revenue and network health</h2>
        <Spacer />
        <CardRow label="Revenue and network health">
          <MediaCard key="rev" icon={<i data-icon="economics" />} title={REVENUE.h} body={REVENUE.body}
            cta={{ label: REVENUE.cta, href: REVENUE.href, external: true }}>
            <Stat value={stale(REVENUE.metric.value)} caption={REVENUE.metric.label} />
            <Bars />
          </MediaCard>
          <MediaCard key="status" icon={<i data-icon="near-protocol" />} title={STATUS.h[STATUS.health]}
            body={`Last updated ${STATUS.updated.replace(/^\S+/, stale)}. Uptime over the last 60 days.`} cta={{ label: STATUS.cta, href: STATUS.href, external: true }}>
            <ul className="anx-svcs">{SERVICES.map((s) => <Service key={s.name} name={s.name} uptime={s.uptime} d={s.d} />)}</ul>
            <p className="anx-st__legend" aria-hidden="true"><span><i className="is-up" />Operational</span><span><i className="is-deg" />Degraded</span><span><i className="is-down" />Outage</span></p>
          </MediaCard>
        </CardRow>
      </section>

      {/* ───────────── 4 · go deeper (SectionHead, MediaList): the hub | the tools; the tool pointed at lights its instrument.
          [[TBD: graphic by Ali]] the page's second and last drawing (D's hub of instruments, kept as a placeholder) */}
      <section className="l-sec anx-tools" aria-labelledby="anx-tools-t">
        <Spacer />
        <SectionHead id="anx-tools-t" title={TOOLS_HEAD.h} accent="deeper" lede={TOOLS_HEAD.sub} />
        <MediaList label={TOOLS_HEAD.h} mediaPad="default" className="anx-tools__row"
          media={(on) => <figure className="anx-fig"><ToolsHub on={on} /></figure>}
          items={TOOLS.map((t) => ({ title: t.name, body: t.line, meta: host(t.href), href: t.href, external: true }))} />
      </section>

      {/* ───────────── 5 · public products: the head, SVRN (ListRow), the ETPs & Trusts (CardRow, LinkCard), the legal line */}
      <section className="l-sec anx-prod" aria-labelledby="anx-prod-t">
        <Spacer />
        <SectionHead id="anx-prod-t" title={PRODUCTS_HEAD.h} accent="exposure" lede={PRODUCTS_HEAD.sub}>
          <p className="t-small anx-disc">{PRODUCTS_HEAD.disclaimer}</p>
        </SectionHead>
        <ListRows label="Products">
          <ListRow title={SVRN.h} body={SVRN.sub} link={{ label: SVRN.cta, sr: ` about ${SVRN.h}`, href: SVRN.href, external: true }} />
        </ListRows>
        <SectionHead title={ETPS_HEAD} as="h3" />
        <CardRow label={ETPS_HEAD}>
          {ETPS.map((e) => <LinkCard key={e.issuer + e.product} title={e.issuer} body={e.product} cta={host(e.href)} href={e.href} external />)}
        </CardRow>
        <Row className="anx-foot"><Cell><p className="t-small anx-legal">{LEGAL}</p></Cell></Row>
      </section>
    </div>
  );
}
