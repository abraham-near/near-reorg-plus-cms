"use client";
// The site's live figures for client components: the route reads them on the server (lib/dune/figures.ts getFigures) and hands them down here;
// useFigures() reads them. Without a provider (an exploration's page) it gives lib/figures.ts's snapshot, so every page still renders.
import { createContext, use, type ReactNode } from "react";
import { STATIC_FIGURES, type Figures } from "@/lib/figures";

const FiguresContext = createContext<Figures>(STATIC_FIGURES);

export function FiguresProvider({ value, children }: { value: Figures; children: ReactNode }) {
  return <FiguresContext value={value}>{children}</FiguresContext>;
}

export const useFigures = (): Figures => use(FiguresContext);
