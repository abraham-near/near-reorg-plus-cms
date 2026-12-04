import type { ReactNode } from "react";
import { Accent, Card, CardRow, Cell, DarkBand, Eyebrow, Faq, PageHero, Row, SectionHead, Spacer, Stat, StatRow, Statement, Steps, Tabs } from "@/components/ui";
import { HeroIso } from "@/components/history/x/HeroIso";
import { FAQ, HERO as COMMUNITY_HERO, STATS, WAYS } from "@/components/community/content";
import { NIGHTSHADE, PRIVATE_SHARD, PROOF, RESHARDING } from "@/components/protocol/content";
import { DsSwitch } from "../DsSwitch";
import { INVENTORY, PRINCIPLES } from "./inventory";
import { CloseScene } from "@/components/shared/CloseScene";
import "../design-system.css";

// /design-system/components: the shared components (components/ui), built once from the patterns the site repeats most and shown here with the
// site's own copy (community/content.ts, protocol/content.ts). No page uses them yet; they replace the copies once they are agreed here.

function Section({ id, n, title, lede, children }: { id: string; n: string; title: ReactNode; lede?: ReactNode; children: ReactNode }) {
  return (
    <section className="ds-sec" id={id} aria-labelledby={`${id}-h`}>
      <div className="ds-sec__head"><span className="ds-eyebrow">{n}</span><h2 id={`${id}-h`}>{title}</h2>{lede && <p className="ds-lede">{lede}</p>}</div>
      {children}
    </section>
  );
}

const byId = Object.fromEntries(INVENTORY.map((e) => [e.id, e]));

/** one component: what it is, what it replaces, its props, the live demo and how to use it */
function Spec({ id, children, dark }: { id: string; children: ReactNode; dark?: boolean }) {
  const e = byId[id], rank = INVENTORY.indexOf(e) + 1;
  return (
    <article className="lib-c" id={`c-${id}`} aria-labelledby={`c-${id}-h`}>
      <header className="lib-c__head">
        <div>
          <span className="ds-eyebrow">#{rank} · {e.copies} copies on {e.pages} pages</span>
          <h3 id={`c-${id}-h`}>{e.name} <code>&lt;{e.component.split(" · ")[0]}&gt;</code></h3>
          <p className="ds-meta"><code>src/components/{e.file}</code> · replaces {e.replaces}</p>
        </div>
      </header>
      <div className={`lib-stage${dark ? " lib-stage--dark" : ""}`}>{children}</div>
      <div className="ds-cols lib-c__doc">
        <div className="ds-scroll">
          <table className="ds-table lib-props">
            <thead><tr><th>Prop</th><th>Type</th><th>What it does</th></tr></thead>
            <tbody>{e.props.map(([n, t, d]) => <tr key={n}><td><code>{n}</code></td><td><code>{t}</code></td><td className="ds-meta">{d}</td></tr>)}</tbody>
          </table>
        </div>
        <pre className="ds-code"><code>{e.usage}</code></pre>
      </div>
    </article>
  );
}

const steps = [
  { kicker: "Scalable sharding", title: NIGHTSHADE.h, sub: NIGHTSHADE.sub, body: NIGHTSHADE.body },
  { kicker: "Scalable sharding", title: RESHARDING.h, sub: RESHARDING.sub, body: RESHARDING.body },
  { kicker: "Confidential execution", title: PRIVATE_SHARD.h, sub: PRIVATE_SHARD.sub, body: PRIVATE_SHARD.body },
];

