"use client";
// The site's live figures for client components: the route reads them on the server (lib/dune/figures.ts getFigures) and hands them down here;
// useFigures() reads them. Without a provider (an exploration's page) it gives lib/figures.ts's snapshot, so every page still renders.
//
// The route may hand down the read itself, not awaited (Dec 15, 2026: / and /solutions): the page then streams without waiting on it, renders with
// lib/figures.ts's snapshot, and takes the live figures when the read resolves (within about a second: getFigures' WAIT). They sit below the first
// screen (Go deeper's numbers, the Stack's reach line, Solutions' proof), so the change happens before anyone scrolls to them.
import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { STATIC_FIGURES, type Figures } from "@/lib/figures";

const FiguresContext = createContext<Figures>(STATIC_FIGURES);
const pending = (v: Figures | Promise<Figures>): v is Promise<Figures> => typeof (v as Promise<Figures>)?.then === "function";

export function FiguresProvider({ value, children }: { value: Figures | Promise<Figures>; children: ReactNode }) {
  const [arrived, setArrived] = useState<Figures | null>(null);
  useEffect(() => {
    if (!pending(value)) return;
    let on = true;
    value.then((f) => { if (on) setArrived(f); }, () => { /* the snapshot stays */ });
    return () => { on = false; };
  }, [value]);
  const figures = pending(value) ? arrived ?? STATIC_FIGURES : value;
  return <FiguresContext value={figures}>{children}</FiguresContext>;
}

export const useFigures = (): Figures => use(FiguresContext);
