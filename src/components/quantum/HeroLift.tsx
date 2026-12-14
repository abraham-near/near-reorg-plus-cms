"use client";
// Quantum Security's hero (D498, 2026-12-13): the approved "Lift" handoff (04_references/raw/2026-12-13-quantum-lift-handoff), in place of the
// lattice behind its glass shield (./HeroLattice.tsx, kept but unused). The handoff's own element draws (<near-quantum>, ./lift/near-quantum.js,
// built by scripts/quantum-lift-build.mjs): a porcelain account base with an emerald signing key, a floating lattice whose two planes rise in, and a
// glass path stepping between its levels, the key changing every five seconds. Scrolling inks it (porcelain and glass to flat linework), then lifts
// the key off its seat; every step reverses while signing time runs on. The page renders the copy (children, on the server); this adds the track,
// the art and the pause control.
// - Wide screens: the hero is the track (data-quantum-track: the stage plus 77svh of scroll, the handoff's 177svh) and its one-screen stage the
//   sticky stage (data-quantum-stage; copy left, art right). Stacked (phones, portrait tablets; critic v01): the copy scrolls away in page flow and
//   only the art pins, centred on the screen: its frame is the track and its pin the stage, so the ink starts the moment the art pins.
// - Until the element is defined the box is empty (the entrance starts from nothing); without scripts, and under reduced motion, the finished still
//   (still.webp, fetched only there). Reduced motion: normal page flow, the element opens on the finished first key and holds.
import { useEffect, useId, useRef, type ReactNode } from "react";
import { preload } from "react-dom";

const BASE = "/quantum/lift/";
const STACKED = "(max-width: 1023px), (orientation: portrait)";   // as quantum.css
const BLANK = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

declare module "react" {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- React's own JSX namespace, extended for the custom element
  namespace JSX { interface IntrinsicElements { "near-quantum": React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement> } }
}
type NearQuantum = HTMLElement & { play(): void; pause(): void; refresh(): void };

export function HeroLift({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), frame = useRef<HTMLDivElement>(null), pin = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLElement>(null), button = useRef<HTMLButtonElement>(null);
  const artId = "qs-art" + useId().replace(/[^a-zA-Z0-9]/g, "");
  preload(`${BASE}base.webp`, { as: "image", fetchPriority: "high" });
  useEffect(() => {
    const root = track.current!, st = stage.current!, fr = frame.current!, pn = pin.current!, el = art.current as NearQuantum, btn = button.current!;
    let live = true, defined = false;
    // which pair the element measures its scroll by: the hero and its stage on wide screens, the art's frame and its pin when stacked. Set before
    // the element mounts (it reads them once); on a change of layout the element is remounted (the entrance plays again).
    const stacked = matchMedia(STACKED);
    const bind = () => {
      const s = stacked.matches;
      root.toggleAttribute("data-quantum-track", !s); st.toggleAttribute("data-quantum-stage", !s);
      fr.toggleAttribute("data-quantum-track", s); pn.toggleAttribute("data-quantum-stage", s);
    };
    const rebind = () => {
      bind();
      if (!defined) return;
      const parent = el.parentNode!, next = el.nextSibling;
      el.remove(); parent.insertBefore(el, next);
    };
    bind();
    stacked.addEventListener("change", rebind);
    // wide screens: a stage taller than the screen (short windows) holds with its foot on the screen's foot
    const fit = () => { root.style.setProperty("--qs-top", `${Math.min(0, innerHeight - st.offsetHeight)}px`); el.refresh?.(); };
    const ro = new ResizeObserver(fit); ro.observe(st);
    addEventListener("resize", fit, { passive: true });
    fit();
    const label = () => {
      const paused = el.hasAttribute("paused");
      btn.querySelector("span")!.textContent = paused ? "Play motion" : "Pause motion";
    };
    const mo = new MutationObserver(label); mo.observe(el, { attributes: true, attributeFilter: ["paused"] });
    const toggle = () => (el.hasAttribute("paused") ? el.play() : el.pause());
    btn.addEventListener("click", toggle);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => { btn.hidden = motion.matches; };
    motion.addEventListener("change", still);
    import("./lift/near-quantum.js").then(({ defineNearQuantum }) => {
      if (!live) return;
      defineNearQuantum(`${BASE}base.webp`);
      defined = true;
      still(); label(); fit();
    });
    return () => {
      live = false; ro.disconnect(); mo.disconnect(); removeEventListener("resize", fit); stacked.removeEventListener("change", rebind);
      btn.removeEventListener("click", toggle); motion.removeEventListener("change", still);
    };
  }, []);
  return (
    <div ref={track} className="qs-lift">
      <section ref={stage} className="pf-hero qs-hero qs-lift__stage" aria-labelledby="qs-h1">
        {children}
        <div ref={frame} className="qs-lift__frame">
          <div ref={pin} className="qs-lift__pin">
            <div className="qs-lift__art">
              <near-quantum ref={art} id={artId}>
                {/* under reduced motion until the element is in: the finished first key (the handoff's Still.png); otherwise nothing (the entrance
                    starts from an empty box), so the still is fetched only where it shows; without scripts, the still */}
                <picture>
                  <source media="(prefers-reduced-motion: reduce)" srcSet={`${BASE}still.webp`} />
                  <img src={BLANK} width={1500} height={1500} alt="" decoding="async" />
                </picture>
                <noscript dangerouslySetInnerHTML={{ __html: `<img src="${BASE}still.webp" width="1500" height="1500" alt="A signing key on a porcelain base under a three-dimensional lattice" style="position:absolute;inset:0;width:100%;height:auto">` }} />
              </near-quantum>
            </div>
            <button ref={button} type="button" className="ui-btn ui-btn--sec ui-btn--sm qs-lift__toggle" aria-controls={artId} hidden><span>Pause motion</span></button>
          </div>
        </div>
      </section>
    </div>
  );
}
