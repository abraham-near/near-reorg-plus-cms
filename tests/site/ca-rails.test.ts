// /chain-abstraction's rails show each figure once with one "+", whether it arrives plain (the snapshot) or with the figure audit's mark after
// its "+" (a live figure: "41M+" + U+2063). Dec 15, 2026: the live page read "41M++".
import { describe, expect, it } from "vitest";
import { railsFor } from "@/components/chain-abstraction/content";
import { STATIC_FIGURES } from "@/lib/figures";

const shown = (s: string) => s.replace(/[⁢-⁤]/g, "");

describe("chain abstraction rails", () => {
  it("never doubles the plus, with or without the audit mark", () => {
    for (const mark of ["", "⁣", "⁢"]) {
      const f = { ...STATIC_FIGURES, intents: { ...STATIC_FIGURES.intents, swaps: `41M+${mark}`, chains: `37+${mark}` } };
      const [, swaps, chains] = railsFor(f).figs;
      expect(shown(swaps.n + swaps.u)).toBe("41M+");
      expect(shown(chains.n + chains.u)).toBe("37+");
    }
  });
});
