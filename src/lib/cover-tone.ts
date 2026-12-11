// The words over a cover photo: "light" (a light photo, ink words) or "dark" (a dark photo, white words). The types only, for the server reads
// (lib/image-tone.ts, lib/blog/tone.ts) and the layouts that use them (components/v3/post); no code that needs the server.
export type Tone = "light" | "dark";
/** how a cover is set: `text` for the words over it and `nav` for the header over its top, on a landscape screen; `tall*` on a portrait phone */
export type CoverTone = { text: Tone; nav: Tone; tallText: Tone; tallNav: Tone };
export const DARK_COVER: CoverTone = { text: "dark", nav: "dark", tallText: "dark", tallNav: "dark" };
