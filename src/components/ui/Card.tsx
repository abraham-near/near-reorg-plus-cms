import type { ReactNode } from "react";
import { Eyebrow } from "./Eyebrow";
import { Cell, Row } from "./Grid";
import { TextLink } from "./TextLink";
import "./system.css";

// A feature card: icon, kicker, title, body and a link, the link pinned to the bottom so a row of cards lines up. Replaces ten card styles
// (pb-card, pb-sec__i, ca-card, ex-so, ex-job, ff-pillar, cmx way, rx-ln, anx-card, sx-sol).
//   size  md (--type-h4 title, --type-small body: rows of 3–4) | lg (--type-h3 title, --type-body body: rows of 2–3)
//   icon  any node (a data-icon dot drawing, an <img>, an SVG); 44 px box
//   as    the title's level (h3 by default)
// CardRow lays cards out in one ruled row.
type Link = { label: string; href: string; external?: boolean };
export type CardProps = { title: string; body?: ReactNode; kicker?: string; icon?: ReactNode; link?: Link; size?: "md" | "lg"; as?: "h3" | "h4" };

export function Card({ title, body, kicker, icon, link, size = "md", as: H = "h3" }: CardProps) {
  return (
    <article className={`ui-card ui-card--${size}`}>
      {icon && <div className="ui-card__ic" aria-hidden="true">{icon}</div>}
      {kicker && <Eyebrow as="p">{kicker}</Eyebrow>}
      <H className={`ui-card__t ${size === "lg" ? "t-h3" : "t-h4"}`}>{title}</H>
      {body && <p className={`ui-card__b ${size === "lg" ? "t-body" : "t-small"}`}>{body}</p>}
      {link && <p className="ui-card__a"><TextLink href={link.href} external={link.external}>{link.label}</TextLink></p>}
    </article>
  );
}

export function CardRow({ items, size }: { items: CardProps[]; size?: CardProps["size"] }) {
  return (
    <Row as="ul" cols={items.length} stack={items.length > 3 ? 1100 : 860}>
      {items.map((c) => <Cell as="li" key={c.title}><Card {...c} size={c.size ?? size} /></Cell>)}
    </Row>
  );
}
