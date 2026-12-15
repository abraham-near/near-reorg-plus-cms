// Solutions D's hub model (D505 v08): the NEAR mark in the core is the official file's path, unchanged, and every piece of the drawing has its solids.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CORE, NEAR_N, PIECES, STATIONS } from "@/components/solutions/d/hubModel";

describe("solutions-d hub model", () => {
  it("uses the official NEAR mark, path for path", () => {
    const svg = readFileSync("public/brand/icon.svg", "utf8");
    expect(svg.match(/<path d="([^"]+)"/)?.[1]).toBe(NEAR_N);
  });
  it("has every station and the core, each with solids", () => {
    expect(PIECES.map((p) => p.i).sort((a, b) => a - b)).toEqual([...STATIONS.map((s) => s.i), CORE.i].sort((a, b) => a - b));
    for (const p of PIECES) expect(p.solids.length).toBeGreaterThan(0);
  });
  it("has no solid with a non-finite or negative size", () => {
    for (const p of PIECES) for (const s of p.solids) {
      const n = s.t === "box" ? s.b : s.t === "rbox" ? [s.w, s.d, s.h, ...s.c, s.z0] : s.t === "cyl" ? [s.r, s.h, ...s.c] : s.t === "logo" ? [s.s, s.h, ...s.c] : [...s.a, ...s.b];
      for (const v of n) expect(Number.isFinite(v)).toBe(true);
      if (s.t === "box") expect(Math.min(s.b[2], s.b[3], s.b[5])).toBeGreaterThan(0);
      if (s.t === "rbox") expect(Math.min(s.w, s.d, s.h)).toBeGreaterThan(0);
    }
  });
});
