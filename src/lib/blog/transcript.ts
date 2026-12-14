// A video post's transcript as the site shows it: the CMS stores plain text with a blank line between
// paragraphs (src/cms/lib/posts/transcript.ts, not imported here: the site and the CMS share only the database).

/** the stored text → its paragraphs, each on one line; none for an empty transcript */
export const transcriptParagraphs = (text: string | null | undefined): string[] =>
  (text ?? "").split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
