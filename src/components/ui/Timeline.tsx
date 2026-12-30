import type { ReactNode } from "react";
import { TimelineSync } from "./TimelineSync";
import "./system.css";

// Milestones or phases in order along one line, read sideways (Dec 8: History's rail is the one look). Replaces hx-rail (History, 2017 → now)
// and qs-tl (Quantum Security's roadmap, Live now → On the horizon). Steps to follow are Steps, not this.
//   each item  its moment large (a year, a phase), a square on the line, its title and its text under the line
//   items      { when, datetime?, title?, body?, status? }  when: "2021" or "Live now."; datetime makes it a <time>
//   status     now (the green square: the current one) | next (muted, the line dashed: not yet) | leave out for a plain history
//   label / labelledBy  names the region
//   per        screens of scroll per moment while it is pinned (default 0.6, TimelineSync)
// The grid comes with it: the timeline is a row of the ruled grid (a closed box, a + at its top corners), off the grid on a DarkBand.
// When the line does not fit its width (wide screens, motion on), it pins: the row holds at the middle of the screen while the moments travel
// sideways under the scroll, the one at the centre at full ink with its square green, the others faint (TimelineSync). When it fits, or on
// phones, or with reduced motion, it stays put and, if it overflows, scrolls sideways by hand (snapping to each moment).
export type TimelineItem = { when: string; datetime?: string; title?: string; body?: ReactNode; status?: "now" | "next" };
export type TimelineProps = { items: TimelineItem[]; label?: string; labelledBy?: string; as?: "h3" | "h4"; per?: number };

export function Timeline({ items, label, labelledBy, as: H = "h3", per }: TimelineProps) {
  return (
    <div className="ui-tl">
      <div className="ui-tl__stage">
        <div className="ui-tl__rail" role="region" tabIndex={0} aria-label={labelledBy ? undefined : label} aria-labelledby={labelledBy}>
          <ol className="ui-tl__track">
            {items.map((it) => (
              <li key={it.when + (it.title ?? "")} className={`ui-tl__i${it.status ? ` is-${it.status}` : ""}`} aria-current={it.status === "now" ? "step" : undefined}>
                <p className="ui-tl__when t-h2">{it.datetime ? <time dateTime={it.datetime}>{it.when}</time> : it.when}</p>
                <div className="ui-tl__body">
                  <i className="ui-tl__dot" aria-hidden="true" />
                  {it.title && <H className="ui-tl__t t-h3">{it.title}</H>}
                  {it.body && <p className="ui-tl__b t-body">{it.body}</p>}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <TimelineSync per={per} />
    </div>
  );
}
