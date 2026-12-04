import type { ReactNode } from "react";
import { Eyebrow } from "./Eyebrow";
import "./system.css";

// A drawing that stays in view while the steps beside it scroll past. Replaces ex-steps (the Economics loop), Band's pb-step (protocol/b/parts,
// re-inlined by CA and QS), ca-unl, hx-rail and the QS roadmap.
//   steps  { kicker?, title, sub?, body?, link? }: the kicker is the step's label (numbered 01, 02 … automatically)
//   art    the drawing; sticky on wide screens, above the steps on phones
//   side   which side the drawing sits on (left by default)
export type StepItem = { kicker?: string; title: string; sub?: string; body?: ReactNode; link?: ReactNode };
export type StepsProps = { steps: StepItem[]; art?: ReactNode; side?: "left" | "right"; as?: "h3" | "h4" };

export function Steps({ steps, art, side = "left", as: H = "h3" }: StepsProps) {
  return (
    <div className={`ui-steps${side === "right" ? " ui-steps--right" : ""}${art ? "" : " ui-steps--bare"}`}>
      {art && <div className="ui-steps__art"><div className="ui-steps__pin">{art}</div></div>}
      <ol className="ui-steps__list">
        {steps.map((s, i) => (
          <li key={s.title} className="ui-step">
            <Eyebrow as="p" index={String(i + 1).padStart(2, "0")} tone="green">{s.kicker}</Eyebrow>
            <H className="ui-step__t t-h3-lg">{s.title}</H>
            {s.sub && <p className="ui-step__sub t-h4">{s.sub}</p>}
            {s.body && <p className="ui-step__b t-body">{s.body}</p>}
            {s.link && <div className="ui-step__a">{s.link}</div>}
          </li>
        ))}
      </ol>
    </div>
  );
}
