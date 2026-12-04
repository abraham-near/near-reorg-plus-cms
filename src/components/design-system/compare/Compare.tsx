import type { ReactNode } from "react";
import audit from "../data/type-audit.json";
import kepler from "../data/kepler-audit.json";
import { at, type Fam } from "../scale";
import { DsSwitch } from "../DsSwitch";
import { ACCENT_RULE, fluid, role, step } from "../proposed/proposal";
import { COMPONENTS, KEPLER_PICKS } from "./components";
import { CompareView, type Group, type Style, type W } from "./CompareView";
import { CloseScene } from "@/components/shared/CloseScene";
import "../design-system.css";

// /design-system/compare: the components whose type is broken today, copy by copy as measured, next to the fixed version in the proposed roles.
// The left side is rebuilt from the measured computed styles (most of these sections are private to their page and can't be imported alone).

type V = { d: number | null; t?: number | null; m: number | null; fam: string; w: number; up: boolean; tr: number; lh: number | null; ex: { page: string; cls: string; text: string }[] };
const roles = audit.roles as { role: string; variants: V[] }[];
const fam = (f: string): Fam => (["book", "regular", "kepler", "mono"].includes(f) ? (f as Fam) : "regular");
const WS: W[] = ["1440", "768", "390"];

/** a proposed role at the three widths */
function fixed(name: string, acc?: { before: string; word: string }): Style {
  const x = role(name), s = step(x.step), v = fluid(s.min, s.max);
  const px = Object.fromEntries(WS.map((w) => [w, at(v, +w)])) as Record<W, number>;
  return { px, fam: x.fam, w: x.w, lh: x.lh, tr: x.tr, up: x.upper,
    acc: acc && { ...acc, px: Object.fromEntries(WS.map((w) => [w, Math.round(px[w] * ACCENT_RULE.factor * 10) / 10])) as Record<W, number>, tr: ACCENT_RULE.tr, lh: String(ACCENT_RULE.lh) } };
}

const missing: string[] = [];
const groups: Group[] = COMPONENTS.map((c) => ({
  id: c.id, name: c.name, problem: c.problem, fix: c.fix,
  rows: c.picks.flatMap((p) => {
    for (const v of roles.find((r) => r.role === p.role)?.variants ?? []) {
      if (p.d && v.d !== p.d) continue;
      const e = v.ex.find((x) => x.cls === p.cls && (!p.page || x.page === p.page) && (!p.text || x.text.startsWith(p.text)));
      if (!e) continue;
      const today: Style = { px: { "1440": v.d, "768": v.t ?? null, "390": v.m }, fam: fam(v.fam), w: v.w, lh: v.lh, tr: v.tr, up: v.up };
      return [{ where: e.page, cls: e.cls, text: e.text, note: p.note, today, fixed: fixed(p.to), to: p.to }];
    }
    missing.push(`${c.id}: ${p.cls}`);
    return [];
  }),
}));

// the Kepler accent: the heading it sits in and the word, measured, against the rule
type KU = { page: string; ptext: string; atext: string; kind: string; tr: number; lh: number | string; sizes: Record<string, { a: number; p: number }> };
const kUses = (kepler.uses as KU[]).filter((u) => u.kind === "accent");
const pFam = (page: string) => (page === "/community" ? 400 : 500);
groups.push({
  id: "kepler", name: "Kepler accent", problem: "The accent word is 1.18, 1.24, 1.3 or 1.37 times its heading, with three trackings and three line heights.",
  fix: "One .accent rule: 1.18em of whatever heading it sits in.",
  rows: KEPLER_PICKS.flatMap((k) => {
    const u = kUses.find((x) => x.page === k.page && x.atext === k.word);
    if (!u) { missing.push(`kepler: ${k.word}`); return []; }
    const word = u.atext === "bydesign" ? "by design" : u.atext;
    const i = u.ptext.indexOf(u.atext);
    const before = (i > 0 ? u.ptext.slice(0, i) : u.ptext.split(" ").slice(0, 3).join(" ")).trim().split(" ").slice(-3).join(" ");
    const p = (w: W) => u.sizes[w]?.p ?? null, a = (w: W) => u.sizes[w]?.a;
    const today: Style = { px: { "1440": p("1440"), "768": p("768"), "390": p("390") }, fam: "book", w: pFam(u.page), lh: 1, tr: -0.03,
      acc: { before, word, px: { "1440": a("1440"), "768": a("768"), "390": a("390") } as Partial<Record<W, number>>, tr: u.tr, lh: String(u.lh) } };
    const f = fixed(k.to, { before, word });
    return [{ where: u.page, cls: "accent", text: `${before} ${word}`, today: { ...today, fam: f.fam, w: today.w, lh: f.lh, tr: f.tr }, fixed: f, to: `${k.to} + .accent` }];
  }),
});
if (missing.length) console.warn("[design-system/compare] picks not found:", missing.join(", "));

function Section({ id, n, title, lede, children }: { id: string; n: string; title: ReactNode; lede?: ReactNode; children: ReactNode }) {
  return (
    <section className="ds-sec" id={id} aria-labelledby={`${id}-h`}>
      <div className="ds-sec__head"><span className="ds-eyebrow">{n}</span><h2 id={`${id}-h`}>{title}</h2>{lede && <p className="ds-lede">{lede}</p>}</div>
      {children}
    </section>
  );
}

export function Compare() {
  const copies = groups.reduce((n, g) => n + g.rows.length, 0);
  return (
    <div className="ds">
      <nav className="ds-nav" aria-label="Sections">
        <DsSwitch current="compare" />
        {groups.map((g) => <a key={g.id} href={`#${g.id}`}>{g.name}</a>)}
      </nav>
      <main className="ds-main">
        <header className="ds-hero" id="summary">
          <span className="ds-eyebrow">Design system · before / after</span>
          <h1>Same job, <em>{copies}</em> copies, one fix each.</h1>
          <p className="ds-lede">The components whose type breaks today, every copy as the browser measured it on its page, next to the same words in the
            proposed role. Switch the width to see where they drift on tablets and phones. The left side is rebuilt from the measured styles; nothing on the
            site has changed.</p>
        </header>
        <Section id="grid" n="01" title="Before and after" lede="Each row is one page's copy. On the left, the size, face, weight, line height and tracking it has today; on the right, what the proposal gives it. Anything marked is what changes.">
          <CompareView groups={groups} />
        </Section>
      </main>
      <CloseScene sub="Each of these becomes one component reading one role." primary={{ label: "See the proposal", href: "/design-system/proposed" }}
        secondary={{ label: "Back to today", href: "/design-system" }} ruled />
    </div>
  );
}
