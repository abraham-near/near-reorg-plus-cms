"use client";
// TEMPORARY figure audit (lib/figure-audit.ts; remove before launch, docs/figure-audit.md). ?figures=on turns it on; it stays in the address
// while you browse the site (put back after each navigation); load a page without it to turn it off. It boxes only the figures that should stay current, green when read from Dune, red when fixed
// in the code, yellow for a static claim still to be settled. A figure is one followed by the LIVE or STALE mark, or any number inside [data-figure]; other numbers are left
// alone. It only draws on a layer above the page (Range rects, redrawn on scroll, resize and every 300 ms); a figure that is hidden, faded out, clipped or covered gets no box; it never touches React's DOM.
import { useEffect } from "react";
import { FIXED, LIVE, STALE } from "@/lib/figure-audit";

// a figure: an optional $ / < / ~, digits (with , or .), then an optional unit or suffix (K, M, B, %, +, x, s, ms)
const NUM = /(?<![\w.,])[$<~]?\d[\d,.:]*(?:\s?(?:ms|[KMBT%xs]))?\+?(?!\w)/g;   // whole tokens only: not the 24 of 24h
const YEAR = /^(19|20)\d\d$/;
const SKIP = "script,style,noscript,template,[data-figure-audit]";
const CLIPS = /hidden|clip|auto|scroll/;

/** false when the element can't be seen: not rendered, visibility hidden, or faded out by it or an ancestor (tabs, animations) */
function shown(el: Element): boolean {
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true })) return false;
  let o = 1;
  for (let e: Element | null = el; e && o >= 0.1; e = e.parentElement) o *= +getComputedStyle(e).opacity;
  return o >= 0.1;
}

/** the part of r an overflow-clipping ancestor lets through, or null when it hides all of it */
function clipped(el: Element, r: DOMRect): DOMRect | null {
  let { left, top, right, bottom } = r;
  for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) {
    const cs = getComputedStyle(e);
    if (!CLIPS.test(cs.overflowX + cs.overflowY) && cs.clipPath === "none") continue;
    const c = e.getBoundingClientRect();
    left = Math.max(left, c.left); top = Math.max(top, c.top); right = Math.min(right, c.right); bottom = Math.min(bottom, c.bottom);
    if (right - left < 1 || bottom - top < 1) return null;
  }
  return new DOMRect(left, top, right - left, bottom - top);
}

/** the text node after n in the page, skipping empty ones */
function nextText(n: Text): Text | null {
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  w.currentNode = n;
  for (let t = w.nextNode() as Text | null; t; t = w.nextNode() as Text | null) if (t.data.trim()) return t;
  return null;
}

/** false when something else is drawn on top of the figure (a panel stacked over a hidden one) */
function onTop(el: Element, r: DOMRect): boolean {
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !hit || hit === el || el.contains(hit) || hit.contains(el);
}

const PARAM = "figures";
/** ?figures=on puts it on (or keeps it on) */
const inUrl = (): boolean => new URLSearchParams(location.search).get(PARAM) === "on";
/** after an in-site navigation (which drops the query), put ?figures=on back in the address so it stays on */
function keepInUrl() {
  if (inUrl()) return;
  const u = new URL(location.href);
  u.searchParams.set(PARAM, "on");
  history.replaceState(history.state, "", u);
}

/** a link inside the site gets ?figures=on as it is pressed, so a full page load (or a new tab) keeps the audit too */
function carry(e: Event) {
  const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!a || a.origin !== location.origin || a.hasAttribute("download") || a.pathname.startsWith("/cms")) return;
  const u = new URL(a.href);
  if (u.searchParams.get(PARAM) === "on") return;
  u.searchParams.set(PARAM, "on");
  a.href = u.toString();
}

