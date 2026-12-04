import type { CSSProperties, ReactNode } from "react";
import audit from "./data/type-audit.json";
import tokens from "./data/token-audit.json";
import { ACCENT, at, FAM_CSS, FAM_NAME, PROPOSAL, TOKENS } from "./scale";
import { TypeAudit } from "./TypeAudit";
import { KeplerAudit } from "./KeplerAudit";
import { DsSwitch } from "./DsSwitch";
import { Gallery } from "./Gallery";
import { CloseScene } from "@/components/shared/CloseScene";
import "./design-system.css";

// /design-system: the site's design system as it is (tokens, every text style the nav's pages render, the components) and the draft we will
// correct here before changing any page. Not linked, not indexed. Data: ./data (scripts/design-system-audit.mjs regenerates it).

const COLOURS: { name: string; v: string; note: string; dark?: boolean }[] = [
  { name: "--color-surface", v: "#f5f5f5", note: "Paper" },
  { name: "--color-surface-2", v: "#ececec", note: "Panel" },
  { name: "--color-ink", v: "#262626", note: "The dark (bands, Lawrence's text)", dark: true },
  { name: "--ink", v: "#1c1917", note: "Text on paper (versions.css)", dark: true },
  { name: "--color-muted", v: "#6c675f", note: "Warm grey", dark: true },
  { name: "--color-green", v: "#00dc8d", note: "Brand green" },
  { name: "--color-green-text", v: "#1f6b45", note: "Green as text", dark: true },
  { name: "--color-on-dark", v: "#f5f4f1", note: "Text on dark" },
];
const SPACE = [4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192];

type V = { d: number | null; n: number };
const roles = audit.roles as { role: string; variants: V[] }[];
const distinct = (r: string) => new Set(roles.find((x) => x.role === r)?.variants.map((v) => v.d)).size;
const allDesktop = new Set(roles.flatMap((r) => r.variants.map((v) => v.d)).filter((d) => d != null)).size;
const decl = tokens.dirs.reduce((a, d) => ({ total: a.total + d.total, global: a.global + d.global, literal: a.literal + d.literal }), { total: 0, global: 0, literal: 0 });
const conflicts = tokens.tokens.filter((t) => t.values > 1);

function Section({ id, n, title, lede, children }: { id: string; n: string; title: ReactNode; lede?: ReactNode; children: ReactNode }) {
  return (
    <section className="ds-sec" id={id} aria-labelledby={`${id}-h`}>
      <div className="ds-sec__head">
        <span className="ds-eyebrow">{n}</span>
        <h2 id={`${id}-h`}>{title}</h2>
        {lede && <p className="ds-lede">{lede}</p>}
      </div>
      {children}
    </section>
  );
}

