"use client";
// Section 6 of /chain-abstraction, the rails: the head, the four figures (StatRow), the growth line, the products, on the system's DarkBand.
// A client component since Dec 15, 2026 so the page need not wait on the live figures: the route hands the read down unawaited (FiguresProvider),
// the section renders with lib/figures.ts's snapshot and takes the live figures when the read resolves (within about a second: getFigures' WAIT).
// Only the text and the growth line's points change, on the same nodes, so the grid's crosses and the reveals bound at mount stay bound.
import { DarkBand, Row, Cell, SectionHead, StatRow } from "@/components/ui";
import { useFigures } from "@/components/figures/FiguresProvider";
import { railsFor } from "./content";

export function CaRails() {
  const RAILS = railsFor(useFigures());
  return (
    <DarkBand id="proof" className="l-sec ca-rails ca-rails--dark ca-dark" labelledBy="ca-rails-t">
      <SectionHead id="ca-rails-t" title={RAILS.h} accent={RAILS.accent} />
      {/* the figures as /analytics' (the shared StatRow: the same boxes, roles and order, the figure then its name; C13, E2E fix pass) */}
      <div className="ca-rails__stats"><StatRow items={RAILS.figs.map((f) => ({ value: f.n + f.u, caption: f.c }))} /></div>
      <Row className="ca-rails__traj" reveal>
        <Cell>
          <i className="ca-traj" aria-hidden="true">
            {RAILS.traj.map((x, i) => <b key={i} className={i === RAILS.traj.length - 1 ? "is-now" : undefined} style={{ ["--x" as string]: `${x}%`, ["--i" as string]: i }} />)}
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
  );
}
