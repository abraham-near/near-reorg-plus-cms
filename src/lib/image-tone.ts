import "server-only";
// Is a cover photo light or dark where the words go? Shared by the site (lib/blog/tone.ts) and anything else that sets words over a photo.
// The picture is cut the way the page shows it (object-fit: cover, anchored right), then two zones are read:
//   text: where the title sits. "wide" (a landscape screen, 16:10): the left 62 %, from 45 % down to 95 %. "tall" (a portrait phone, 9:19.5):
//         the whole width, from 50 % down to 95 %.
//   top:  the band the header crosses, the top 14 %, the whole width.
// Each zone's mean luma (0 to 255, the greyscale of sharp) is light from LIGHT_FROM up. The numbers come from the 334 covers live on Dec 11, 2026:
// under 110 they read well with white words on the dark veil; from 150 up the dark veil turns them grey and white words go soft.
import sharp from "sharp";
import type { Tone } from "@/lib/cover-tone";

export type Shape = "wide" | "tall";
export type ToneRead = { text: Tone; top: Tone; luma: { text: number; top: number } };

/** from this mean luma up a zone is light (0 to 255) */
export const LIGHT_FROM = 150;
const SIZE: Record<Shape, { w: number; h: number; text: [number, number, number, number] }> = {
  wide: { w: 160, h: 100, text: [0, 0.62, 0.45, 0.95] },
  tall: { w: 90, h: 195, text: [0, 1, 0.5, 0.95] },
};

export const toneOf = (luma: number): Tone => (luma >= LIGHT_FROM ? "light" : "dark");

/** the mean of a zone of a greyscale raster (x0, x1, y0, y1 as fractions) */
export function zoneLuma(data: Uint8Array, w: number, h: number, [x0, x1, y0, y1]: readonly [number, number, number, number]): number {
  const ax = Math.floor(x0 * w), bx = Math.max(ax + 1, Math.round(x1 * w)), ay = Math.floor(y0 * h), by = Math.max(ay + 1, Math.round(y1 * h));
  let sum = 0, n = 0;
  for (let y = ay; y < by; y++) for (let x = ax; x < bx; x++) { sum += data[y * w + x]; n++; }
  return n ? Math.round(sum / n) : 0;
}

/** the tone of a picture's text zone and top band, cut as `shape`; null when sharp cannot read it */
export async function readImageTone(buf: Buffer, shape: Shape): Promise<ToneRead | null> {
  const s = SIZE[shape];
  try {
    const { data, info } = await sharp(buf, { failOn: "none", animated: false, limitInputPixels: 80_000_000 })
      .flatten({ background: "#111111" })   // a transparent PNG shows on the cover's dark ground
      .resize(s.w, s.h, { fit: "cover", position: "right" })
      .greyscale().raw().toBuffer({ resolveWithObject: true });
    const text = zoneLuma(data, info.width, info.height, s.text), top = zoneLuma(data, info.width, info.height, [0, 1, 0, 0.14]);
    return { text: toneOf(text), top: toneOf(top), luma: { text, top } };
  } catch {
    return null;
  }
}
