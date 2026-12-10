"use client";
// Local figure audit (lib/figure-audit.ts, NEXT_PUBLIC_FIGURE_AUDIT=1): boxes only the figures that should stay current, green when read from
// Dune, red when fixed in the code. A figure is one followed by the LIVE or STALE mark, or any number inside [data-figure]; other numbers are left
// alone. It only draws on a layer above the page (Range rects, redrawn on scroll, resize and every second); it never touches React's DOM.
import { useEffect } from "react";
import { LIVE, STALE } from "@/lib/figure-audit";

// a figure: an optional $ / < / ~, digits (with , or .), then an optional unit or suffix (K, M, B, %, +, x, s, ms)
const NUM = /(?<![\w.,])[$<~]?\d[\d,.:]*(?:\s?(?:ms|[KMBT%xs]))?\+?(?!\w)/g;   // whole tokens only: not the 24 of 24h
const YEAR = /^(19|20)\d\d$/;
const SKIP = "script,style,noscript,template,[data-figure-audit]";

export function FigureAudit() {
  useEffect(() => {
    const layer = document.createElement("div");
    layer.dataset.figureAudit = "";
    Object.assign(layer.style, { position: "absolute", inset: "0 auto auto 0", width: "0", height: "0", zIndex: "2147483646", pointerEvents: "none" });
    const legend = document.createElement("div");
    legend.dataset.figureAudit = "";
    legend.innerHTML = '<b style="color:#16a34a">■</b> from Dune &nbsp; <b style="color:#dc2626">■</b> should update, fixed in code';
    Object.assign(legend.style, { position: "fixed", left: "12px", bottom: "12px", zIndex: "2147483647", background: "#111", color: "#fff",
      font: "12px/1.4 system-ui", padding: "6px 10px", borderRadius: "6px", pointerEvents: "none" });
    document.body.append(layer, legend);

    let raf = 0;
    const draw = () => {
      raf = 0;
      const boxes: string[] = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
        const text = n.data, el = n.parentElement;
        if (!el || !/\d/.test(text) || el.closest(SKIP)) continue;
        const box = el.closest<HTMLElement>("[data-figure]")?.dataset.figure;   // "live" | "stale": every number in it counts
        if (!box && !text.includes(LIVE) && !text.includes(STALE)) continue;
        for (const m of text.matchAll(NUM)) {
          const tok = m[0].trim(), after = text[m.index! + m[0].length];
          if (YEAR.test(tok) || !/\d/.test(tok)) continue;
          const kind = after === LIVE ? "live" : after === STALE ? "stale" : box;
          if (!kind) continue;
          const dune = kind === "live";
          const r = document.createRange();
          r.setStart(n, m.index!); r.setEnd(n, m.index! + m[0].length);
          for (const b of r.getClientRects()) {
            if (b.width < 1 || b.height < 1 || b.bottom < 0 || b.top > innerHeight) continue;
            boxes.push(`<i style="position:absolute;left:${b.left + scrollX - 2}px;top:${b.top + scrollY - 1}px;width:${b.width + 4}px;height:${b.height + 2}px;`
              + `border:2px solid ${dune ? "#16a34a" : "#dc2626"};background:${dune ? "#16a34a1a" : "#dc26261a"};box-sizing:border-box"></i>`);
          }
        }
      }
      layer.innerHTML = boxes.join("");
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
    queue();
    const t = setInterval(queue, 1000);
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => { clearInterval(t); removeEventListener("scroll", queue); removeEventListener("resize", queue); cancelAnimationFrame(raf); layer.remove(); legend.remove(); };
  }, []);
  return null;
}
