"use client";
// near.org/community, version X · MVP (the design review of Nov 19, 2026): C ("Editorial") made more typographic. Mostly copy, one drawing in the hero's right half, no
// eyebrows, no decorative numerals, no ruled grid near the header (the homepage's grid frames the figures, the channels and the ways), no photos. The sections, in the doc's order:
//   1 the hero: the H1 (Montreal Book, its Kepler word, the green square) with the subhead and the two actions on the left; on the right the paper tree
//     that releases into a flock as the page scrolls (./FlockHero.tsx, the approved "Flock II / Slipstream" handoff, D499; it replaced the isometric bridges,
//     ./HeroWeb.tsx, kept but unused). The copy is still from the first frame (no word rise) and lifts away with the first scroll;
//   2 the community in four figures, set large on the paper: they rise into view under the departing flock (the hero's track overlaps them), so they
//     carry no reveal or count of their own;
//   3 events: the heading and its links held on the left, the gatherings as a list of dates on the right (date, title, city, kind);
//   4 the Legion: the dark band. Its heading, its statement set large and wiped from faint to paper as it is read, the members line and the action;
//   5 socials: the channels with the site's dot icons (the homepage's hand, ../../v3/header/icons.ts), at a size that reads;
//   6 ways to get involved: four short ways, each with a dot icon (drawn as it arrives, redrawn on hover);
//   (a slot for the homepage section Lawrence is building: renders nothing yet)
//   7 the FAQ: a quiet accordion (<details>), the answers tagged as samples;
//   8 the close: the homepage's scene (shared/CloseScene), set after this component in the route (app/(site)/community-x/page.tsx).
// Copy and links: ../content.ts (the doc, verbatim; [[TBD]] there).
import { useRef } from "react";
import { useScrollMotion } from "@/lib/motion/scroll";
import { Button, CardRow, DarkBand, Faq, FeatureCard, LinkCard, SectionHead, Spacer, TextLink } from "@/components/ui";
import { EVENTS, EVENTS_HEAD, LUMA, type Event, FAQ, HERO, LEGION, SOCIALS, SOCIALS_HEAD, STATS, WAYS, WAYS_HEAD } from "../content";
import { Acc, Ext, NewTab, WipeWords } from "./parts";
import { mount } from "./motion";
import LegionBadge from "./LegionBadge";
import "./community-x.css";
import { FlockHero } from "./FlockHero";

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const isExt = (href: string) => /^https?:/.test(href);

// the channels drawn with the site's dot icons (public/nav/icons); the ones the set has no icon for are listed after them as plain links
const ICON: Record<string, string> = { x: "x", discord: "discord", telegram: "telegram", github: "github", reddit: "reddit", youtube: "youtube", linkedin: "linkedin", instagram: "instagram", tiktok: "tiktok" };
const iconOf = (s: (typeof SOCIALS)[number]) => ICON[s.icon ?? s.key];
const WITH_ICON = SOCIALS.filter(iconOf);
const ALSO = SOCIALS.filter((s) => !iconOf(s));
// the ways to get involved, each with a dot icon (public/nav/icons): drawn as it arrives and again when its cell is hovered
const WAY_ICON: Record<string, string> = { host: "calendar", campus: "campus", code: "code", content: "create" };