export function Library() {
  const copies = INVENTORY.reduce((n, e) => n + e.copies, 0);
  return (
    <div className="ds">
      <nav className="ds-nav" aria-label="Sections">
        <DsSwitch current="components" />
        <a href="#ranking">Most repeated</a><a href="#principles">How they are built</a>
        {INVENTORY.map((e) => <a key={e.id} href={`#c-${e.id}`}>{e.name}</a>)}
      </nav>
      <main className="ds-main">
        <header className="ds-hero" id="summary">
          <span className="ds-eyebrow">Design system · components · not on the pages yet</span>
          <h1><em>{copies}</em> copies, rebuilt as {INVENTORY.length} components.</h1>
          <p className="ds-lede">The pieces the site redraws on page after page, each built once in components/ui, on the type scale and the global tokens,
            and shown here with the site&apos;s own copy. The pages still use their copies: these replace them once they are agreed here.</p>
          <dl className="ds-figs">
            <div><dt>Patterns</dt><dd>{INVENTORY.length}</dd></div>
            <div><dt>Copies on the site</dt><dd>{copies}</dd></div>
            <div><dt>Client components</dt><dd>1</dd><p>Tabs; the rest render on the server</p></div>
            <div><dt>Font sizes set in components</dt><dd>0</dd><p>every one is a role</p></div>
          </dl>
        </header>

        <Section id="ranking" n="01" title="Most repeated" lede="Counted in the code of the menu's pages: how many separate copies of the same piece exist, and on how many pages. Ordered by copies.">
          <div className="ds-scroll">
            <table className="ds-table">
              <thead><tr><th>#</th><th>Pattern</th><th>Copies</th><th>Pages</th><th>Component</th><th>Replaces</th></tr></thead>
              <tbody>{INVENTORY.map((e, i) => (
                <tr key={e.id}>
                  <td className="ds-num">{i + 1}</td><td><a href={`#c-${e.id}`}><b>{e.name}</b></a></td>
                  <td className="ds-num">{e.copies}</td><td className="ds-num">{e.pages}</td>
                  <td><code>{e.component}</code></td><td className="ds-meta">{e.replaces}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
          <p className="ds-meta lib-note">Already shared and not rebuilt here: Button and TextLink (components/ui), CloseScene (shared), Go deeper (protocol/b/parts Deeper).</p>
        </Section>

        <Section id="principles" n="02" title="How they are built" lede="The rules every component here follows, so they drop into any page and change in one place.">
          <ol className="lib-principles">{PRINCIPLES.map(([t, d]) => <li key={t}><b>{t}</b><p className="ds-meta">{d}</p></li>)}</ol>
        </Section>

        <Section id="library" n="03" title="The components" lede="Each live, with the site's real copy, its props and how a page would use it.">
          <div className="lib-list">
            <Spec id="hero">
              <PageHero id="demo-hero" title={COMMUNITY_HERO.h1} accent="web" square lede={COMMUNITY_HERO.sub} primary={COMMUNITY_HERO.primary} secondary={COMMUNITY_HERO.secondary} art={<HeroIso />} />
            </Spec>
            <Spec id="card">
              <CardRow items={WAYS.slice(0, 4).map((w) => ({ title: w.t, body: w.b, link: w.href ? { label: w.cta, href: w.href, external: true } : undefined }))} />
              <Spacer size="sm" />
              <Row cols={2}><Cell><Card size="lg" kicker="NEAR Intents" title="The settlement asset" body="Every intent settles in NEAR, so usage turns into demand for the token." link={{ label: "How it works", href: "#c-card" }} /></Cell>
                <Cell><Card size="lg" kicker="NEAR AI" title="Confidential inference" body="Staked NEAR pays for private compute, so intelligence runs on the token itself." /></Cell></Row>
            </Spec>
            <Spec id="section">
              <SectionHead id="demo-sec" title="Where the community meets" accent="meets" lede="Hackathons, meetups, and builder nights happening around the world." />
              <Spacer size="sm" />
              <SectionHead id="demo-sec2" layout="stack" eyebrow="Protocol" title="Built for AI scale from day one" accent="day one" lede="A machine-speed economy needs three properties at once. NEAR ships all three today." />
            </Spec>
            <Spec id="accent">
              <p className="t-h1 lib-flush"><Accent text="NEAR is private by design" accent="by design" square /></p>
              <p className="t-h2 lib-flush"><Accent text="Real usage, real revenue" accent="revenue" /></p>
              <p className="t-h3 lib-flush"><Accent text="Own your data." accent="data." /></p>
            </Spec>
            <Spec id="eyebrow">
              <div className="lib-row"><Eyebrow>On this page</Eyebrow><Eyebrow tone="ink">Protocol</Eyebrow><Eyebrow index="01" tone="green">Scalable sharding</Eyebrow><Eyebrow dot tone="ink">Live</Eyebrow></div>
            </Spec>
            <Spec id="stat">
              <StatRow items={STATS.map((s) => ({ value: s.value, caption: s.label }))} />
              <Spacer size="sm" />
              <StatRow size="proof" items={PROOF.slice(2, 7).map((p) => { const [v, u] = p.value.split(" "); return { value: v, unit: u, caption: p.label }; })} />
              <Spacer size="sm" />
              <Row cols="5fr 7fr"><Cell><Stat size="hero" value="$11.61M" unit="USD" caption="NEAR is earning revenue, in real time." note="Sample figure" /></Cell><Cell /></Row>
            </Spec>
            <Spec id="statement">
              <Statement text="AI is the frontend. Blockchain is the backend. NEAR is the full stack." accent="full stack." />
              <div style={{ height: 40 }} />
              <Statement size="xl" text="Before the world knew what it needed, NEAR was already building it" accent="building" />
            </Spec>
            <Spec id="grid">
              <Row cols="7fr 5fr"><Cell><Eyebrow>Cell · 7fr</Eyebrow></Cell><Cell><Eyebrow>Cell · 5fr</Eyebrow></Cell></Row>
              <Row cols={3}><Cell><Eyebrow>1 / 3</Eyebrow></Cell><Cell><Eyebrow>2 / 3</Eyebrow></Cell><Cell><Eyebrow>3 / 3</Eyebrow></Cell></Row>
              <Spacer />
            </Spec>
            <Spec id="dark" dark>
              <DarkBand labelledBy="demo-dark-h">
                <SectionHead id="demo-dark-h" title="Join the Legion" accent="Legion" lede="The people building NEAR, everywhere." />
                <StatRow items={STATS.slice(0, 3).map((s) => ({ value: s.value, caption: s.label }))} />
              </DarkBand>
            </Spec>
            <Spec id="steps">
              <Steps art={<HeroIso />} steps={steps} />
            </Spec>
            <Spec id="faq">
              <Faq items={FAQ.slice(0, 5)} openFirst name="demo-faq" />
              <p className="ds-meta lib-note">The answers are the community page&apos;s placeholders (content.ts marks them sample).</p>
            </Spec>
            <Spec id="tabs">
              <Tabs label="Post type (title tabs)" variant="title" items={[{ id: "all", label: "All" }, { id: "blog", label: "Blog" }, { id: "press", label: "Press" }, { id: "watch", label: "Watch" }]} />
              <div style={{ height: 24 }} />
              <Tabs label="Topic (chips)" items={[{ id: "ai", label: "NEAR AI", count: 8 }, { id: "intents", label: "NEAR Intents", count: 6 }, { id: "privacy", label: "Privacy", count: 4 }, { id: "agents", label: "Agents", count: 3 }]} />
            </Spec>
          </div>
        </Section>
      </main>
      <CloseScene sub="Agree them here, then each page swaps its copy for the component." primary={{ label: "See the scale", href: "/design-system/proposed" }}
        secondary={{ label: "Most repeated", href: "#ranking" }} ruled />
    </div>
  );
}
