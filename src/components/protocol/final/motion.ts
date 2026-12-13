// The final Protocol page's motion: version B's (../b/motion.ts: the ruled grid's arrivals, the headings' word rise, the hero's [data-in] lines, the
// pinned chapter, Speed's metronome) and, for the parts that come from the Vercel page, its drawings (D492: the handoff's animated Quantum and Chain Signatures
// SVGs, ./graphics-motion.ts). Reduced motion: every drawing finished, no loop.
import type { MotionCtx } from "@/lib/motion/scroll";
import { mount as mountB } from "../b/motion";
import { mountProtocolGraphics } from "./graphics-motion";

export function mount(root: HTMLElement, ctx: MotionCtx) {
  const b = mountB(root, ctx);
  // D492: Quantum and Chain Signatures are the "NEAR Protocol Graphics" handoff's own animated SVGs, run by its controller; the old drawings'
  // build-in (./art.ts) no longer has anything to draw on this page
  const graphics = mountProtocolGraphics(root);
  return () => { graphics(); if (typeof b === "function") b(); };
}
