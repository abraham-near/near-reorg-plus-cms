// A video post's transcript as the site shows it: the CMS stores plain text with a blank line between
// paragraphs (src/cms/lib/posts/transcript.ts, not imported here: the site and the CMS share only the database).

/** the stored text → its paragraphs, each on one line; none for an empty transcript */
export const transcriptParagraphs = (text: string | null | undefined): string[] =>
  (text ?? "").split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);

/** [paragraph index, character offset in that paragraph, start in ms]: where each synced stretch starts */
export type SyncSegment = [number, number, number];
/** the transcript's sync to an uploaded video: "sentence" by sentence, or "paragraph" starts only */
export type TranscriptSync = { level: "sentence" | "paragraph"; segments: SyncSegment[] };

/** FNV-1a (32-bit) of the paragraphs as shown, 8 hex digits: the CMS's transcriptHash (src/cms/lib/posts/align.ts), copied */
export function transcriptHash(paragraphs: string[]): string {
  const text = paragraphs.join("\n\n");
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

/**
 * The stored sync (Post.transcriptSync), only when it was worked out for exactly these paragraphs and
 * every segment fits them; anything else (an older format, a text changed outside the CMS) is no sync.
 */
export function readTranscriptSync(raw: unknown, paragraphs: string[]): TranscriptSync | null {
  if (!raw || typeof raw !== "object" || !paragraphs.length) return null;
  const v = raw as { v?: unknown; h?: unknown; level?: unknown; s?: unknown };
  if (v.v !== 1 || v.h !== transcriptHash(paragraphs) || (v.level !== "sentence" && v.level !== "paragraph") || !Array.isArray(v.s) || !v.s.length) return null;
  let last: SyncSegment | null = null;
  for (const seg of v.s as unknown[]) {
    if (!Array.isArray(seg) || seg.length !== 3 || !seg.every((n) => Number.isInteger(n) && n >= 0)) return null;
    const [p, off, ms] = seg as SyncSegment;
    if (p >= paragraphs.length || off >= paragraphs[p].length) return null;
    if (last && (p < last[0] || (p === last[0] && off <= last[1]) || ms < last[2])) return null;
    last = seg as SyncSegment;
  }
  return { level: v.level, segments: v.s as SyncSegment[] };
}
