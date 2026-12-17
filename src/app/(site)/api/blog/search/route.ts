import { connection } from "next/server";
import { searchPosts } from "@/lib/blog/search";

// GET /api/blog/search?q=: the live posts whose text or video transcript has the words, for the blog index's search (components/blog/e/BlogE.tsx),
// which adds them to what it finds by title. Public and read only: it answers with what anyone can read on the posts' pages (lib/blog/search.ts).
//   { hits: [{ slug, in: "text" | "transcript", parts: [plain, found, plain, …] }] }, every match, so the index's types and categories count right.
// At most 200 characters and 8 words are read, and a search of under 2 characters finds nothing. Never cached: a post taken down must not stay
// quoted somewhere. What was searched is never logged. /api is never indexed (next.config.ts, lib/site.ts).
const HEADERS = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  await connection();   // on request: the database is not reachable at build
  const q = new URL(req.url).searchParams.get("q") ?? "";
  try {
    return Response.json({ hits: await searchPosts(q) }, { headers: HEADERS });
  } catch (error) {
    const e = error as { name?: string; code?: string };
    console.error("[blog search] could not read the posts:", e?.name ?? "Error", e?.code ?? "");
    return Response.json({ error: "Search is not available" }, { status: 503, headers: HEADERS });
  }
}
