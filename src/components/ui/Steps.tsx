import type { ReactNode } from "react";
import { Eyebrow } from "./Eyebrow";
import { StepsSync } from "./StepsSync";
import "./system.css";

// Steps beside a drawing that stays in view and follows the step being read, along a ruler (Dec 8, from Foundation's "How the Foundation
// operates": one look for every run of steps on the site). Replaces ex-loop (Economics), Band's pb-steps (protocol/b/parts, re-inlined by CA
// and QS), ca-unl and fe-op. A sideways run of dated milestones is a Timeline, not this.
//   the ruler  a dotted axis with ticks between the drawing and the steps (it is the line that divides them). As the page scrolls, the axis turns
//              solid down to the reading line (55 % of the screen), where a green cursor rides it with a dotted line across to the drawing; each
//              step's black mark sits level with its title, its dotted leader straightening once the reading line reaches it. No numbers.
//   steps      { kicker?, title, sub?, body?, link?, art? }: the kicker is an optional label over the title; a step's own art is its drawing at
//              its own state, shown over it on phones, where the pinned drawing then hides (Foundation's operations)
//   art        one drawing, or one per step:
//                one     pinned at the reading line; the root carries data-active="1" … and --ui-steps-p (the reading line's place along the
//                        steps, 0 at the first title, 1 at the second …, fractional in between) so a drawing can follow it step by step or
//                        continuously; the same value comes as a "ui-steps-progress" event on the root (detail: the number)
//                a list  the pinned frame swaps to the active step's drawing; on phones each step shows its own above its text (pb-steps)
//   side       which side the drawing sits on (left by default)
//   head       the section's heading (or any head) as a ruled row across both columns at the top of the box: it stays (sticky, under the
//              site's header) while the steps and the drawing pass beneath it, until the box ends (Chain Abstraction's Unlocks, Dec 14); the
//              pinned drawing holds below it. Its ground is --ui-steps-bg (the paper by default; set it where the section has another)
// The active step also gets aria-current="step". Without JavaScript the first step stays active, the ruler is drawn solid and everything still
// reads in order.
export type StepItem = { kicker?: string; title: string; sub?: string; body?: ReactNode; link?: ReactNode; art?: ReactNode };
export type StepsProps = { steps: StepItem[]; art?: ReactNode | ReactNode[]; side?: "left" | "right"; as?: "h3" | "h4"; id?: string; head?: ReactNode };

export function Steps({ steps, art, side = "left", as: H = "h3", id, head }: StepsProps) {
  const each = Array.isArray(art) ? art : null;
  const own = steps.some((s) => s.art);   // the steps carry their own drawings (phones show those)
  const cls = ["ui-steps", side === "right" && "ui-steps--right", !art && "ui-steps--bare", each && "ui-steps--each", own && "ui-steps--own", head && "ui-steps--head"].filter(Boolean).join(" ");
  return (
    <div className={cls} id={id} data-active="1">
      {head && <div className="ui-steps__head">{head}</div>}
      {art && (
        <div className="ui-steps__art" aria-hidden={each ? true : undefined}>
          <div className="ui-steps__pin">
            {each ? each.map((a, i) => <div key={i} className={`ui-steps__frame${i === 0 ? " is-on" : ""}`}>{a}</div>) : art}
          </div>
        </div>
      )}
      <div className="ui-steps__run">
        {/* the ruler: the axis (its solid part grows to the reading line) and the cursor riding it */}
        <span className="ui-steps__axis" aria-hidden="true"><span className="ui-steps__fill" /></span>
        <span className="ui-steps__now" aria-hidden="true"><span className="ui-steps__cursor" /></span>
        <ol className="ui-steps__list">
          {steps.map((s, i) => (
            <li key={s.title} className="ui-step" aria-current={i === 0 ? "step" : undefined}>
              {(each?.[i] ?? s.art) && <div className="ui-step__art" aria-hidden="true">{each?.[i] ?? s.art}</div>}
              {s.kicker && <Eyebrow as="p" tone="green">{s.kicker}</Eyebrow>}
              {/* the step's mark on the ruler, level with its title, a leader across to it */}
              <H className="ui-step__t t-h3-lg"><span className="ui-step__tick" aria-hidden="true"><i /></span>{s.title}</H>
              {s.sub && <p className="ui-step__sub t-h4">{s.sub}</p>}
              {s.body && <p className="ui-step__b t-body">{s.body}</p>}
              {s.link && <div className="ui-step__a">{s.link}</div>}
            </li>
          ))}
        </ol>
      </div>
      {art && <StepsSync />}
    </div>
  );
}