export function FigureAudit() {
  useEffect(() => {
    if (!inUrl()) return;   // a page loaded without ?figures=on (or with it deleted) has no audit
    const layer = document.createElement("div");
    layer.dataset.figureAudit = "";
    Object.assign(layer.style, { position: "absolute", inset: "0 auto auto 0", width: "0", height: "0", zIndex: "2147483646", pointerEvents: "none" });
    const legend = document.createElement("div");
    legend.dataset.figureAudit = "";
    legend.innerHTML = '<b style="color:#16a34a">■</b> from Dune &nbsp; <b style="color:#dc2626">■</b> should update, fixed in code &nbsp; '
      + '<b style="color:#eab308">■</b> static, to be defined';
    Object.assign(legend.style, { position: "fixed", left: "12px", bottom: "12px", zIndex: "2147483647", background: "#111", color: "#fff",
      font: "12px/1.4 system-ui", padding: "6px 10px", borderRadius: "6px", pointerEvents: "none" });
    document.body.append(layer, legend);

    let raf = 0;
    const draw = () => {
      raf = 0;
      keepInUrl();
      const boxes: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        const text = n.data, el = n.parentElement;
        if (!el || !/\d/.test(text) || el.closest(SKIP)) continue;
        const box = el.closest<HTMLElement>("[data-figure]")?.dataset.figure;   // "live" | "stale": every number in it counts
        if (!box && !text.includes(LIVE) && !text.includes(STALE) && !text.includes(FIXED)) continue;
        if (!shown(el)) continue;
        for (const m of text.matchAll(NUM)) {
          const tok = m[0].trim(), after = text[m.index! + m[0].length];
          if (YEAR.test(tok) || !/\d/.test(tok)) continue;
          const kind = after === LIVE ? "live" : after === STALE ? "stale" : after === FIXED ? "fixed" : box;
          if (!kind) continue;
          const color = kind === "live" ? "#16a34a" : kind === "fixed" ? "#eab308" : "#dc2626";
          const r = document.createRange();
          r.setStart(n, m.index!); r.setEnd(n, m.index! + m[0].length);
          if (m.index! + m[0].length === text.length) {   // a unit set in the next node (<b>0.6</b>%): take it in
            const next = nextText(n);
            const unit = next && /^[%+]/.exec(next.data.replace(/^[\u2062-\u2064]/, ""));
            if (next && unit) r.setEnd(next, unit[0].length + (/^[\u2062-\u2064]/.test(next.data) ? 1 : 0));
          }
          for (const raw of r.getClientRects()) {
            if (raw.width < 1 || raw.height < 1 || raw.bottom < 0 || raw.top > innerHeight) continue;
            const b = clipped(el, raw);
            if (!b || !onTop(el, b)) continue;
            boxes.push(`<i style="position:absolute;left:${b.left + scrollX - 2}px;top:${b.top + scrollY - 1}px;width:${b.width + 4}px;height:${b.height + 2}px;`
              + `border:2px solid ${color};background:${color}1a;box-sizing:border-box"></i>`);
          }
        }
      }
      // [data-figure-box]: a figure drawn by CSS (content: attr(...)) has no text to find, so the whole element is boxed
      for (const el of document.querySelectorAll<HTMLElement>("[data-figure-box]")) {
        if (!shown(el)) continue;
        const raw = el.getBoundingClientRect();
        if (raw.width < 1 || raw.height < 1 || raw.bottom < 0 || raw.top > innerHeight) continue;
        const b = clipped(el, raw);
        if (!b) continue;
        const kind = el.dataset.figureBox, color = kind === "live" ? "#16a34a" : kind === "fixed" ? "#eab308" : "#dc2626";
        boxes.push(`<i style="position:absolute;left:${b.left + scrollX - 2}px;top:${b.top + scrollY - 2}px;width:${b.width + 4}px;height:${b.height + 4}px;`
          + `border:2px solid ${color};background:${color}1a;box-sizing:border-box"></i>`);
      }
      layer.innerHTML = boxes.join("");
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
    queue();
    const t = setInterval(queue, 300);   // often enough to follow animations
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    for (const ev of ["pointerdown", "keydown", "contextmenu"]) addEventListener(ev, carry, true);
    return () => { clearInterval(t); removeEventListener("scroll", queue); removeEventListener("resize", queue); for (const ev of ["pointerdown", "keydown", "contextmenu"]) removeEventListener(ev, carry, true); cancelAnimationFrame(raf); layer.remove(); legend.remove(); };
  }, []);
  return null;
}
