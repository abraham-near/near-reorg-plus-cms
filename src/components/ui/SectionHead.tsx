import type { ReactNode } from "react";
import { Accent } from "./Accent";
import { Eyebrow } from "./Eyebrow";
import { Cell, Row } from "./Grid";
import "./system.css";

// The head of a section: heading (--type-h2, with its Kepler word) and the lede that frames it. Replaces nine h2 classes (l-h2, l-h2--m, pf-h2,
// pb-h2, sx-h2, rx-h2, anx-h2, cmx-h2, fb-h2, qs-faq__h), two lede classes and the head rows (l-head, ex-head, sx-head, anx-head, cmx-events,
// cmx-faq, qs-faq).
//   layout  split: heading left, lede at the bottom right, in two ruled cells (the site's default) | stack: one under the other |
//           aside: the head (heading, lede, actions) held on the left while the section's content (children) runs on the right: a list of
//           events, the FAQ | bare: the heading and the lede with no row of their own, for a head inside a cell that already sits on the grid
//   icon    a --ui-icon glyph over the heading (an <i data-icon> from the site's set), as an alternative to the eyebrow
//   actions buttons / links under the lede (in aside they stay with the head; elsewhere children do the same job)
//   as      the heading level (h2 by default; h3 inside a sub-section). The look stays --type-h2: level is outline, not size
//   id      the heading's id, for aria-labelledby on the section
export type SectionHeadProps = {
  title: string; accent?: string | string[]; lede?: ReactNode; eyebrow?: string; icon?: ReactNode; actions?: ReactNode;
  layout?: "split" | "stack" | "aside" | "bare"; as?: "h2" | "h3"; id?: string; children?: ReactNode;
};

export function SectionHead({ title, accent, lede, eyebrow, icon, actions, layout = "split", as: H = "h2", id, children }: SectionHeadProps) {
  const heading = (
    <>
      {icon && <span className="ui-head__icon" aria-hidden="true">{icon}</span>}
      {eyebrow && <Eyebrow as="p" className="ui-head__eyebrow">{eyebrow}</Eyebrow>}
      <H id={id} className="ui-head__h t-h2"><Accent text={title} accent={accent} /></H>
    </>
  );
  const ledeEl = lede && <p className="ui-head__lede t-lede">{lede}</p>;
  const actionsEl = actions && <div className="ui-head__actions">{actions}</div>;
  if (layout === "bare") return <div className="ui-head ui-head--bare">{heading}{ledeEl}{actionsEl}{children}</div>;
  if (layout === "aside") {
    return (
      <Row className="ui-head ui-head--aside" cols="5fr 7fr">
        <Cell><div className="ui-head__side">{heading}{ledeEl}{actionsEl}</div></Cell>
        <Cell className="ui-head__body">{children}</Cell>
      </Row>
    );
  }
  if (layout === "stack" || !lede) {
    return <Row className="ui-head"><Cell>{heading}{ledeEl}{actionsEl}{children}</Cell></Row>;
  }
  return (
    <Row className="ui-head" cols="7fr 5fr">
      <Cell>{heading}</Cell>
      <Cell className="ui-head__end">{ledeEl}{actionsEl}{children}</Cell>
    </Row>
  );
}
