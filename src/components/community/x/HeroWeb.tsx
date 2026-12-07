"use client";
// Community X's hero drawing: Figma 1440:82 ("Fv3alt_intercambio 1", Dec 7), communities sending their people over bridges into the hub; the art, its loop and its
// parts in ./hero-live.ts. The page renders only the drawing's box (the art's viewBox, so the layout holds); the art loads after the page transition and
// the headline's words, draws its lines in, then loops (shared/iso/ArrivingIso.tsx, Dec 3). Decorative (aria-hidden): the headline carries the meaning.
import { ArrivingIso } from "@/components/shared/iso/ArrivingIso";

export function HeroWeb() {
  // the art's frame: hero-art.ts ART { x: 8, y: 432, w: 1450, h: 1052 } (not imported, so the art stays out of the page's first JS)
  return <ArrivingIso load={() => import("./hero-live")} viewBox="8 432 1450 1052" className="cmx-web" />;
}