export function DesignSystem() {
  return (
    <div className="ds">
      <nav className="ds-nav" aria-label="Sections">
        <DsSwitch current="today" />
        <a href="#summary">Summary</a><a href="#foundations">Foundations</a><a href="#scale">Type tokens</a><a href="#audit">Type audit</a><a href="#kepler">Kepler accent</a>
        <a href="#hardcoded">Hard-coded</a><a href="#proposal">Proposed scale</a><a href="#components">Components</a>
      </nav>

      <main className="ds-main">
        <header className="ds-hero" id="summary">
          <span className="ds-eyebrow">Design system · draft · measured {audit.measured}</span>
          <h1>The site uses <em>{allDesktop}</em> font sizes. The proposal uses nine.</h1>
          <p className="ds-lede">Every text style on the {audit.pages.length} pages linked from the menu, measured in the browser at 1440, 768 and 390 px (desktop, tablet, phone), next to the tokens
            we already have and a draft scale to correct here. Nothing on the site changes until this page is agreed.</p>
          <dl className="ds-figs">
            <div><dt>H1 sizes</dt><dd>{distinct("h1")}</dd></div>
            <div><dt>H2 sizes</dt><dd>{distinct("h2")}</dd></div>
            <div><dt>H3 sizes</dt><dd>{distinct("h3")}</dd></div>
            <div><dt>Display text, not headings</dt><dd>{distinct("display")}</dd></div>
            <div><dt>font-size rules on a global token</dt><dd>{Math.round((decl.global / decl.total) * 100)}<small>%</small></dd><p>{decl.global} of {decl.total}; {decl.literal} hard-coded</p></div>
            <div><dt>Local tokens with two values</dt><dd>{conflicts.length}</dd></div>
          </dl>
        </header>

        <Section id="foundations" n="01" title="Foundations" lede="Colour, faces, spacing and radius as styles/tokens.css and styles/fonts.ts define them today.">
          <h3 className="ds-h3">Colour</h3>
          <ul className="ds-swatches">
            {COLOURS.map((c) => (
              <li key={c.name}><span className="ds-swatch" style={{ background: `var(${c.name})` }} /><code>{c.name}</code><span className="ds-meta">{c.v} · {c.note}</span></li>
            ))}
          </ul>
          <h3 className="ds-h3">Faces</h3>
          <div className="ds-faces">
            {(Object.keys(FAM_CSS) as (keyof typeof FAM_CSS)[]).map((f) => (
              <figure key={f} className="ds-face">
                <span style={{ fontFamily: FAM_CSS[f], fontStyle: f === "kepler" ? "italic" : "normal" }}>Aa</span>
                <figcaption><b>{FAM_NAME[f]}</b><span className="ds-meta">{f === "book" ? "Headings (h1–h3), header, buttons" : f === "regular" ? "Body, labels, cards (500 is drawn with Regular)" : f === "kepler" ? "The accent word in headings" : "Code, indexes, data"}</span></figcaption>
              </figure>
            ))}
          </div>
          <div className="ds-cols">
            <div>
              <h3 className="ds-h3">Spacing (--space-1 … 11)</h3>
              <ul className="ds-space">{SPACE.map((s, i) => <li key={s}><span style={{ width: s }} /><code>--space-{i + 1}</code><span className="ds-meta">{s}px</span></li>)}</ul>
            </div>
            <div>
              <h3 className="ds-h3">Radius</h3>
              <ul className="ds-radius">{[["sm", 4], ["md", 8], ["lg", 16], ["pill", 999]].map(([n, r]) => <li key={n}><span style={{ borderRadius: +r }} /><code>{n === "pill" ? "999px (buttons)" : `--radius-${n}`}</code><span className="ds-meta">{r === 999 ? "pill" : `${r}px`}</span></li>)}</ul>
            </div>
          </div>
        </Section>

        <Section id="scale" n="02" title="Type tokens today" lede={<>The scale in styles/tokens.css, each line set in its own token. The sizes are fluid: the figures show 1920 / 1440 / 768 / 390 px. Only <b>{decl.global}</b> font-size rules on the nav&apos;s pages read one of these.</>}>
          <div className="ds-scroll">
            <table className="ds-table ds-table--tokens">
              <thead><tr><th>Token</th><th>Specimen</th><th>1920</th><th>1440</th><th>768</th><th>390</th><th>Meant for</th></tr></thead>
              <tbody>{TOKENS.map((t) => (
                <tr key={t.name}><td><code>{t.name}</code></td><td className="ds-spec"><span style={{ fontSize: `var(${t.name})`, fontFamily: FAM_CSS.book, lineHeight: 1.1 } as CSSProperties}>Own your world</span></td>
                  <td className="ds-num">{at(t.value, 1920)}</td><td className="ds-num">{at(t.value, 1440)}</td><td className="ds-num">{at(t.value, 768)}</td><td className="ds-num">{at(t.value, 390)}</td><td>{t.use}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </Section>

        <Section id="audit" n="03" title="Every text style, measured" lede="Grouped by job. A style is a distinct size, face, weight and tracking; “off scale” means no global token gives that size at all three widths. Click a page to open it; pick a page to see only its styles.">
          <TypeAudit />
        </Section>

        <Section id="kepler" n="04" title={<>The <em>Kepler</em> accent</>} lede="The Kepler word in the headings, measured against the heading it sits in on every page, and the CSS that sets it. It should be one rule; today each page writes its own.">
          <KeplerAudit />
        </Section>

        <Section id="hardcoded" n="05" title="Where the sizes come from" lede={<>{decl.total} font-size rules in the files the nav&apos;s pages load. Most read a token the component declares for itself (<code>--t-h3</code>, <code>--t-small</code> …) instead of the global one, so the same name can mean two sizes.</>}>
          <div className="ds-scroll">
            <table className="ds-table">
              <thead><tr><th>Area (src/components/…)</th><th>Rules</th><th>Global token</th><th>Local token</th><th>Hard-coded</th><th>em / inherit</th><th></th></tr></thead>
              <tbody>{tokens.dirs.map((d) => (
                <tr key={d.group}><td><code>{d.group}</code></td><td className="ds-num">{d.total}</td><td className="ds-num">{d.global}</td><td className="ds-num">{d.local}</td><td className="ds-num">{d.literal}</td><td className="ds-num">{d.relative}</td>
                  <td><span className="ds-stack" aria-hidden="true"><i style={{ flex: d.global, background: "var(--green)" }} /><i style={{ flex: d.local, background: "var(--ink-2)" }} /><i style={{ flex: d.literal, background: "#d0473a" }} /><i style={{ flex: d.relative, background: "var(--line)" }} /></span></td></tr>
              ))}</tbody>
            </table>
          </div>
          <p className="ds-legend"><span><i style={{ background: "var(--green)" }} />global token</span><span><i style={{ background: "var(--ink-2)" }} />local token</span><span><i style={{ background: "#d0473a" }} />hard-coded px / rem / clamp</span><span><i style={{ background: "var(--line)" }} />em / inherit</span></p>

          <div className="ds-cols">
            <div>
              <h3 className="ds-h3">Same name, different size</h3>
              <ul className="ds-list">{conflicts.map((t) => (
                <li key={t.name}><code>{t.name}</code>{t.defs.map((d) => <div key={d.at} className="ds-meta"><span className="ds-num">{at(d.v, 1440)} / {at(d.v, 768)} / {at(d.v, 390)} px</span> · {d.at}</div>)}</li>
              ))}</ul>
            </div>
            <div>
              <h3 className="ds-h3">Hard-coded values, most used</h3>
              <ul className="ds-chips">{tokens.literals.slice(0, 30).map((l) => <li key={l.v}><code>{l.v}</code> <span className="ds-meta">×{l.n}</span></li>)}</ul>
              <p className="ds-meta">{tokens.literals.length} distinct hard-coded values in all.</p>
            </div>
          </div>
        </Section>

        <Section id="proposal" n="06" title="Proposed scale (draft)" lede={<>Thirteen steps, one per job, plus the Kepler accent. Most already exist as global tokens; the new ones are <code>--type-display</code>, <code>--type-h4</code> (as used) and <code>--type-stat</code>. Correct sizes, faces and names here first.</>}>
          <p className="ds-callout">The first draft, kept for reference. The research-based version, nine fluid steps and thirteen roles shown live at each width, is on <a href="/design-system/proposed">Proposal applied</a>.</p>
          <ol className="ds-steps">
            {PROPOSAL.map((s) => (
              <li key={s.name} className="ds-step">
                <div className="ds-step__spec" style={{ fontFamily: FAM_CSS[s.fam], fontSize: s.value, fontWeight: s.weight, letterSpacing: s.tracking, lineHeight: s.lh, textTransform: s.upper ? "uppercase" : "none" }}>{s.sample}</div>
                <div className="ds-step__meta">
                  <code>{s.name}</code>{s.existing && <span className="ds-meta"> = {s.existing}</span>}
                  <p><b>{s.job}</b></p>
                  <p className="ds-meta"><span className="ds-num">{at(s.value, 1920)} / {at(s.value, 1440)} / {at(s.value, 768)} / {at(s.value, 390)} px</span> · {FAM_NAME[s.fam]} {s.weight} · {s.tracking} · LH {s.lh}</p>
                  <p className="ds-meta">Replaces: {s.absorbs}</p>
                </div>
              </li>
            ))}
            <li className="ds-step">
              <div className="ds-step__spec" style={{ fontFamily: FAM_CSS.book, fontSize: "var(--text-h2)", fontWeight: 500, letterSpacing: "-0.025em", lineHeight: 1.04 }}>
                Built for <span style={{ fontFamily: FAM_CSS.kepler, fontStyle: "italic", fontSize: ACCENT.value }}>you</span>
              </div>
              <div className="ds-step__meta"><code>{ACCENT.name}</code><p><b>The accent word</b></p><p className="ds-meta">{ACCENT.note} Measured today: {distinct("accent")} sizes.</p></div>
            </li>
          </ol>
        </Section>

        <Section id="components" n="07" title="Components" lede="The site's real components, imported as they are: fix one here and every page that uses it changes. Below each: where it lives, its props, the pages that use it, and the patterns that repeat and should become one component.">
          <Gallery />
        </Section>
      </main>
      <CloseScene sub="One system for every page: agree the scale here, then move the pages onto it." primary={{ label: "Back to the summary", href: "#summary" }}
        secondary={{ label: "Open the type audit", href: "#audit" }} ruled />
    </div>
  );
}
