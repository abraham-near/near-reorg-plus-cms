"use client";
import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Relay } from "./Button";
import type { CardLink } from "./CardShell";
import { Cell, Row } from "./Grid";
import { TextLink } from "./TextLink";
import "./system.css";

// One ruled row split in two: a picture on one side (a drawing, a photo, covers) and a stack of items on the other, ruled off from each other.
// Replaces Analytics' Go deeper (anx-tl: the hub | the tools), News from NEAR (l-feat covers | l-tiles, FitTiles) and Get into NEAR (l-gi: the paths |
// the preview). Steps stays the one that moves with the scroll; this one stands still.
//   media     the picture: one node, or several (one cell each: News' two covers); or a function of the active item (index | null) when the picture
//             answers the item being pointed at or focused (Analytics' hub lights its instrument, Get into NEAR's preview changes photo)
//   side      where the picture sits: left (default) | right
//   cols      the row's columns, the picture's cells first in reading order ("5fr 7fr" by default)
//   items     { title, kicker, icon, body, meta } and either href (the whole item is one link) or links (one or more text links)
//   size      lg: titles at H3 (Get into NEAR) instead of H4
//   fit       the list never runs past the picture: only the items that fit whole in its height show (News); stacked, they all show
//   mediaPad  the picture's cells: none (default: art and covers run to the rules) | default (the cell's own padding)
export type MediaItem = { title: string; kicker?: string; icon?: ReactNode; body?: ReactNode; meta?: ReactNode; href?: string; external?: boolean; links?: CardLink[]; key?: string };
type Media = ReactNode | ((active: number | null) => ReactNode);
export type MediaListProps = {
  items: MediaItem[]; media: Media; side?: "left" | "right"; cols?: string; size?: "lg"; fit?: boolean; mediaPad?: "none" | "default";
  label?: string; as?: "h3" | "h4"; empty?: ReactNode; className?: string; id?: string;
  /** extra attributes on the row (News' filter panels: role, aria-*, data-key, inert) */
  rowProps?: Record<string, unknown>;
};

const OUT = "data-ui-out";

export function MediaList({ items, media, side = "left", cols = "5fr 7fr", size, fit, mediaPad = "none", label, as: H = "h3", empty, className, id, rowProps }: MediaListProps) {
  const [active, setActive] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const pic = typeof media === "function" ? media(active) : media;
  const cells = Children.toArray(pic).map((m, i) => <Cell key={i} pad={mediaPad === "none" ? "none" : "default"} className="ui-ml__media">{m}</Cell>);

  // fit: the list's cell is size-contained to the picture's height (system.css); hide the items that would run past its bottom, again on every resize
  useEffect(() => {
    const cell = list.current?.parentElement;   // the list's cell (.ui-ml__list): the one size-contained to the picture
    if (!fit || !cell) return;
    const run = () => {
      const its = Array.from(cell.querySelectorAll<HTMLElement>(".ui-ml__i"));
      its.forEach((t) => t.removeAttribute(OUT));
      if (!getComputedStyle(cell).contain.includes("size")) return;
      const bottom = cell.getBoundingClientRect().bottom - parseFloat(getComputedStyle(list.current!).paddingBottom || "0");
      let out = false;
      for (const t of its) if (out || t.getBoundingClientRect().bottom > bottom + 1) { out = true; t.setAttribute(OUT, ""); }
    };
    const ro = new ResizeObserver(run);
    ro.observe(cell);
    document.fonts?.ready.then(run).catch(() => {});
    run();
    return () => ro.disconnect();
  }, [fit, items]);

  // the picture holds at the middle of the screen while a longer list passes beside it: its height, for the sticky top (system.css)
  useEffect(() => {
    const r = list.current?.closest<HTMLElement>(".ui-ml"), el = r?.querySelector<HTMLElement>(":scope > .ui-ml__media > *");
    if (!r || !el) return;
    const ro = new ResizeObserver(() => r.style.setProperty("--ui-ml-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const listCell = (
    <Cell pad="none" className="ui-ml__list">
      <div ref={list} className="ui-ml__scroll" onPointerLeave={() => setActive(null)}>
        {items.length ? (
          <ul className="ui-ml__ul" aria-label={label}>
            {items.map((it, i) => <Item key={it.key ?? it.title} it={it} i={i} H={H} on={active === i} set={setActive} />)}
          </ul>
        ) : empty}
      </div>
    </Cell>
  );

  return (
    <Row cols={cols} id={id} className={["ui-ml", `ui-ml--${side}`, size && `ui-ml--${size}`, fit && "ui-ml--fit", className].filter(Boolean).join(" ")}
      {...({ "data-act": active ?? undefined, ...rowProps } as object)}>
      {side === "left" ? <>{cells}{listCell}</> : <>{listCell}{cells}</>}
    </Row>
  );
}

function Item({ it, i, H, on, set }: { it: MediaItem; i: number; H: "h3" | "h4"; on: boolean; set: (i: number | null) => void }) {
  const head = (it.icon || it.kicker) && (
    <span className="ui-ml__top">
      {it.icon && <span className="ui-ml__ic" aria-hidden="true">{it.icon}</span>}
      {it.kicker && <span className="ui-ml__k t-label">{it.kicker}</span>}
    </span>
  );
  const text = (
    <>
      {head}
      <H className="ui-ml__t">{it.title}{it.href && it.external && <span className="ui-sr"> (opens in a new tab)</span>}</H>
      {it.body && <span className="ui-ml__b">{it.body}</span>}
      {it.meta && <span className="ui-ml__m">{it.meta}</span>}
    </>
  );
  return (
    <li className={`ui-ml__i${on ? " is-on" : ""}`} data-i={i} style={{ ["--ui-j" as string]: i }} onPointerEnter={() => set(i)} onFocus={() => set(i)} onBlur={() => set(null)}>
      {it.href ? (
        <a className="ui-ml__a" data-ui-host="" href={it.href} {...(it.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          <span className="ui-ml__txt">{text}</span>
          <span className="ui-link ui-ml__go" aria-hidden="true"><Relay ext={it.external} /></span>
        </a>
      ) : (
        <div className="ui-ml__a">
          <span className="ui-ml__txt">{text}</span>
          {it.links?.length ? (
            <span className="ui-ml__links">
              {it.links.map((l) => (
                <TextLink key={l.href} href={l.href} external={l.external}>{l.label}{l.sr && <span className="ui-sr">{l.sr}</span>}{l.external && <span className="ui-sr"> (opens in a new tab)</span>}</TextLink>
              ))}
            </span>
          ) : null}
        </div>
      )}
    </li>
  );
}