/** `events`: the Luma calendar (its next events, and its latest past ones when the next are few); null or left out, the page's placeholder listing */
export function CommunityX({ events = null }: { events?: { upcoming: Event[]; past: Event[] } | null }) {
  const upcoming = events ? events.upcoming : EVENTS, past = events?.past ?? [];
  // one event: the date, the title, then the place and the kind
  const row = (e: Event, i: number) => {
    const [mon, day] = e.date.split(" ");
    return (
      <li key={e.href + e.title} className="cmx-ev__i" data-rv="" style={{ ["--rv" as string]: i % 3 }}>
        <a className="cmx-ev__a" href={e.href} {...ext}>
          <time className="cmx-ev__d" dateTime={e.dateIso}><span className="cmx-ev__mon">{mon}</span> <span className="cmx-ev__day">{day}</span></time>
          <span className="cmx-ev__main">
            <span className="cmx-ev__t">{e.title}</span>
            <span className="cmx-ev__m">{[e.city, e.kind].filter(Boolean).join(" · ")}</span>
          </span>
          <Ext className="cmx-ext cmx-ev__go" /><NewTab />
        </a>
      </li>
    );
  };
  const ref = useRef<HTMLDivElement>(null);
  useScrollMotion(ref, mount);

  return (
    <div ref={ref} className="cmx">
      {/* ───────────── 1 · hero (PageHero inside the flight's track): the line, the subhead and the actions; the tree and the flock beside them */}
      <FlockHero id="cmx-h1" title={HERO.h1} accent="web" square lede={HERO.sub}
        primary={{ label: HERO.primary.label, href: HERO.primary.href }} secondary={{ label: HERO.secondary.label, href: HERO.secondary.href }} />

      {/* ───────────── 2 · the community in four figures */}
      <section className="cmx-sec cmx-stats" aria-labelledby="cmx-stats-t">
        <h2 id="cmx-stats-t" className="sr-only">The community in numbers</h2>
        <ul className="cmx-grid cmx-stats__row">
          {STATS.map((s) => (
            <li key={s.label} className="cmx-cell">
              <div className="cmx-stat">
                <p className="cmx-stat__v">{s.value}</p>
                <p className="cmx-stat__l">{s.label}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ───────────── 3 · events: the system's SectionHead (aside): the head held on the left, the dates on the right */}
      <section className="cmx-sec cmx-events" id="events" aria-labelledby="cmx-events-t">
        <SectionHead layout="aside" id="cmx-events-t" title={EVENTS_HEAD.h} accent="meets" lede={EVENTS_HEAD.sub}
          actions={<>
            <Button href={EVENTS_HEAD.cta.href} external variant="secondary">{EVENTS_HEAD.cta.label}<NewTab /></Button>
            <TextLink href={EVENTS_HEAD.host.href} external>{EVENTS_HEAD.host.label}<NewTab /></TextLink>
          </>}>
          {upcoming.length > 0 ? <ol className="cmx-ev">{upcoming.map(row)}</ol> : (
            <p className="cmx-ev__none" data-rv="">No upcoming events right now. <a href={LUMA} {...ext}>Follow the calendar on Luma</a> to hear about the next one.<NewTab /></p>
          )}
          {past.length > 0 && <>
            <p className="cmx-ev__past-h" data-rv="">Past events</p>
            <ol className="cmx-ev cmx-ev--past">{past.map(row)}</ol>
          </>}
        </SectionHead>
      </section>

      {/* ───────────── 4 · the Legion: the system's DarkBand, its statement wiped from faint to paper */}
      <DarkBand id="legion" labelledBy="cmx-legion-t" className="cmx-legion">
        <div className="cmx-legion__in">
          <LegionBadge className="cmx-legion__badge" />
          <h2 id="cmx-legion-t" className="cmx-legion__h" data-rise=""><Acc t={LEGION.h} a="Legion" sq /></h2>
          <p className="cmx-legion__sub" data-rv="">{LEGION.sub}</p>
          <p className="cmx-legion__body" data-wipe=""><WipeWords text={LEGION.body} /></p>
          <p className="cmx-legion__support" data-rv="">{LEGION.support}</p>
          <div className="cmx-legion__foot" data-rv="">
            <p className="cmx-legion__stat">{LEGION.stat.line}</p>
            <Button href={LEGION.cta.href}>{LEGION.cta.label}</Button>
          </div>
        </div>
      </DarkBand>

      {/* ───────────── 5 · socials: the channels, each with its dot icon */}
      <section className="cmx-sec cmx-socials" id="socials" aria-labelledby="cmx-socials-t">
        <SectionHead id="cmx-socials-t" title={SOCIALS_HEAD.h} lede={SOCIALS_HEAD.sub} />
        {/* the channels: the shared LinkCard (components/ui), four to a row on the system grid */}
        <CardRow cols={4} label="NEAR on social" className="cmx-ch">
          {WITH_ICON.map((s) => (
            <LinkCard key={s.key} icon={<i data-icon={iconOf(s)} />} title={s.name} body={s.line} cta={s.cta} href={s.href} external />
          ))}
        </CardRow>
        {ALSO.length > 0 && (
          <p className="cmx-also" data-rv="">
            <span>Also on</span>
            {ALSO.map((s) => (
              <TextLink key={s.key} href={s.href} external>{s.name}<NewTab /></TextLink>
            ))}
          </p>
        )}
      </section>

      {/* ───────────── 6 · ways to get involved: four short ways, each with its dot icon */}
      <section className="cmx-sec cmx-ways" id="get-involved" aria-labelledby="cmx-ways-t">
        <Spacer size="lg" />
        <SectionHead id="cmx-ways-t" title={WAYS_HEAD.h} />
        {/* the shared FeatureCard (components/ui) on the system grid; a way without a link yet shows none */}
        <CardRow label={WAYS_HEAD.h} className="cmx-ways__list">
          {WAYS.map((w) => (
            <FeatureCard key={w.key} size="lg" icon={WAY_ICON[w.key] ? <i data-icon={WAY_ICON[w.key]} /> : undefined} title={w.t} body={w.b}
              link={w.href ? { label: w.cta, href: w.href, external: isExt(w.href) } : undefined} />
          ))}
        </CardRow>
      </section>

      {/* [[TBD: section from the homepage (Lawrence)]] */}

      {/* ───────────── 7 · the FAQ: a quiet accordion beside its heading (SectionHead aside) */}
      <section className="cmx-sec cmx-faq" id="faq" aria-labelledby="cmx-faq-t">
        <Spacer size="lg" />
        <SectionHead layout="aside" id="cmx-faq-t" title="Frequently asked questions"><Faq items={FAQ} name="cmx-faq" /></SectionHead>
      </section>
    </div>
  );
}
