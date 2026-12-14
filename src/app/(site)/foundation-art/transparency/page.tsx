import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { BlogShell } from "@/components/v3/blog/BlogShell";
import { FoundationE } from "@/components/foundation/e/FoundationE";
import { TrArt, type TrOption } from "@/components/foundation/tr/TrArt";
import { ArtGlass } from "@/components/foundation/b/Art";
import { LOCAL } from "../files";

// /foundation-art/transparency (Lawrence 2026-12-12, "Foundation Page Changes"): the real /near-foundation (FoundationE) with an isometric alternate in
// place of the transparency section's glass Stiftung. ?o=a One way out, ?o=b Every layer in view, ?o=c Open for inspection, ?o=now the glass Stiftung it replaced (B went live on /near-foundation, D489);
// ?clean hides the switch. Local only. #fb-transparency jumps to the section.
// Round notes: NEARGIT/03_design/foundation-transparency/r01-iso-alternates/notes.md.
export const metadata: Metadata = { title: "Foundation page option: transparency isometric", robots: { index: false } };
export const instant = false;

const OPTS: { k: TrOption | "now"; name: string }[] = [
  { k: "a", name: "A · One way out" }, { k: "b", name: "B · Every layer in view" }, { k: "c", name: "C · Open for inspection" }, { k: "now", name: "Before" },
];

export default async function Page({ searchParams }: { searchParams: Promise<{ o?: string; clean?: string }> }) {
  await connection();
  if (!LOCAL) notFound();
  const q = await searchParams, clean = q.clean !== undefined;
  const o = (["a", "b", "c", "now"].includes(q.o ?? "") ? q.o : "a") as TrOption | "now";
  return (
    <BlogShell home="/">
      <FoundationE trArt={o === "now" ? <figure className="fb-tr__art" data-glass=""><ArtGlass /></figure> : <TrArt key={o} o={o} />} />
      {!clean && <nav aria-label="Options" style={{ position: "fixed", right: 16, bottom: 16, zIndex: 50, display: "flex", gap: 6, padding: 6, borderRadius: 999, background: "#111", font: "12px/1 var(--font-mono)" }}>
        {OPTS.map(({ k, name }) => (
          <a key={k} href={`?o=${k}#fb-transparency`} style={{ padding: "8px 12px", borderRadius: 999, color: k === o ? "#111" : "#fff", background: k === o ? "#fff" : "transparent", textDecoration: "none" }}>{name}</a>
        ))}
      </nav>}
    </BlogShell>
  );
}
